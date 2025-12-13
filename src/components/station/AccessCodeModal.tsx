import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Lock, Copy, Check, X } from "lucide-react";
import { NeonButton } from "@/components/ui";

interface AccessCodeModalProps {
  isOpen: boolean;
  accessCode: string;
  teamName: string;
  onClose: () => void;
}

export function AccessCodeModal({
  isOpen,
  accessCode,
  teamName,
  onClose,
}: AccessCodeModalProps) {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(accessCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
          >
            <div className="bg-background-secondary border-2 border-neon-cyan rounded-2xl p-8 max-w-md w-full shadow-[0_0_50px_rgba(0,229,255,0.3)] relative">
              {/* Close Button */}
              <button
                onClick={onClose}
                className="absolute top-4 right-4 text-foreground/30 hover:text-foreground/70 transition-colors"
              >
                <X className="w-6 h-6" />
              </button>

              {/* Icon */}
              <div className="flex justify-center mb-6">
                <div className="p-4 rounded-2xl bg-neon-cyan/10 border-2 border-neon-cyan/30">
                  <Lock className="w-12 h-12 text-neon-cyan" />
                </div>
              </div>

              {/* Title */}
              <h2 className="text-2xl font-bold text-center text-neon-cyan mb-2 font-[family-name:var(--font-orbitron)]">
                Team Created!
              </h2>
              <p className="text-center text-foreground/70 mb-6">
                Team{" "}
                <span className="text-neon-green font-semibold">
                  {teamName}
                </span>{" "}
                registered successfully
              </p>

              {/* Access Code */}
              <div className="mb-6">
                <p className="text-sm text-foreground/50 text-center mb-3">
                  Your 6-digit access code:
                </p>
                <div className="relative">
                  <div className="bg-background border-2 border-neon-cyan/30 rounded-xl p-4 text-center">
                    <div className="text-4xl font-bold text-neon-cyan font-mono tracking-[0.5em] select-all">
                      {accessCode}
                    </div>
                  </div>
                  <button
                    onClick={handleCopy}
                    className="absolute top-1/2 -translate-y-1/2 right-3 p-2 rounded-lg bg-neon-cyan/10 hover:bg-neon-cyan/20 border border-neon-cyan/30 text-neon-cyan transition-all"
                    title="Copy code"
                  >
                    {copied ? (
                      <Check className="w-5 h-5" />
                    ) : (
                      <Copy className="w-5 h-5" />
                    )}
                  </button>
                </div>
              </div>

              {/* Warning */}
              <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4 mb-6">
                <p className="text-sm text-yellow-500/90 text-center leading-relaxed">
                  <strong>⚠️ Important:</strong> Save this code! You'll need it
                  to access your team from other stations. Only you and the
                  admin know this code.
                </p>
              </div>

              {/* Action Button */}
              <NeonButton
                variant="cyan"
                size="lg"
                className="w-full"
                onClick={onClose}
              >
                Continue
              </NeonButton>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
