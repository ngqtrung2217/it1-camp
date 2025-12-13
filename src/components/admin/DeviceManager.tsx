"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import {
  Monitor,
  Check,
  X,
  MoreVertical,
  Eye,
  Ban,
  Edit2,
  RefreshCw,
  Wifi,
  WifiOff,
  Users,
} from "lucide-react";
import {
  NeonCard,
  NeonButton,
  GlitchText,
  StatusBadge,
  getStatusVariant,
  Input,
} from "@/components/ui";
import { Device, DeviceStatus } from "@/types/database";

interface DeviceCardProps {
  device: Device;
  onApprove: (device: Device, name: string) => void;
  onBlock: (device: Device) => void;
  onRename: (device: Device, name: string) => void;
  onViewStream?: (device: Device) => void;
  showStream?: boolean;
  streamData?: string;
}

export function DeviceCard({
  device,
  onApprove,
  onBlock,
  onRename,
  onViewStream,
  showStream,
  streamData,
}: DeviceCardProps) {
  const [isEditing, setIsEditing] = React.useState(false);
  const [editName, setEditName] = React.useState(device.name || "");
  const [showMenu, setShowMenu] = React.useState(false);

  const statusConfig: Record<
    DeviceStatus,
    { label: string; variant: "success" | "pending" | "error" }
  > = {
    guest: { label: "Guest", variant: "pending" },
    approved: { label: "Active", variant: "success" },
    pending: { label: "Pending", variant: "pending" },
    blocked: { label: "Blocked", variant: "error" },
  };

  const { label, variant } = statusConfig[device.status];

  const handleSaveName = () => {
    if (device.status === "pending") {
      onApprove(device, editName);
    } else {
      onRename(device, editName);
    }
    setIsEditing(false);
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      className={cn(
        "relative p-4 rounded-lg border bg-background-card/50 backdrop-blur",
        device.status === "approved" && "border-neon-green/30",
        device.status === "guest" && "border-purple-400/30",
        device.status === "pending" && "border-neon-orange/30 animate-pulse",
        device.status === "blocked" && "border-neon-red/30 opacity-60"
      )}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <div
            className={cn(
              "p-2 rounded-lg",
              device.status === "approved" && "bg-neon-green/10",
              device.status === "guest" && "bg-purple-400/10",
              device.status === "pending" && "bg-neon-orange/10",
              device.status === "blocked" && "bg-neon-red/10"
            )}
          >
            <Monitor
              className={cn(
                "w-5 h-5",
                device.status === "approved" && "text-neon-green",
                device.status === "guest" && "text-purple-400",
                device.status === "pending" && "text-neon-orange",
                device.status === "blocked" && "text-neon-red"
              )}
            />
          </div>
          <div>
            {isEditing ? (
              <div className="flex items-center gap-2">
                <Input
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder="Station name"
                  className="h-8 text-sm w-32"
                  autoFocus
                />
                <NeonButton size="sm" variant="green" onClick={handleSaveName}>
                  <Check className="w-3 h-3" />
                </NeonButton>
                <NeonButton
                  size="sm"
                  variant="outline"
                  onClick={() => setIsEditing(false)}
                >
                  <X className="w-3 h-3" />
                </NeonButton>
              </div>
            ) : (
              <>
                <h3 className="font-medium text-sm">
                  {device.name || "Unnamed Station"}
                </h3>
                <p className="text-xs text-foreground/40 font-mono truncate max-w-[150px]">
                  {device.fingerprint.slice(0, 8)}...
                </p>
              </>
            )}
          </div>
        </div>

        <div className="relative">
          <button
            onClick={() => setShowMenu(!showMenu)}
            className="p-1 rounded hover:bg-border/50 transition-colors"
          >
            <MoreVertical className="w-4 h-4 text-foreground/50" />
          </button>

          <AnimatePresence>
            {showMenu && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="absolute right-0 top-full mt-1 z-10 min-w-[140px] py-1 rounded-lg border border-border bg-background-card shadow-xl"
              >
                <button
                  onClick={() => {
                    setIsEditing(true);
                    setShowMenu(false);
                  }}
                  className="w-full px-3 py-1.5 text-left text-sm flex items-center gap-2 hover:bg-border/30"
                >
                  <Edit2 className="w-3 h-3" />
                  Rename
                </button>
                {onViewStream && device.status === "approved" && (
                  <button
                    onClick={() => {
                      onViewStream(device);
                      setShowMenu(false);
                    }}
                    className="w-full px-3 py-1.5 text-left text-sm flex items-center gap-2 hover:bg-border/30 text-neon-cyan"
                  >
                    <Eye className="w-3 h-3" />
                    View Stream
                  </button>
                )}
                <button
                  onClick={() => {
                    onBlock(device);
                    setShowMenu(false);
                  }}
                  className="w-full px-3 py-1.5 text-left text-sm flex items-center gap-2 hover:bg-border/30 text-neon-red"
                >
                  <Ban className="w-3 h-3" />
                  {device.status === "blocked" ? "Unblock" : "Block"}
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Status & Info */}
      <div className="flex items-center justify-between mb-3">
        <StatusBadge
          status={label}
          variant={variant}
          pulse={device.status === "pending"}
          size="sm"
        />
        {device.current_team_id && (
          <div className="flex items-center gap-1 text-xs text-foreground/50">
            <Users className="w-3 h-3" />
            <span>In game</span>
          </div>
        )}
      </div>

      {/* Stream Preview */}
      {showStream && streamData && (
        <div className="mt-3 rounded-lg overflow-hidden border border-border aspect-video bg-background-secondary">
          <img
            src={streamData}
            alt="Stream"
            className="w-full h-full object-contain"
          />
        </div>
      )}

      {/* Actions for Guest */}
      {device.status === "guest" && !isEditing && (
        <div className="flex gap-2 mt-3">
          <NeonButton
            variant="green"
            size="sm"
            className="flex-1"
            icon={<Check className="w-3 h-3" />}
            onClick={() => setIsEditing(true)}
          >
            Approve as Member
          </NeonButton>
          <NeonButton
            variant="red"
            size="sm"
            className="flex-1"
            icon={<X className="w-3 h-3" />}
            onClick={() => onBlock(device)}
          >
            Block
          </NeonButton>
        </div>
      )}

      {/* Actions for Pending */}
      {device.status === "pending" && !isEditing && (
        <div className="flex gap-2 mt-3">
          <NeonButton
            variant="green"
            size="sm"
            className="flex-1"
            icon={<Check className="w-3 h-3" />}
            onClick={() => setIsEditing(true)}
          >
            Approve
          </NeonButton>
          <NeonButton
            variant="red"
            size="sm"
            icon={<X className="w-3 h-3" />}
            onClick={() => onBlock(device)}
          >
            Reject
          </NeonButton>
        </div>
      )}
    </motion.div>
  );
}

