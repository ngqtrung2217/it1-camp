"use client";

import React, { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Monitor,
  Smartphone,
  Tablet,
  Check,
  X,
  Edit,
  Trash2,
  Save,
  RefreshCw,
  Shield,
  ShieldOff,
  Search,
  Loader2,
  Power,
  Clock,
  MapPin,
  Radio,
} from "lucide-react";
import toast from "react-hot-toast";
import { GlitchText, NeonButton, NeonCard, StatusBadge } from "@/components/ui";
import { DeviceService, logActivity } from "@/lib/supabase-service";
import type { Device } from "@/types/database";

// Signal wave animation for devices
const SignalWaves = () => (
  <div className="absolute inset-0 pointer-events-none overflow-hidden">
    {[...Array(3)].map((_, i) => (
      <motion.div
        key={i}
        className="absolute top-1/2 left-1/2 w-32 h-32 border border-neon-green/20 rounded-full"
        style={{ transform: "translate(-50%, -50%)" }}
        initial={{ scale: 0.5, opacity: 0 }}
        animate={{
          scale: [0.5, 2, 3],
          opacity: [0, 0.3, 0],
        }}
        transition={{
          duration: 3,
          delay: i * 1,
          repeat: Infinity,
          ease: "easeOut",
        }}
      />
    ))}
  </div>
);

// Online indicator with pulse
const OnlineIndicator = ({ isOnline }: { isOnline: boolean }) => (
  <motion.div
    className={`relative w-2.5 h-2.5 rounded-full ${
      isOnline ? "bg-neon-green" : "bg-foreground/30"
    }`}
    animate={isOnline ? { scale: [1, 1.2, 1] } : {}}
    transition={{ duration: 2, repeat: Infinity }}
  >
    {isOnline && (
      <span className="absolute inset-0 rounded-full bg-neon-green animate-ping opacity-50" />
    )}
  </motion.div>
);

