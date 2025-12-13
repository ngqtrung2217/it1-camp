"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import {
  Monitor,
  Maximize2,
  X,
  MessageSquare,
  StopCircle,
  Play,
  Eye,
  EyeOff,
  Volume2,
  VolumeX,
} from "lucide-react";
import { NeonCard, NeonButton, GlitchText, StatusBadge } from "@/components/ui";
import { Device, Session, Team, Task } from "@/types/database";

interface StreamData {
  deviceId: string;
  deviceName: string;
  teamName?: string;
  taskType?: string;
  imageData: string;
  timestamp: number;
}

interface StreamTileProps {
  stream: StreamData;
  isSelected: boolean;
  onSelect: () => void;
  onForceSubmit?: () => void;
  className?: string;
}

function StreamTile({
  stream,
  isSelected,
  onSelect,
  onForceSubmit,
  className,
}: StreamTileProps) {
  const timeSinceUpdate = Date.now() - stream.timestamp;
  const isStale = timeSinceUpdate > 5000; // 5 seconds

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={{ scale: 1.02 }}
      onClick={onSelect}
      className={cn(
        "relative rounded-lg border overflow-hidden cursor-pointer transition-all",
        isSelected &&
          "ring-2 ring-neon-cyan shadow-[0_0_20px_rgba(0,229,255,0.3)]",
        !isSelected && "border-border hover:border-neon-cyan/50",
        isStale && "opacity-60",
        className
      )}
    >
      {/* Stream Image */}
      <div className="aspect-video bg-background-secondary relative">
        {stream.imageData ? (
          <img
            src={stream.imageData}
            alt={`Stream from ${stream.deviceName}`}
            className="w-full h-full object-contain"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-foreground/30">
            <Monitor className="w-8 h-8" />
          </div>
        )}

        {/* Status Overlay */}
        {isStale && (
          <div className="absolute inset-0 bg-background/80 flex items-center justify-center">
            <span className="text-xs text-neon-red">Signal Lost</span>
          </div>
        )}

        {/* Live indicator */}
        {!isStale && (
          <div className="absolute top-2 right-2 flex items-center gap-1 px-2 py-0.5 rounded bg-neon-red/80 text-white text-xs">
            <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
            LIVE
          </div>
        )}
      </div>

      {/* Info Bar */}
      <div className="p-2 bg-background-card border-t border-border">
        <div className="flex items-center justify-between">
          <div className="min-w-0">
            <p className="text-sm font-medium truncate">{stream.deviceName}</p>
            {stream.teamName && (
              <p className="text-xs text-foreground/50 truncate">
                {stream.teamName}
              </p>
            )}
          </div>
          {stream.taskType && (
            <StatusBadge
              status={stream.taskType}
              variant={
                stream.taskType === "code"
                  ? "info"
                  : stream.taskType === "draw"
                  ? "success"
                  : "pending"
              }
              size="sm"
            />
          )}
        </div>
      </div>
    </motion.div>
  );
}

interface StreamViewerModalProps {
  stream: StreamData | null;
  onClose: () => void;
  onForceSubmit?: () => void;
  onSendMessage?: (message: string) => void;
}

