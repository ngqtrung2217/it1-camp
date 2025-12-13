"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Lock, Eye, EyeOff, Shield, AlertCircle } from "lucide-react";
import toast from "react-hot-toast";
import { GlitchText, NeonButton, NeonCard } from "@/components/ui";

export default function AdminLoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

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
        toast.success("Login successful!");
        router.push("/admin/dashboard");
      } else {
        setError(data.message || "Invalid password");
        toast.error("Invalid password");
      }
    } catch (err) {
      setError("Connection error. Please try again.");
      toast.error("Connection error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 grid-background">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        <div className="text-center mb-8">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", delay: 0.2 }}
            className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-neon-cyan/10 border-2 border-neon-cyan flex items-center justify-center"
          >
            <Shield className="w-10 h-10 text-neon-cyan" />
          </motion.div>
          <GlitchText
            text="ADMIN ACCESS"
            as="h1"
            className="text-3xl text-neon-cyan mb-2"
          />
          <p className="text-foreground/50 text-sm">
            Enter admin password to continue
          </p>
        </div>

        <NeonCard variant="cyan" className="p-8">
          <form onSubmit={handleLogin} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-foreground/70 mb-2">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-foreground/40" />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-12 py-3 bg-background border border-border rounded-lg focus:outline-none focus:border-neon-cyan focus:ring-1 focus:ring-neon-cyan transition-colors"
                  placeholder="Enter admin password"
                  required
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-foreground/40 hover:text-foreground transition-colors"
                >
                  {showPassword ? (
                    <EyeOff className="w-5 h-5" />
                  ) : (
                    <Eye className="w-5 h-5" />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center gap-2 p-3 rounded-lg bg-neon-red/10 border border-neon-red/30 text-neon-red text-sm"
              >
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                {error}
              </motion.div>
            )}

            <NeonButton
              type="submit"
              variant="cyan"
              size="lg"
              className="w-full"
              disabled={loading || !password}
            >
              {loading ? (
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 border-2 border-neon-cyan/30 border-t-neon-cyan rounded-full animate-spin" />
                  Authenticating...
                </div>
              ) : (
                <>
                  <Lock className="w-5 h-5 mr-2" />
                  Login to Admin Panel
                </>
              )}
            </NeonButton>
          </form>
        </NeonCard>

        <p className="text-center text-foreground/30 text-xs mt-6">
          IT1-CAMP Admin Panel • Protected Access
        </p>
      </motion.div>
    </div>
  );
}