export default function DeviceManagementPage() {
  const [devices, setDevices] = useState<Device[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [editingDevice, setEditingDevice] = useState<Device | null>(null);
  const [editName, setEditName] = useState("");
  const [saving, setSaving] = useState(false);

  const loadDevices = useCallback(async () => {
    try {
      const devicesData = await DeviceService.getAll();
      setDevices(devicesData);
    } catch (error) {
      console.error("Failed to load devices:", error);
      toast.error("Failed to load devices");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDevices();

    // Subscribe to realtime updates
    const unsubscribe = DeviceService.subscribeToAll((updatedDevices) => {
      setDevices(updatedDevices);
    });

    return () => {
      unsubscribe();
    };
  }, [loadDevices]);

  const getDeviceIcon = (type: string) => {
    switch (type?.toLowerCase()) {
      case "mobile":
        return <Smartphone className="w-5 h-5" />;
      case "tablet":
        return <Tablet className="w-5 h-5" />;
      default:
        return <Monitor className="w-5 h-5" />;
    }
  };

  const handleApprove = async (device: Device) => {
    try {
      await DeviceService.updateStatus(device.id, "approved");
      await logActivity(
        "device_approved",
        `Device "${device.name || device.fingerprint}" approved`
      );
      toast.success("Device approved!");
    } catch (error) {
      console.error("Approve error:", error);
      toast.error("Failed to approve device");
    }
  };

  const handleBlock = async (device: Device) => {
    try {
      await DeviceService.updateStatus(device.id, "blocked");
      await logActivity(
        "device_blocked",
        `Device "${device.name || device.fingerprint}" blocked`
      );
      toast.success("Device blocked!");
    } catch (error) {
      console.error("Block error:", error);
      toast.error("Failed to block device");
    }
  };

  const handlePending = async (device: Device) => {
    try {
      await DeviceService.updateStatus(device.id, "pending");
      await logActivity(
        "device_reset",
        `Device "${device.name || device.fingerprint}" set to pending`
      );
      toast.success("Device set to pending!");
    } catch (error) {
      console.error("Reset error:", error);
      toast.error("Failed to reset device");
    }
  };

  const handleEdit = (device: Device) => {
    setEditingDevice(device);
    setEditName(device.name || "");
  };

  const handleSaveEdit = async () => {
    if (!editingDevice) return;
    setSaving(true);

    try {
      await DeviceService.update(editingDevice.id, { name: editName });
      await logActivity("device_renamed", `Device renamed to "${editName}"`);
      toast.success("Device name updated!");
      setEditingDevice(null);
      loadDevices();
    } catch (error) {
      console.error("Save error:", error);
      toast.error("Failed to update device");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (device: Device) => {
    if (
      !confirm(
        `Are you sure you want to delete device "${
          device.name || device.fingerprint
        }"?`
      )
    ) {
      return;
    }

    try {
      await DeviceService.delete(device.id);
      await logActivity(
        "device_deleted",
        `Device "${device.name || device.fingerprint}" deleted`
      );
      toast.success("Device deleted!");
      loadDevices();
    } catch (error) {
      console.error("Delete error:", error);
      toast.error("Failed to delete device");
    }
  };

  const filteredDevices = devices.filter((device) => {
    const matchesSearch =
      device.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      device.fingerprint.toLowerCase().includes(searchQuery.toLowerCase()) ||
      device.station?.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus =
      filterStatus === "all" || device.status === filterStatus;

    return matchesSearch && matchesStatus;
  });

  const stats = {
    total: devices.length,
    approved: devices.filter((d) => d.status === "approved").length,
    pending: devices.filter((d) => d.status === "pending").length,
    blocked: devices.filter((d) => d.status === "blocked").length,
    online: devices.filter((d) => d.is_online).length,
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-neon-cyan/30 border-t-neon-cyan rounded-full animate-spin mx-auto mb-4" />
          <p className="text-foreground/50">Loading devices...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 relative">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
        <div>
          <div className="flex items-center gap-3">
            <motion.div
              className="p-2 rounded-lg bg-neon-green/10 border border-neon-green/30"
              whileHover={{ scale: 1.1 }}
            >
              <Monitor className="w-6 h-6 text-neon-green" />
            </motion.div>
            <GlitchText
              text="DEVICE MANAGEMENT"
              as="h1"
              className="text-2xl md:text-3xl text-neon-cyan"
            />
          </div>
          <p className="text-foreground/50 text-sm mt-1 ml-14">
            Manage station devices and access
          </p>
        </div>
        <NeonButton variant="outline" onClick={loadDevices} className="gap-2">
          <RefreshCw className="w-4 h-4" />
          Refresh
        </NeonButton>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 relative z-10">
        {[
          { value: stats.total, label: "Total Devices", color: "neon-cyan" },
          { value: stats.approved, label: "Approved", color: "neon-green" },
          { value: stats.pending, label: "Pending", color: "neon-orange" },
          { value: stats.blocked, label: "Blocked", color: "neon-red" },
          { value: stats.online, label: "Online Now", color: "neon-purple" },
        ].map((stat, index) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
          >
            <NeonCard
              className="p-4 text-center group relative overflow-hidden"
              hover
            >
              <motion.p
                className={`text-2xl font-bold text-${stat.color} font-[family-name:var(--font-orbitron)]`}
                whileHover={{ scale: 1.1 }}
              >
                {stat.value}
              </motion.p>
              <p className="text-xs text-foreground/50">{stat.label}</p>
            </NeonCard>
          </motion.div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4 relative z-10">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-foreground/30" />
          <input
            type="text"
            placeholder="Search by name, fingerprint, or station..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-background-secondary border border-border rounded-lg focus:border-neon-cyan focus:outline-none transition-colors"
          />
        </div>
        <div className="flex gap-2">
          {["all", "approved", "pending", "blocked"].map((status) => (
            <NeonButton
              key={status}
              variant={filterStatus === status ? "cyan" : "outline"}
              size="sm"
              onClick={() => setFilterStatus(status)}
            >
              {status.charAt(0).toUpperCase() + status.slice(1)}
            </NeonButton>
          ))}
        </div>
      </div>

      {/* Devices List */}
      <div className="space-y-4 relative z-10">
        <AnimatePresence>
          {filteredDevices.map((device, index) => (
            <motion.div
              key={device.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ delay: index * 0.03 }}
            >
              <NeonCard className="p-4">
                <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                  {/* Device Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-2">
                      <div
                        className={`p-2 rounded-lg ${
                          device.status === "approved"
                            ? "bg-neon-green/10 border border-neon-green/30 text-neon-green"
                            : device.status === "blocked"
                            ? "bg-neon-red/10 border border-neon-red/30 text-neon-red"
                            : "bg-neon-orange/10 border border-neon-orange/30 text-neon-orange"
                        }`}
                      >
                        {getDeviceIcon(device.device_type || "desktop")}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="font-medium truncate">
                            {device.name || "Unnamed Device"}
                          </h3>
                          {device.is_online && (
                            <span className="flex items-center gap-1 text-xs text-neon-green">
                              <Power className="w-3 h-3" />
                              Online
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-foreground/40 font-mono truncate">
                          {device.fingerprint}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-sm text-foreground/50">
                      {device.station && (
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3 h-3" />
                          {device.station}
                        </span>
                      )}
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        Last:{" "}
                        {device.last_active
                          ? new Date(device.last_active).toLocaleString()
                          : "Never"}
                      </span>
                    </div>
                  </div>

                  {/* Status & Actions */}
                  <div className="flex items-center gap-4">
                    <StatusBadge
                      status={device.status}
                      variant={
                        device.status === "approved"
                          ? "success"
                          : device.status === "blocked"
                          ? "error"
                          : "warning"
                      }
                    />

                    <div className="flex items-center gap-2">
                      {device.status !== "approved" && (
                        <NeonButton
                          variant="green"
                          size="sm"
                          onClick={() => handleApprove(device)}
                          title="Approve"
                        >
                          <Shield className="w-4 h-4" />
                        </NeonButton>
                      )}
                      {device.status !== "pending" && (
                        <NeonButton
                          variant="outline"
                          size="sm"
                          onClick={() => handlePending(device)}
                          title="Set Pending"
                        >
                          <RefreshCw className="w-4 h-4" />
                        </NeonButton>
                      )}
                      {device.status !== "blocked" && (
                        <NeonButton
                          variant="red"
                          size="sm"
                          onClick={() => handleBlock(device)}
                          title="Block"
                        >
                          <ShieldOff className="w-4 h-4" />
                        </NeonButton>
                      )}
                      <NeonButton
                        variant="outline"
                        size="sm"
                        onClick={() => handleEdit(device)}
                        title="Edit Name"
                      >
                        <Edit className="w-4 h-4" />
                      </NeonButton>
                      <NeonButton
                        variant="red"
                        size="sm"
                        onClick={() => handleDelete(device)}
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </NeonButton>
                    </div>
                  </div>
                </div>
              </NeonCard>
            </motion.div>
          ))}
        </AnimatePresence>

        {filteredDevices.length === 0 && (
          <div className="text-center py-12">
            <Monitor className="w-12 h-12 mx-auto text-foreground/20 mb-4" />
            <p className="text-foreground/50">
              {searchQuery || filterStatus !== "all"
                ? "No devices match your filters"
                : "No devices registered yet"}
            </p>
          </div>
        )}
      </div>

      {/* Edit Modal */}
      <AnimatePresence>
        {editingDevice && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
              onClick={() => setEditingDevice(null)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md bg-background border border-border rounded-xl p-6 z-50"
            >
              <h2 className="text-lg font-medium mb-4">Edit Device Name</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Device Name
                  </label>
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    placeholder="e.g., Station A - Main PC"
                    className="w-full px-4 py-2 bg-background-secondary border border-border rounded-lg focus:border-neon-cyan"
                  />
                </div>
                <div className="text-sm text-foreground/50">
                  <p className="font-mono text-xs truncate">
                    Fingerprint: {editingDevice.fingerprint}
                  </p>
                </div>
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <NeonButton
                  variant="outline"
                  onClick={() => setEditingDevice(null)}
                >
                  Cancel
                </NeonButton>
                <NeonButton
                  variant="cyan"
                  onClick={handleSaveEdit}
                  disabled={saving}
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  Save
                </NeonButton>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