function StreamViewerModal({
  stream,
  onClose,
  onForceSubmit,
  onSendMessage,
}: StreamViewerModalProps) {
  const [message, setMessage] = React.useState("");

  if (!stream) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-background/95 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9 }}
        animate={{ scale: 1 }}
        exit={{ scale: 0.9 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl bg-background-card border border-border rounded-lg overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-border">
          <div className="flex items-center gap-3">
            <Monitor className="w-5 h-5 text-neon-cyan" />
            <div>
              <h3 className="font-medium">{stream.deviceName}</h3>
              {stream.teamName && (
                <p className="text-sm text-foreground/50">{stream.teamName}</p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <NeonButton
              variant="red"
              size="sm"
              icon={<StopCircle />}
              onClick={onForceSubmit}
            >
              Force Submit
            </NeonButton>
            <button
              onClick={onClose}
              className="p-2 rounded hover:bg-border/50 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Stream View */}
        <div className="aspect-video bg-background-secondary relative">
          {stream.imageData ? (
            <img
              src={stream.imageData}
              alt="Stream"
              className="w-full h-full object-contain"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center text-foreground/30">
              <Monitor className="w-16 h-16" />
              <p className="mt-4">No stream data</p>
            </div>
          )}

          {/* Live indicator */}
          <div className="absolute top-4 right-4 flex items-center gap-2 px-3 py-1 rounded bg-neon-red/80 text-white text-sm">
            <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
            LIVE
          </div>
        </div>

        {/* Message Input */}
        {onSendMessage && (
          <div className="p-4 border-t border-border">
            <div className="flex gap-2">
              <input
                type="text"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Send a message to this station..."
                className="flex-1 px-4 py-2 rounded-md border border-border bg-background-secondary text-foreground text-sm placeholder:text-foreground/30 focus:border-neon-cyan focus:ring-1 focus:ring-neon-cyan/50"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && message.trim()) {
                    onSendMessage(message);
                    setMessage("");
                  }
                }}
              />
              <NeonButton
                variant="cyan"
                icon={<MessageSquare />}
                onClick={() => {
                  if (message.trim()) {
                    onSendMessage(message);
                    setMessage("");
                  }
                }}
              >
                Send
              </NeonButton>
            </div>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}

interface LiveMonitorProps {
  streams: StreamData[];
  onForceSubmit?: (deviceId: string) => void;
  onSendMessage?: (deviceId: string, message: string) => void;
  className?: string;
}

export function LiveMonitor({
  streams,
  onForceSubmit,
  onSendMessage,
  className,
}: LiveMonitorProps) {
  const [selectedStream, setSelectedStream] = React.useState<StreamData | null>(
    null
  );
  const [gridCols, setGridCols] = React.useState(3);

  return (
    <>
      <NeonCard variant="cyan" className={cn("p-6", className)}>
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-neon-cyan/10 border border-neon-cyan/30">
              <Eye className="w-6 h-6 text-neon-cyan" />
            </div>
            <div>
              <GlitchText
                text="LIVE MONITOR"
                as="h2"
                className="text-xl text-neon-cyan"
              />
              <p className="text-xs text-foreground/50">
                {streams.length} active streams
              </p>
            </div>
          </div>

          {/* Grid Size Controls */}
          <div className="flex items-center gap-2">
            {[2, 3, 4].map((cols) => (
              <button
                key={cols}
                onClick={() => setGridCols(cols)}
                className={cn(
                  "px-3 py-1 rounded text-sm transition-colors",
                  gridCols === cols
                    ? "bg-neon-cyan/20 text-neon-cyan border border-neon-cyan"
                    : "bg-background-secondary text-foreground/50 border border-border hover:border-neon-cyan/50"
                )}
              >
                {cols}x{cols}
              </button>
            ))}
          </div>
        </div>

        {/* Stream Grid */}
        {streams.length > 0 ? (
          <div
            className="grid gap-4"
            style={{
              gridTemplateColumns: `repeat(${gridCols}, minmax(0, 1fr))`,
            }}
          >
            <AnimatePresence>
              {streams.map((stream) => (
                <StreamTile
                  key={stream.deviceId}
                  stream={stream}
                  isSelected={selectedStream?.deviceId === stream.deviceId}
                  onSelect={() => setSelectedStream(stream)}
                  onForceSubmit={() => onForceSubmit?.(stream.deviceId)}
                />
              ))}
            </AnimatePresence>
          </div>
        ) : (
          <div className="text-center py-12 text-foreground/40">
            <EyeOff className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>No active streams</p>
            <p className="text-xs mt-1">
              Streams will appear when stations start playing
            </p>
          </div>
        )}
      </NeonCard>

      {/* Full Screen Viewer */}
      <AnimatePresence>
        {selectedStream && (
          <StreamViewerModal
            stream={selectedStream}
            onClose={() => setSelectedStream(null)}
            onForceSubmit={() => {
              onForceSubmit?.(selectedStream.deviceId);
              setSelectedStream(null);
            }}
            onSendMessage={(msg) =>
              onSendMessage?.(selectedStream.deviceId, msg)
            }
          />
        )}
      </AnimatePresence>
    </>
  );
}