interface DeviceManagerProps {
  devices: Device[];
  onApprove: (device: Device, name: string) => void;
  onBlock: (device: Device) => void;
  onRename: (device: Device, name: string) => void;
  onRefresh: () => void;
  className?: string;
}

export function DeviceManager({
  devices,
  onApprove,
  onBlock,
  onRename,
  onRefresh,
  className,
}: DeviceManagerProps) {
  const guestDevices = devices.filter((d) => d.status === "guest");
  const pendingDevices = devices.filter((d) => d.status === "pending");
  const approvedDevices = devices.filter((d) => d.status === "approved");
  const blockedDevices = devices.filter((d) => d.status === "blocked");

  return (
    <NeonCard variant="cyan" className={cn("p-6", className)}>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-neon-cyan/10 border border-neon-cyan/30">
            <Monitor className="w-6 h-6 text-neon-cyan" />
          </div>
          <div>
            <GlitchText
              text="DEVICE MANAGER"
              as="h2"
              className="text-xl text-neon-cyan"
            />
            <p className="text-xs text-foreground/50">
              {devices.length} devices connected
            </p>
          </div>
        </div>

        <NeonButton
          variant="outline"
          size="sm"
          icon={<RefreshCw className="w-4 h-4" />}
          onClick={onRefresh}
        >
          Refresh
        </NeonButton>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <div className="p-3 rounded-lg bg-neon-orange/5 border border-neon-orange/20 text-center">
          <div className="text-2xl font-bold text-neon-orange font-[family-name:var(--font-orbitron)]">
            {pendingDevices.length}
          </div>
          <div className="text-xs text-foreground/50">Pending</div>
        </div>
        <div className="p-3 rounded-lg bg-neon-green/5 border border-neon-green/20 text-center">
          <div className="text-2xl font-bold text-neon-green font-[family-name:var(--font-orbitron)]">
            {approvedDevices.length}
          </div>
          <div className="text-xs text-foreground/50">Active</div>
        </div>
        <div className="p-3 rounded-lg bg-neon-red/5 border border-neon-red/20 text-center">
          <div className="text-2xl font-bold text-neon-red font-[family-name:var(--font-orbitron)]">
            {blockedDevices.length}
          </div>
          <div className="text-xs text-foreground/50">Blocked</div>
        </div>
        <div className="p-3 rounded-lg bg-purple-400/5 border border-purple-400/20 text-center">
          <div className="text-2xl font-bold text-purple-400 font-[family-name:var(--font-orbitron)]">
            {guestDevices.length}
          </div>
          <div className="text-xs text-foreground/50">Guests</div>
        </div>
      </div>

      {/* Guest Devices */}
      {guestDevices.length > 0 && (
        <div className="mb-6">
          <h3 className="text-sm font-medium text-purple-400 mb-3 flex items-center gap-2">
            <Wifi className="w-4 h-4" />
            Guest Devices ({guestDevices.length})
          </h3>
          <div className="grid gap-3">
            <AnimatePresence>
              {guestDevices.map((device) => (
                <DeviceCard
                  key={device.id}
                  device={device}
                  onApprove={onApprove}
                  onBlock={onBlock}
                  onRename={onRename}
                />
              ))}
            </AnimatePresence>
          </div>
        </div>
      )}

      {/* Pending Requests */}
      {pendingDevices.length > 0 && (
        <div className="mb-6">
          <h3 className="text-sm font-medium text-neon-orange mb-3 flex items-center gap-2">
            <Wifi className="w-4 h-4" />
            Pending Approval ({pendingDevices.length})
          </h3>
          <div className="grid gap-3">
            <AnimatePresence>
              {pendingDevices.map((device) => (
                <DeviceCard
                  key={device.id}
                  device={device}
                  onApprove={onApprove}
                  onBlock={onBlock}
                  onRename={onRename}
                />
              ))}
            </AnimatePresence>
          </div>
        </div>
      )}

      {/* Approved Devices */}
      <div>
        <h3 className="text-sm font-medium text-neon-green mb-3 flex items-center gap-2">
          <Check className="w-4 h-4" />
          Active Stations ({approvedDevices.length})
        </h3>
        {approvedDevices.length > 0 ? (
          <div className="grid grid-cols-2 gap-3">
            <AnimatePresence>
              {approvedDevices.map((device) => (
                <DeviceCard
                  key={device.id}
                  device={device}
                  onApprove={onApprove}
                  onBlock={onBlock}
                  onRename={onRename}
                />
              ))}
            </AnimatePresence>
          </div>
        ) : (
          <div className="text-center py-8 text-foreground/40">
            <WifiOff className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No active stations</p>
          </div>
        )}
      </div>
    </NeonCard>
  );
}
