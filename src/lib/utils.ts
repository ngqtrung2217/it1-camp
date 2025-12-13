import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, "0")}:${secs
    .toString()
    .padStart(2, "0")}`;
}

export function formatDate(date: Date | string): string {
  return new Date(date).toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function generateDeviceFingerprint(): string {
  if (typeof window === "undefined") return "";

  const stored = localStorage.getItem("device_fingerprint");
  if (stored) return stored;

  const { v4: uuidv4 } = require("uuid");
  const fingerprint = uuidv4();
  localStorage.setItem("device_fingerprint", fingerprint);
  return fingerprint;
}

export function getScoreColor(score: number): string {
  if (score >= 80) return "text-neon-green";
  if (score >= 50) return "text-neon-yellow";
  return "text-neon-red";
}

export function playSound(soundName: "start" | "success" | "error" | "tick") {
  if (typeof window === "undefined") return;

  const sounds: Record<string, string> = {
    start: "/sounds/start.mp3",
    success: "/sounds/success.mp3",
    error: "/sounds/error.mp3",
    tick: "/sounds/tick.mp3",
  };

  const audio = new Audio(sounds[soundName]);
  audio.volume = 0.5;
  audio.play().catch(() => {
    // Ignore autoplay errors
  });
}
