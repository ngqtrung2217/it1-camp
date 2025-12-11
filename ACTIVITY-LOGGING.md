# Activity Logging Enhancement Guide

## Current Implementation

Currently, the platform uses a simple `logActivity()` function that stores logs directly in the Supabase database:

```typescript
// src/lib/supabase-service.ts
export async function logActivity(action: string, description: string, metadata?: Record<string, unknown>) {
  // Simple database insert
  await supabase.from('activity_logs').insert({
    action,
    description,
    metadata,
    timestamp: new Date().toISOString()
  });
}
```

## Recommended Logging Libraries

### Option 1: Winston (Recommended for Production)

**Pros:**
- Industry standard for Node.js logging
- Multiple transports (file, database, console, cloud services)
- Log levels (error, warn, info, debug, verbose, silly)
- Structured logging with JSON format
- Custom formatters and filters
- Great for server-side Next.js API routes

**Installation:**
```bash
npm install winston
```

**Implementation:**
```typescript
// src/lib/logger.ts
import winston from 'winston';

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: 'it1camp' },
  transports: [
    // Write all logs to console
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    }),
    // Write all logs to database (custom transport)
    new SupabaseTransport(),
    // Write error logs to file
    new winston.transports.File({ 
      filename: 'logs/error.log', 
      level: 'error' 
    }),
    // Write all logs to file
    new winston.transports.File({ 
      filename: 'logs/combined.log' 
    })
  ]
});

// Custom Supabase transport
class SupabaseTransport extends winston.Transport {
  async log(info: any, callback: () => void) {
    const { level, message, timestamp, ...meta } = info;
    
    await supabase.from('activity_logs').insert({
      level,
      action: meta.action || 'system',
      description: message,
      metadata: meta,
      timestamp
    });
    
    callback();
  }
}

export default logger;
```

**Usage:**
```typescript
// Throughout the app
import logger from '@/lib/logger';

logger.info('Team registered', { 
  teamId: team.id, 
  teamName: team.name,
  action: 'team_registered'
});

logger.error('Failed to grade submission', { 
  error: error.message,
  sessionId: session.id,
  action: 'grading_failed'
});

logger.debug('API call', { 
  endpoint: '/api/submit',
  duration: 234,
  action: 'api_call'
});
```

### Option 2: Pino (Best Performance)

**Pros:**
- Fastest logging library for Node.js
- Very low overhead
- Structured JSON logging
- Child loggers for context
- Great for high-traffic applications

**Installation:**
```bash
npm install pino pino-pretty
```

**Implementation:**
```typescript
// src/lib/logger.ts
import pino from 'pino';

const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  transport: process.env.NODE_ENV === 'development' 
    ? {
        target: 'pino-pretty',
        options: {
          colorize: true,
          translateTime: 'SYS:standard'
        }
      }
    : undefined
});

// Create specialized loggers
export const teamLogger = logger.child({ component: 'team' });
export const gradingLogger = logger.child({ component: 'grading' });
export const deviceLogger = logger.child({ component: 'device' });

export default logger;
```

**Usage:**
```typescript
import { teamLogger, gradingLogger } from '@/lib/logger';

teamLogger.info({ teamId: team.id, name: team.name }, 'Team registered');
gradingLogger.error({ sessionId, error }, 'Grading failed');
```

### Option 3: Log4js (Java-style Logging)

**Pros:**
- Similar to Log4j (familiar to Java developers)
- Multiple appenders (file, console, database)
- Category-based logging
- Log rotation built-in

**Installation:**
```bash
npm install log4js
```

## Comparison Table

| Feature | Winston | Pino | Log4js | Current |
|---------|---------|------|--------|---------|
| Performance | Good | Excellent | Good | Fair |
| Ease of Use | ⭐⭐⭐⭐ | ⭐⭐⭐ | ⭐⭐⭐ | ⭐⭐⭐⭐⭐ |
| Features | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐ |
| Community | Large | Large | Medium | N/A |
| Production Ready | ✅ | ✅ | ✅ | ⚠️ |
| Database Integration | Custom | Custom | Custom | ✅ |
| File Rotation | ✅ | Plugin | ✅ | ❌ |
| Cloud Integration | ✅ | ✅ | ⚠️ | ❌ |

## Recommended Setup for IT1-CAMP

Based on the platform requirements, **Winston** is recommended because:

1. **Easy integration** with existing database logging
2. **Multiple transports** for flexibility
3. **Structured logging** for better analysis
4. **Production-ready** with extensive community support
5. **Custom transports** for Supabase integration

## Implementation Steps

### Step 1: Install Winston
```bash
npm install winston
```

### Step 2: Create Logger Service
Create `src/lib/logger.ts` with Winston configuration (see above)

### Step 3: Create Custom Supabase Transport
Add custom transport class to sync logs to database

### Step 4: Replace logActivity Calls
```typescript
// Before
await logActivity('team_registered', `Team ${team.name} registered`);

// After
logger.info('Team registered', {
  action: 'team_registered',
  teamId: team.id,
  teamName: team.name,
  members: team.members.length
});
```

### Step 5: Add Log Viewer in Admin Panel
Create admin page to view, filter, and export logs

### Step 6: Configure Log Rotation
```typescript
new winston.transports.DailyRotateFile({
  filename: 'logs/it1camp-%DATE%.log',
  datePattern: 'YYYY-MM-DD',
  maxSize: '20m',
  maxFiles: '14d'
});
```

## Environment Variables

Add to `.env.local`:
```env
LOG_LEVEL=info
LOG_TO_FILE=true
LOG_TO_CONSOLE=true
LOG_TO_DATABASE=true
```

## Benefits of Enhanced Logging

1. **Better Debugging**: Structured logs with context
2. **Performance Monitoring**: Track response times, errors
3. **Audit Trail**: Complete history of all actions
4. **Error Tracking**: Automatic error capture with stack traces
5. **Analytics**: Analyze usage patterns, popular features
6. **Compliance**: Meet audit requirements for events

## Example Log Entries

```json
{
  "level": "info",
  "message": "Team registered successfully",
  "timestamp": "2025-01-20T10:30:45.123Z",
  "service": "it1camp",
  "action": "team_registered",
  "teamId": "123e4567-e89b-12d3-a456-426614174000",
  "teamName": "Code Warriors",
  "members": 3,
  "station": "Station Alpha",
  "deviceId": "abc123"
}
```

## Cost Considerations

- **Winston**: Free, open-source
- **Log Storage**: Supabase free tier includes 500MB database
- **File Storage**: Minimal disk space (~10-50MB per day)
- **Cloud Logging**: Optional (DataDog, LogRocket, etc.)

## Next Steps

1. ✅ Decide on logging library (Winston recommended)
2. Install and configure Winston
3. Create custom Supabase transport
4. Replace all `logActivity()` calls
5. Add admin log viewer
6. Configure log rotation
7. Set up alerts for critical errors
8. Document logging guidelines for team

---

**Status**: Ready to implement
**Estimated Time**: 2-3 hours
**Priority**: Medium (production enhancement)
