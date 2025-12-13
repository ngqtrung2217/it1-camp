"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  icon?: React.ReactNode;
}

export function Input({ label, error, icon, className, ...props }: InputProps) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label className="text-sm font-medium text-foreground/80 font-[family-name:var(--font-jetbrains)]">
          {label}
        </label>
      )}
      <div className="relative">
        {icon && (
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground/50">
            {icon}
          </div>
        )}
        <input
          className={cn(
            "w-full px-4 py-2.5 rounded-md border bg-background-card/50 text-foreground",
            "font-[family-name:var(--font-jetbrains)] text-sm",
            "placeholder:text-foreground/30",
            "border-border focus:border-neon-cyan focus:ring-1 focus:ring-neon-cyan/50",
            "transition-all duration-200",
            "disabled:opacity-50 disabled:cursor-not-allowed",
            icon && "pl-10",
            error &&
              "border-neon-red focus:border-neon-red focus:ring-neon-red/50",
            className
          )}
          {...props}
        />
      </div>
      {error && (
        <span className="text-xs text-neon-red font-[family-name:var(--font-jetbrains)]">
          {error}
        </span>
      )}
    </div>
  );
}

interface TextAreaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}

export function TextArea({ label, error, className, ...props }: TextAreaProps) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label className="text-sm font-medium text-foreground/80 font-[family-name:var(--font-jetbrains)]">
          {label}
        </label>
      )}
      <textarea
        className={cn(
          "w-full px-4 py-2.5 rounded-md border bg-background-card/50 text-foreground",
          "font-[family-name:var(--font-jetbrains)] text-sm",
          "placeholder:text-foreground/30",
          "border-border focus:border-neon-cyan focus:ring-1 focus:ring-neon-cyan/50",
          "transition-all duration-200 resize-none",
          "disabled:opacity-50 disabled:cursor-not-allowed",
          error &&
            "border-neon-red focus:border-neon-red focus:ring-neon-red/50",
          className
        )}
        {...props}
      />
      {error && (
        <span className="text-xs text-neon-red font-[family-name:var(--font-jetbrains)]">
          {error}
        </span>
      )}
    </div>
  );
}

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  options: { value: string; label: string }[];
}

export function Select({
  label,
  error,
  options,
  className,
  ...props
}: SelectProps) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label className="text-sm font-medium text-foreground/80 font-[family-name:var(--font-jetbrains)]">
          {label}
        </label>
      )}
      <select
        className={cn(
          "w-full px-4 py-2.5 rounded-md border bg-background-card/50 text-foreground",
          "font-[family-name:var(--font-jetbrains)] text-sm",
          "border-border focus:border-neon-cyan focus:ring-1 focus:ring-neon-cyan/50",
          "transition-all duration-200",
          "disabled:opacity-50 disabled:cursor-not-allowed",
          error &&
            "border-neon-red focus:border-neon-red focus:ring-neon-red/50",
          className
        )}
        {...props}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {error && (
        <span className="text-xs text-neon-red font-[family-name:var(--font-jetbrains)]">
          {error}
        </span>
      )}
    </div>
  );
}
