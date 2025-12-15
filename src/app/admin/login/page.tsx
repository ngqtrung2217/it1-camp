"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Lock,
  Eye,
  EyeOff,
  Shield,
  AlertCircle,
  Zap,
  Terminal,
  Cpu,
  Database,
  Wifi,
} from "lucide-react";
import toast from "react-hot-toast";
import { GlitchText, NeonButton, NeonCard } from "@/components/ui";

// Cyber Background Effects
const HexGrid = () => {
  const hexagons = Array.from({ length: 20 }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    y: Math.random() * 100,
    delay: Math.random() * 5,
    duration: 3 + Math.random() * 4,
  }));

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {hexagons.map((hex) => (
        <motion.div
          key={hex.id}
          className="absolute w-16 h-16 border border-neon-cyan/10"
          style={{
            left: `${hex.x}%`,
            top: `${hex.y}%`,
            clipPath:
              "polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)",
          }}
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{
            opacity: [0, 0.3, 0],
            scale: [0.5, 1, 0.5],
          }}
          transition={{
            duration: hex.duration,
            delay: hex.delay,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
      ))}
    </div>
  );
};

const CircuitLines = () => (
  <svg className="absolute inset-0 w-full h-full opacity-10 pointer-events-none">
    <defs>
      <pattern
        id="circuit"
        x="0"
        y="0"
        width="100"
        height="100"
        patternUnits="userSpaceOnUse"
      >
        <path
          d="M 10 50 L 40 50 L 50 40 L 60 40 M 50 40 L 50 10 M 60 90 L 60 60 L 70 50 L 90 50 M 10 80 L 30 80 L 40 70"
          fill="none"
          stroke="var(--neon-cyan)"
          strokeWidth="1"
        />
        <circle cx="40" cy="50" r="2" fill="var(--neon-cyan)" />
        <circle cx="60" cy="40" r="2" fill="var(--neon-cyan)" />
        <circle cx="50" cy="10" r="2" fill="var(--neon-cyan)" />
        <circle cx="90" cy="50" r="2" fill="var(--neon-cyan)" />
      </pattern>
    </defs>
    <rect width="100%" height="100%" fill="url(#circuit)" />
  </svg>
);

