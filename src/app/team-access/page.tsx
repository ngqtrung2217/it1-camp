"use client";

import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { Lock, ArrowRight, AlertCircle, Zap } from "lucide-react";
import { GlitchText, NeonButton, NeonCard } from "@/components/ui";
import { TeamService } from "@/lib/supabase-service";

export default function TeamAccessPage() {
  const router = useRouter();
  const [accessCode, setAccessCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [savedCode, setSavedCode] = useState<string | null>(null);

  useEffect(() => {
    // Check for saved access code
    const saved = localStorage.getItem("last_access_code");
    if (saved) {
      setSavedCode(saved);
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (accessCode.length !== 6) {
      setError("Access code must be 6 digits");
      return;
    }

    setLoading(true);

    try {
      const team = await TeamService.getByAccessCode(accessCode);

      if (!team) {
        setError("Invalid access code. Please try again.");
        setLoading(false);
        return;
      }

      // Store team data in localStorage for station page to pick up
      localStorage.setItem("selected_team_id", team.id);
      localStorage.setItem("selected_team_name", team.name);
      localStorage.setItem("selected_team_data", JSON.stringify(team));

      // Save access code for quick access next time
      localStorage.setItem("last_access_code", accessCode);

      // Redirect to station with team loaded
      router.push("/station");
    } catch (err) {
      setError("Failed to verify access code");
      setLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, "").slice(0, 6);
    setAccessCode(value);
  };

  const handleQuickAccess = async () => {
    if (!savedCode) return;
    setAccessCode(savedCode);

    // Auto-submit with saved code
    setLoading(true);
    try {
      const team = await TeamService.getByAccessCode(savedCode);
      if (!team) {
        setError("Saved code is no longer valid");
        localStorage.removeItem("last_access_code");
        setSavedCode(null);
        setLoading(false);
        return;
      }

      localStorage.setItem("selected_team_id", team.id);
      localStorage.setItem("selected_team_name", team.name);
      localStorage.setItem("selected_team_data", JSON.stringify(team));
      router.push("/station");
    } catch (err) {
      setError("Failed to access team");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background p-4 sm:p-6 lg:p-10 relative overflow-hidden">
      {/* Background Effects */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <motion.div
          animate={{ scale: [1, 1.2, 1], opacity: [0.05, 0.08, 0.05] }}
          transition={{ duration: 8, repeat: Infinity }}
          className="absolute top-0 left-1/4 w-96 h-96 bg-neon-cyan rounded-full blur-[100px]"
        />
        <motion.div
          animate={{ scale: [1, 1.3, 1], opacity: [0.05, 0.08, 0.05] }}
          transition={{ duration: 10, repeat: Infinity, delay: 2 }}
          className="absolute bottom-0 right-1/4 w-96 h-96 bg-neon-purple rounded-full blur-[100px]"
        />
      </div>

      <div className="relative max-w-md mx-auto z-10">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-neon-cyan/10 border-2 border-neon-cyan/20 mb-6">
            <Lock className="w-10 h-10 text-neon-cyan" />
          </div>
          <GlitchText
            text="Team Access"
            as="h1"
            className="text-3xl sm:text-4xl text-neon-cyan mb-2"
          />
          <p className="text-foreground/50 text-sm sm:text-base">
            Enter your 6-digit team code to continue
          </p>
        </motion.div>

        {/* Access Form */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="space-y-4"
        >
          {/* Quick Access with Saved Code */}
          {savedCode && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.3 }}
            >
              <NeonCard className="p-4 bg-neon-green/5 border-neon-green/30">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-neon-green/10">
                      <Zap className="w-5 h-5 text-neon-green" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-neon-green">
                        Quick Access
                      </p>
                      <p className="text-xs text-foreground/50">
                        Last used: {savedCode}
                      </p>
                    </div>
                  </div>
                  <NeonButton
                    variant="green"
                    size="sm"
                    onClick={handleQuickAccess}
                    disabled={loading}
                  >
                    Use Saved
                  </NeonButton>
                </div>
              </NeonCard>
            </motion.div>
          )}

          <NeonCard className="p-6 sm:p-8">
            {savedCode && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.3 }}
              >
                <NeonCard className="p-4 bg-neon-green/5 border-neon-green/30">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-neon-green/10">
                        <Zap className="w-5 h-5 text-neon-green" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-neon-green">
                          Quick Access
                        </p>
                        <p className="text-xs text-foreground/50">
                          Last used: {savedCode}
                        </p>
                      </div>
                    </div>
                    <NeonButton
                      variant="green"
                      size="sm"
                      onClick={handleQuickAccess}
                      disabled={loading}
                    >
                      Use Saved
                    </NeonButton>
                  </div>
                </NeonCard>
              </motion.div>
            )}
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Access Code Input */}
              <div>
                <label className="block text-sm font-medium text-foreground/70 mb-3 text-center">
                  Access Code
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={accessCode}
                  onChange={handleInputChange}
                  className="w-full px-4 py-4 bg-background border-2 border-neon-cyan/30 rounded-xl text-center text-3xl font-mono font-bold text-neon-cyan tracking-[0.5em] focus:outline-none focus:ring-2 focus:ring-neon-cyan/50 focus:border-neon-cyan transition-all placeholder:text-foreground/20"
                  placeholder="000000"
                  maxLength={6}
                  required
                  autoFocus
                />
                <p className="text-xs text-foreground/30 text-center mt-2">
                  6 digits, numbers only
                </p>
              </div>

              {/* Error Message */}
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-center gap-2 p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-500 text-sm"
                >
                  <AlertCircle className="w-5 h-5 flex-shrink-0" />
                  <span>{error}</span>
                </motion.div>
              )}

              {/* Submit Button */}
              <NeonButton
                type="submit"
                variant="cyan"
                size="lg"
                className="w-full"
                disabled={loading || accessCode.length !== 6}
              >
                {loading ? (
                  <>
                    <div className="w-5 h-5 border-2 border-background/30 border-t-background rounded-full animate-spin" />
                    <span>Verifying...</span>
                  </>
                ) : (
                  <>
                    <span>Access Team</span>
                    <ArrowRight className="w-5 h-5" />
                  </>
                )}
              </NeonButton>
            </form>
          </NeonCard>

          {/* Help Text */}
          <p className="text-center text-xs text-foreground/30">
            Don't have a code? Register at any station to get one.
          </p>
        </motion.div>

        {/* Help Text */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="mt-6 p-4 bg-background-secondary/30 border border-border/50 rounded-xl text-sm text-foreground/50 text-center"
        >
          <p>
            Don't have an access code?{" "}
            <button
              onClick={() => router.push("/station")}
              className="text-neon-cyan hover:text-neon-cyan/80 underline transition-colors"
            >
              Register a new team
            </button>
          </p>
          <p className="mt-2 text-xs text-foreground/30">
            Access code is provided when you register your team
          </p>
        </motion.div>

        {/* Quick Code Display (for demo/testing) */}
        {process.env.NODE_ENV === "development" && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6 }}
            className="mt-4 p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-xl text-xs text-yellow-500/70 text-center"
          >
            <strong>Dev Mode:</strong> Check console or database for team access
            codes
          </motion.div>
        )}
      </div>
    </div>
  );
}
