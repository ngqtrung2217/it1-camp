"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import {
  Wifi,
  WifiOff,
  Monitor,
  CheckCircle,
  Clock,
  AlertTriangle,
  RefreshCw,
  User,
} from "lucide-react";
import {
  NeonCard,
  NeonButton,
  GlitchText,
  TypewriterText,
  LoadingSpinner,
} from "@/components/ui";

type ConnectionStatus =
  | "connecting"
  | "connected"
  | "guest"
  | "pending"
  | "approved"
  | "blocked"
  | "error";

interface ConnectionStatusProps {
  status: ConnectionStatus;
  deviceName?: string;
  error?: string;
  onRetry?: () => void;
  className?: string;
}

const statusConfig: Record<
  ConnectionStatus,
  {
    icon: React.ReactNode;
    title: string;
    description: string;
    color: string;
  }
> = {
  connecting: {
    icon: <Wifi className="w-16 h-16 animate-pulse" />,
    title: "CONNECTING",
    description: "Establishing connection to the server...",
    color: "text-neon-cyan",
  },
  connected: {
    icon: <Wifi className="w-16 h-16" />,
    title: "CONNECTED",
    description: "Connection established. Waiting for handshake...",
    color: "text-neon-cyan",
  },
  guest: {
    icon: <User className="w-16 h-16" />,
    title: "GUEST ACCESS",
    description: "Connected as guest. Limited access mode.",
    color: "text-neon-purple",
  },
  pending: {
    icon: <Clock className="w-16 h-16 animate-pulse" />,
    title: "PENDING APPROVAL",
    description: "Waiting for admin to approve this station...",
    color: "text-neon-orange",
  },
  approved: {
    icon: <CheckCircle className="w-16 h-16" />,
    title: "APPROVED",
    description: "Station approved! Redirecting to lobby...",
    color: "text-neon-green",
  },
  blocked: {
    icon: <WifiOff className="w-16 h-16" />,
    title: "ACCESS DENIED",
    description: "This station has been blocked by the admin.",
    color: "text-neon-red",
  },
  error: {
    icon: <AlertTriangle className="w-16 h-16" />,
    title: "CONNECTION ERROR",
    description: "Failed to connect to the server.",
    color: "text-neon-red",
  },
};

export function ConnectionStatus({
  status,
  deviceName,
  error,
  onRetry,
  className,
}: ConnectionStatusProps) {
  const config = statusConfig[status];

  return (
    <div
      className={cn(
        "fixed inset-0 flex flex-col items-center justify-center bg-background grid-background",
        className
      )}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="flex flex-col items-center text-center p-8 max-w-md"
      >
        {/* Icon */}
        <motion.div
          animate={
            status === "connecting" || status === "pending"
              ? { scale: [1, 1.1, 1], opacity: [1, 0.7, 1] }
              : {}
          }
          transition={{ duration: 2, repeat: Infinity }}
          className={cn("mb-8", config.color)}
        >
          {config.icon}
        </motion.div>

        {/* Title */}
        <GlitchText
          text={config.title}
          as="h1"
          className={cn("text-3xl md:text-4xl mb-4", config.color)}
          animate={status === "pending"}
        />

        {/* Description */}
        <p className="text-foreground/60 mb-2">{config.description}</p>

        {/* Error message */}
        {error && <p className="text-neon-red text-sm mt-2">{error}</p>}

        {/* Device name if approved */}
        {status === "approved" && deviceName && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-4 p-4 rounded-lg border border-neon-green/30 bg-neon-green/5"
          >
            <p className="text-sm text-foreground/50">Station name:</p>
            <p className="text-xl font-bold text-neon-green font-[family-name:var(--font-orbitron)]">
              {deviceName}
            </p>
          </motion.div>
        )}

        {/* Loading indicator for connecting/pending */}
        {(status === "connecting" ||
          status === "connected" ||
          status === "pending") && (
          <div className="mt-8">
            <LoadingSpinner />
          </div>
        )}

        {/* Retry button for error */}
        {(status === "error" || status === "blocked") && onRetry && (
          <NeonButton
            variant={status === "error" ? "cyan" : "red"}
            className="mt-8"
            icon={<RefreshCw className="w-4 h-4" />}
            onClick={onRetry}
          >
            {status === "error" ? "Retry Connection" : "Request Access"}
          </NeonButton>
        )}

        {/* Terminal-style log */}
        <div className="mt-8 w-full max-w-sm">
          <div className="p-4 rounded-lg border border-border bg-background-card font-mono text-xs text-left">
            <div className="text-neon-green mb-1">
              {">"} System initializing...
            </div>
            <div className="text-foreground/50 mb-1">
              {">"} Fingerprint generated
            </div>
            {status !== "connecting" && (
              <div className="text-neon-cyan mb-1">{">"} Socket connected</div>
            )}
            {status === "guest" && (
              <div className="text-purple-400 mb-1">
                {">"} Guest mode activated
              </div>
            )}
            {status === "pending" && (
              <div className="text-neon-orange mb-1">
                {">"} Device registered, awaiting approval
              </div>
            )}
            {status === "approved" && (
              <div className="text-neon-green">{">"} ACCESS GRANTED</div>
            )}
            {status === "blocked" && (
              <div className="text-neon-red">{">"} ACCESS DENIED</div>
            )}
            {status === "error" && (
              <div className="text-neon-red">{">"} CONNECTION FAILED</div>
            )}
            <span className="animate-pulse">_</span>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

interface WaitingScreenProps {
  message?: string;
  subMessage?: string;
  showProgress?: boolean;
  className?: string;
}

export function WaitingScreen({
  message = "Please wait...",
  subMessage,
  showProgress = true,
  className,
}: WaitingScreenProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center min-h-[400px] text-center",
        className
      )}
    >
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
        className="w-16 h-16 border-4 border-neon-cyan/30 border-t-neon-cyan rounded-full mb-8"
      />

      <GlitchText
        text={message}
        as="h2"
        className="text-xl md:text-2xl text-neon-cyan mb-2"
      />

      {subMessage && <p className="text-foreground/50 text-sm">{subMessage}</p>}

      {showProgress && (
        <div className="mt-8 w-64 h-1 bg-background-secondary rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-neon-cyan"
            animate={{ x: ["-100%", "200%"] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
            style={{ width: "50%" }}
          />
        </div>
      )}
    </div>
  );
}