const DataStream = () => {
  const streams = Array.from({ length: 8 }, (_, i) => i);

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {streams.map((i) => (
        <motion.div
          key={i}
          className="absolute h-px bg-neon-cyan/30"
          style={{
            top: `${10 + i * 12}%`,
            left: 0,
            width: "100%",
          }}
          initial={{ scaleX: 0, opacity: 0 }}
          animate={{
            scaleX: [0, 1, 0],
            opacity: [0, 0.5, 0],
          }}
          transition={{
            duration: 3,
            delay: i * 0.4,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
      ))}
    </div>
  );
};

const FloatingIcons = () => {
  const icons = [Terminal, Cpu, Database, Wifi, Zap];
  const items = Array.from({ length: 10 }, (_, i) => ({
    id: i,
    Icon: icons[i % icons.length],
    x: Math.random() * 100,
    y: Math.random() * 100,
    delay: Math.random() * 3,
  }));

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {items.map(({ id, Icon, x, y, delay }) => (
        <motion.div
          key={id}
          className="absolute text-neon-cyan/10"
          style={{ left: `${x}%`, top: `${y}%` }}
          initial={{ opacity: 0, y: 20 }}
          animate={{
            opacity: [0, 0.3, 0],
            y: [20, -20, 20],
          }}
          transition={{
            duration: 6,
            delay,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        >
          <Icon className="w-8 h-8" />
        </motion.div>
      ))}
    </div>
  );
};

// Animated Shield Logo
const AnimatedShield = () => (
  <motion.div
    initial={{ scale: 0, rotateY: -180 }}
    animate={{ scale: 1, rotateY: 0 }}
    transition={{ type: "spring", delay: 0.2, duration: 1 }}
    className="relative"
  >
    <div className="w-24 h-24 mx-auto mb-6 relative">
      {/* Glow effect */}
      <div className="absolute inset-0 rounded-2xl bg-neon-cyan/20 blur-xl animate-pulse" />

      {/* Main shield */}
      <motion.div
        className="relative w-full h-full rounded-2xl bg-background-card border-2 border-neon-cyan flex items-center justify-center overflow-hidden"
        animate={{
          borderColor: [
            "rgba(0, 255, 255, 0.5)",
            "rgba(0, 255, 255, 1)",
            "rgba(0, 255, 255, 0.5)",
          ],
        }}
        transition={{ duration: 2, repeat: Infinity }}
      >
        {/* Scan line effect inside shield */}
        <motion.div
          className="absolute inset-0 bg-neon-cyan/10"
          initial={{ y: "-100%" }}
          animate={{ y: "200%" }}
          transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
          style={{ height: "50%" }}
        />

        <Shield className="w-12 h-12 text-neon-cyan relative z-10" />
      </motion.div>
    </div>
  </motion.div>
);

// Status Indicator
const SystemStatus = () => {
  const [statuses] = useState([
    { label: "FIREWALL", status: "ACTIVE" },
    { label: "ENCRYPTION", status: "AES-256" },
    { label: "CONNECTION", status: "SECURE" },
  ]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 0.5 }}
      className="flex justify-center gap-4 mb-6 text-xs font-mono"
    >
      {statuses.map((item, i) => (
        <motion.div
          key={item.label}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 + i * 0.1 }}
          className="flex items-center gap-1"
        >
          <motion.span
            className="w-1.5 h-1.5 rounded-full bg-neon-green"
            animate={{ opacity: [1, 0.3, 1] }}
            transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }}
          />
          <span className="text-foreground/40">{item.label}:</span>
          <span className="text-neon-cyan">{item.status}</span>
        </motion.div>
      ))}
    </motion.div>
  );
};

