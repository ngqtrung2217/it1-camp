# Self-Hosted Judge0 on DigitalOcean VPS

Hướng dẫn cài đặt Judge0 trên DigitalOcean Droplet để tự host API chấm code.

## 1. Yêu cầu Server

### Minimum Requirements

- **CPU**: 2 vCPUs
- **RAM**: 4 GB
- **Storage**: 80 GB SSD
- **OS**: Ubuntu 22.04 LTS

### Recommended (Cho ~50 concurrent users)

- **CPU**: 4 vCPUs
- **RAM**: 8 GB
- **Storage**: 160 GB SSD

## 2. Tạo Droplet trên DigitalOcean

1. Đăng nhập [DigitalOcean](https://cloud.digitalocean.com)
2. Click **Create** > **Droplets**
3. Chọn:
   - **Region**: Singapore (sgp1) hoặc gần VN nhất
   - **Image**: Ubuntu 22.04 (LTS) x64
   - **Size**: Basic > Regular > 4GB RAM ($24/mo) hoặc 8GB ($48/mo)
   - **Authentication**: SSH Keys (recommended)
4. Click **Create Droplet**

## 3. Kết nối SSH

```bash
ssh root@your_droplet_ip
```

## 4. Cài đặt Dependencies

```bash
# Update system
apt update && apt upgrade -y

# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sh get-docker.sh

# Install Docker Compose
apt install docker-compose -y

# Verify installations
docker --version
docker-compose --version
```

## 5. Cấu hình System

```bash
# Tăng limits cho containers
cat >> /etc/sysctl.conf << EOF
# Judge0 requirements
vm.max_map_count=262144
fs.file-max=65536
EOF

sysctl -p

# Tạo thư mục cho Judge0
mkdir -p /opt/judge0
cd /opt/judge0
```

## 6. Tạo Docker Compose File

```bash
cat > docker-compose.yml << 'EOF'
version: '3.8'

x-logging: &default-logging
  logging:
    driver: json-file
    options:
      max-size: "100m"
      max-file: "5"

services:
  server:
    image: judge0/judge0:1.13.1
    volumes:
      - ./judge0.conf:/judge0.conf:ro
    ports:
      - "2358:2358"
    privileged: true
    <<: *default-logging
    restart: always
    depends_on:
      - db
      - redis

  workers:
    image: judge0/judge0:1.13.1
    command: ["./scripts/workers"]
    volumes:
      - ./judge0.conf:/judge0.conf:ro
    privileged: true
    <<: *default-logging
    restart: always
    depends_on:
      - db
      - redis

  db:
    image: postgres:16
    env_file: judge0.conf
    volumes:
      - postgres-data:/var/lib/postgresql/data
    <<: *default-logging
    restart: always
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U judge0"]
      interval: 10s
      timeout: 5s
      retries: 5

  redis:
    image: redis:7
    command: [
      "bash", "-c",
      'docker-entrypoint.sh --appendonly yes --requirepass "$$REDIS_PASSWORD"'
    ]
    env_file: judge0.conf
    volumes:
      - redis-data:/data
    <<: *default-logging
    restart: always
    healthcheck:
      test: ["CMD", "redis-cli", "-a", "${REDIS_PASSWORD}", "ping"]
      interval: 10s
      timeout: 5s
      retries: 5

volumes:
  postgres-data:
  redis-data:
EOF
```

## 7. Tạo Configuration File

```bash
cat > judge0.conf << 'EOF'
################################################################################
# Judge0 Configuration
################################################################################

# PostgreSQL
POSTGRES_HOST=db
POSTGRES_PORT=5432
POSTGRES_DB=judge0
POSTGRES_USER=judge0
POSTGRES_PASSWORD=your_secure_postgres_password_here

# Redis
REDIS_HOST=redis
REDIS_PORT=6379
REDIS_PASSWORD=your_secure_redis_password_here

# Judge0 Authentication
# Để trống nếu không cần auth, hoặc set giá trị để require header
AUTHN_HEADER=X-Auth-Token
AUTHN_TOKEN=your_secret_auth_token_here

# Execution limits
CPU_TIME_LIMIT=5
CPU_EXTRA_TIME=1
WALL_TIME_LIMIT=15
MEMORY_LIMIT=128000
STACK_LIMIT=64000
MAX_PROCESSES_AND_OR_THREADS=60
ENABLE_PER_PROCESS_AND_THREAD_TIME_LIMIT=false
ENABLE_PER_PROCESS_AND_THREAD_MEMORY_LIMIT=false
MAX_FILE_SIZE=1024

# Workers
RAILS_ENV=production
RAILS_MAX_THREADS=8
INTERVAL=0.1
COUNT=2
REDIS_URL=redis://:${REDIS_PASSWORD}@${REDIS_HOST}:${REDIS_PORT}
DATABASE_URL=postgresql://${POSTGRES_USER}:${POSTGRES_PASSWORD}@${POSTGRES_HOST}:${POSTGRES_PORT}/${POSTGRES_DB}

# Languages (enable all)
ENABLE_LANGUAGE_FILTER=false

# Callback (optional)
# CALLBACKS_URL=http://your-app.com/api/judge/callback
# CALLBACKS_MAX_TRIES=3
# CALLBACKS_TIMEOUT=5

# Rate limiting (requests per second per IP)
RATE_LIMIT_COUNT=20
RATE_LIMIT_PERIOD=1

# Enable wait
ENABLE_WAIT_RESULT=true
ENABLE_BATCHED_SUBMISSIONS=true
MAX_SUBMISSION_BATCH_SIZE=20

# Maintenance mode
MAINTENANCE_MODE=false

# Allow localhost bypass
DISALLOW_IP=
ALLOW_ORIGIN=*
EOF
```

⚠️ **QUAN TRỌNG**: Thay đổi các password:

- `your_secure_postgres_password_here`
- `your_secure_redis_password_here`
- `your_secret_auth_token_here`

## 8. Khởi động Judge0

```bash
# Pull images
docker-compose pull

# Start services
docker-compose up -d

# Check logs
docker-compose logs -f

# Đợi ~1-2 phút để services khởi động hoàn tất
```

## 9. Kiểm tra hoạt động

```bash
# Check API info
curl http://localhost:2358/about

# Check languages
curl http://localhost:2358/languages

# Check system info
curl http://localhost:2358/system_info

# Test submission
curl -X POST http://localhost:2358/submissions \
  -H "Content-Type: application/json" \
  -H "X-Auth-Token: your_secret_auth_token_here" \
  -d '{
    "source_code": "console.log(\"Hello World\");",
    "language_id": 63,
    "stdin": ""
  }'
```

## 10. Cấu hình Firewall

```bash
# UFW firewall
ufw allow 22      # SSH
ufw allow 2358    # Judge0 API
ufw enable

# Hoặc dùng DigitalOcean Firewall (recommended)
# Dashboard > Networking > Firewalls
# Inbound: TCP 22, TCP 2358
# Outbound: All
```

## 11. Setup Nginx Reverse Proxy (Optional - HTTPS)

```bash
# Install Nginx and Certbot
apt install nginx certbot python3-certbot-nginx -y

# Create Nginx config
cat > /etc/nginx/sites-available/judge0 << 'EOF'
server {
    listen 80;
    server_name judge0.yourdomain.com;

    location / {
        proxy_pass http://127.0.0.1:2358;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_cache_bypass $http_upgrade;

        # Timeout settings for long-running requests
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }
}
EOF

# Enable site
ln -s /etc/nginx/sites-available/judge0 /etc/nginx/sites-enabled/
nginx -t
systemctl reload nginx

# Get SSL certificate
certbot --nginx -d judge0.yourdomain.com
```

## 12. Cấu hình trong IT1-CAMP

Cập nhật `.env`:

```env
# Nếu dùng HTTP trực tiếp
JUDGE0_API_URL=http://your_droplet_ip:2358
JUDGE0_API_KEY=your_secret_auth_token_here

# Nếu dùng HTTPS với domain
JUDGE0_API_URL=https://judge0.yourdomain.com
JUDGE0_API_KEY=your_secret_auth_token_here
```

Cập nhật code API route `src/app/api/judge/route.ts`:

```typescript
const JUDGE0_URL = process.env.JUDGE0_API_URL || "http://localhost:2358";
const JUDGE0_AUTH_TOKEN = process.env.JUDGE0_API_KEY;

// Headers cho self-hosted Judge0
const headers = {
  "Content-Type": "application/json",
  "X-Auth-Token": JUDGE0_AUTH_TOKEN || "",
};
```

## 13. Monitoring & Maintenance

### Check Service Status

```bash
cd /opt/judge0
docker-compose ps
docker-compose logs -f server
docker-compose logs -f workers
```

### Restart Services

```bash
docker-compose restart
```

### Update Judge0

```bash
docker-compose pull
docker-compose up -d
```

### Backup PostgreSQL

```bash
docker-compose exec db pg_dump -U judge0 judge0 > backup_$(date +%Y%m%d).sql
```

### Check Resource Usage

```bash
docker stats
htop
```

## 14. Scaling (Optional)

### Thêm Workers

```bash
# Sửa docker-compose.yml, thay đổi worker count
docker-compose up -d --scale workers=4
```

### Horizontal Scaling

Nếu cần scale lớn hơn, cân nhắc:

- Kubernetes với Judge0 Helm chart
- Multiple Droplets với Load Balancer

## 15. Language IDs Reference

Các language ID phổ biến trong Judge0:

| ID  | Language             |
| --- | -------------------- |
| 45  | Assembly             |
| 46  | Bash                 |
| 47  | Basic                |
| 50  | C (GCC 9.2.0)        |
| 54  | C++ (GCC 9.2.0)      |
| 51  | C#                   |
| 60  | Go                   |
| 62  | Java                 |
| 63  | JavaScript (Node.js) |
| 70  | Python (2.7)         |
| 71  | Python (3.8)         |
| 72  | Ruby                 |
| 73  | Rust                 |
| 74  | TypeScript           |
| 82  | SQL                  |
| 83  | Swift                |

Full list: `curl http://your_server:2358/languages`

## Troubleshooting

### Problem: Server không start

```bash
docker-compose logs server
# Check PostgreSQL connection
docker-compose logs db
```

### Problem: Submissions timeout

- Tăng `CPU_TIME_LIMIT` và `WALL_TIME_LIMIT` trong `judge0.conf`
- Check worker logs: `docker-compose logs workers`

### Problem: Out of memory

- Tăng RAM cho Droplet
- Giảm `MEMORY_LIMIT` trong config
- Giảm số workers

### Problem: Permission denied

```bash
# Đảm bảo privileged mode enabled
docker-compose down
docker-compose up -d
```

## Cost Estimate (DigitalOcean)

| Config         | Monthly Cost |
| -------------- | ------------ |
| 2vCPU/4GB RAM  | $24/mo       |
| 4vCPU/8GB RAM  | $48/mo       |
| 8vCPU/16GB RAM | $96/mo       |

Thêm chi phí nếu dùng:

- Managed Database: +$15/mo
- Load Balancer: +$12/mo
- Backup Snapshots: +$2/mo
