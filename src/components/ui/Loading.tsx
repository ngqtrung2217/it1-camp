'use client';

import React from 'react';
import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';
import { Loader2, Lock } from 'lucide-react';

interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const sizeStyles = {
  sm: 'w-4 h-4',
  md: 'w-8 h-8',
  lg: 'w-12 h-12',
};

export function LoadingSpinner({ size = 'md', className }: LoadingSpinnerProps) {
  return (
    <div className={cn('flex items-center justify-center', className)}>
      <div
        className={cn(
          'border-2 border-neon-cyan/30 border-t-neon-cyan rounded-full spinner',
          sizeStyles[size]
        )}
      />
    </div>
  );
}

interface LoadingOverlayProps {
  message?: string;
  className?: string;
}

export function LoadingOverlay({ message = 'Loading...', className }: LoadingOverlayProps) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className={cn(
        'fixed inset-0 z-50 flex flex-col items-center justify-center bg-background/90 backdrop-blur-sm',
        className
      )}
    >
      <LoadingSpinner size="lg" />
      <motion.p
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="mt-4 text-neon-cyan font-[family-name:var(--font-jetbrains)] text-sm tracking-wider"
      >
        {message}
      </motion.p>
    </motion.div>
  );
}

interface SystemPausedOverlayProps {
  message?: string;
}

export function SystemPausedOverlay({
  message = 'System Paused - Please Wait',
}: SystemPausedOverlayProps) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-background"
    >
      <motion.div
        animate={{
          scale: [1, 1.05, 1],
          opacity: [1, 0.8, 1],
        }}
        transition={{ duration: 2, repeat: Infinity }}
        className="flex flex-col items-center"
      >
        <div className="text-6xl md:text-8xl font-[family-name:var(--font-orbitron)] text-neon-red text-glow-red mb-8">
          SYSTEM PAUSED
        </div>
        <p className="text-xl text-foreground/70 font-[family-name:var(--font-jetbrains)]">
          {message}
        </p>
      </motion.div>

      <motion.div
        className="absolute inset-0 pointer-events-none"
        animate={{ opacity: [0.1, 0.2, 0.1] }}
        transition={{ duration: 3, repeat: Infinity }}
      >
        <div className="absolute inset-0 bg-neon-red/5" />
      </motion.div>
    </motion.div>
  );
}

interface AccessDeniedOverlayProps {
  message?: string;
  subMessage?: string;
}

export function AccessDeniedOverlay({
  message = 'Access Denied',
  subMessage = 'Waiting for admin approval...',
}: AccessDeniedOverlayProps) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-background grid-background"
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="flex flex-col items-center gap-6 p-12 border border-neon-red/30 rounded-lg bg-background-card/50 backdrop-blur"
      >
        <motion.div
          animate={{ rotate: [0, 5, -5, 0] }}
          transition={{ duration: 0.5, repeat: Infinity, repeatDelay: 2 }}
          className="text-8xl"
        >
          <Lock className="w-6 h-6 text-neon-red" />
        </motion.div>
        
        <h1 className="text-4xl font-[family-name:var(--font-orbitron)] text-neon-red text-glow-red">
          {message}
        </h1>
        
        <p className="text-foreground/60 font-[family-name:var(--font-jetbrains)]">
          {subMessage}
        </p>

        <div className="flex items-center gap-2 text-neon-cyan">
          <LoadingSpinner size="sm" />
          <span className="text-sm">Connecting...</span>
        </div>
      </motion.div>
    </motion.div>
  );
}