export default function AdminLoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [typedText, setTypedText] = useState("");

  // Typewriter effect for title
  useEffect(() => {
    const text = "SECURE ACCESS TERMINAL";
    let index = 0;
    const interval = setInterval(() => {
      if (index <= text.length) {
        setTypedText(text.slice(0, index));
        index++;
      } else {
        clearInterval(interval);
      }
    }, 50);
    return () => clearInterval(interval);
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password, action: "login" }),
      });

      const data = await res.json();

      if (data.success) {
        toast.success("Access Granted!");
        router.push("/admin/dashboard");
      } else {
        setError(data.message || "Access Denied");
        toast.error("Access Denied");
      }
    } catch (err) {
      setError("Connection error. Please try again.");
      toast.error("Connection error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative bg-background overflow-hidden">
      {/* Background Effects */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(0,255,255,0.03)_0%,transparent_70%)]" />
      <HexGrid />
      <CircuitLines />
      <DataStream />
      <FloatingIcons />

      {/* Vignette */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,rgba(0,0,0,0.5)_100%)] pointer-events-none" />

      {/* Corner Decorations */}
      <div className="absolute top-4 left-4 w-16 h-16 border-l-2 border-t-2 border-neon-cyan/30" />
      <div className="absolute top-4 right-4 w-16 h-16 border-r-2 border-t-2 border-neon-cyan/30" />
      <div className="absolute bottom-4 left-4 w-16 h-16 border-l-2 border-b-2 border-neon-cyan/30" />
      <div className="absolute bottom-4 right-4 w-16 h-16 border-r-2 border-b-2 border-neon-cyan/30" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md relative z-10"
      >
        <div className="text-center mb-8">
          <AnimatedShield />

          <div className="h-8 mb-2">
            <span className="text-sm font-mono text-neon-cyan tracking-widest">
              {typedText}
              <motion.span
                animate={{ opacity: [1, 0] }}
                transition={{ duration: 0.5, repeat: Infinity }}
              >
                _
              </motion.span>
            </span>
          </div>

          <GlitchText
            text="ADMIN ACCESS"
            as="h1"
            className="text-3xl text-neon-cyan mb-2"
          />

          <SystemStatus />
        </div>

        {/* Login Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3 }}
        >
          <NeonCard variant="cyan" className="p-8 relative overflow-hidden">
            {/* Card scan line */}
            <motion.div
              className="absolute left-0 right-0 h-px bg-neon-cyan/50"
              initial={{ top: 0 }}
              animate={{ top: "100%" }}
              transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
            />

            <form onSubmit={handleLogin} className="space-y-6 relative">
              {/* Input Field */}
              <div>
                <label className="block text-sm font-mono text-foreground/70 mb-2 flex items-center gap-2">
                  <Terminal className="w-4 h-4 text-neon-cyan" />
                  AUTHENTICATION KEY
                </label>
                <div className="relative group">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-foreground/40 group-focus-within:text-neon-cyan transition-colors" />
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-10 pr-12 py-3 bg-background border border-border rounded-lg focus:outline-none focus:border-neon-cyan focus:ring-1 focus:ring-neon-cyan transition-all font-mono"
                    placeholder="••••••••••••"
                    required
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-foreground/40 hover:text-neon-cyan transition-colors"
                  >
                    {showPassword ? (
                      <EyeOff className="w-5 h-5" />
                    ) : (
                      <Eye className="w-5 h-5" />
                    )}
                  </button>

                  {/* Animated border */}
                  <motion.div
                    className="absolute inset-0 rounded-lg pointer-events-none"
                    style={{ border: "1px solid transparent" }}
                    animate={{
                      boxShadow: password
                        ? [
                            "0 0 0 0 rgba(0,255,255,0)",
                            "0 0 10px 2px rgba(0,255,255,0.3)",
                            "0 0 0 0 rgba(0,255,255,0)",
                          ]
                        : "none",
                    }}
                    transition={{ duration: 2, repeat: Infinity }}
                  />
                </div>
              </div>

              {/* Error Message */}
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -10, height: 0 }}
                  animate={{ opacity: 1, y: 0, height: "auto" }}
                  className="flex items-center gap-2 p-3 rounded-lg bg-neon-red/10 border border-neon-red/30 text-neon-red text-sm font-mono"
                >
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>ERROR: {error}</span>
                </motion.div>
              )}

              {/* Submit Button */}
              <NeonButton
                type="submit"
                variant="cyan"
                size="lg"
                className="w-full"
                disabled={loading || !password}
              >
                {loading ? (
                  <div className="flex items-center justify-center gap-2">
                    <motion.div
                      className="w-5 h-5 border-2 border-neon-cyan/30 border-t-neon-cyan rounded-full"
                      animate={{ rotate: 360 }}
                      transition={{
                        duration: 1,
                        repeat: Infinity,
                        ease: "linear",
                      }}
                    />
                    <span className="font-mono">AUTHENTICATING...</span>
                  </div>
                ) : (
                  <span className="flex items-center justify-center gap-2 font-mono">
                    <Zap className="w-5 h-5" />
                    INITIALIZE ACCESS
                  </span>
                )}
              </NeonButton>
            </form>
          </NeonCard>
        </motion.div>

        {/* Footer */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="text-center mt-6"
        >
          <p className="text-foreground/30 text-xs font-mono tracking-wider">
            IT1-CAMP ADMIN PANEL • ENCRYPTED CONNECTION
          </p>
          <div className="flex justify-center gap-2 mt-2">
            {[0, 1, 2].map((i) => (
              <motion.div
                key={i}
                className="w-1 h-1 rounded-full bg-neon-cyan/50"
                animate={{ opacity: [0.3, 1, 0.3] }}
                transition={{ duration: 1.5, delay: i * 0.2, repeat: Infinity }}
              />
            ))}
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}
