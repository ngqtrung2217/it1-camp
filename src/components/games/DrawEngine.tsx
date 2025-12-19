"use client";

import React, { useRef, useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import {
  Pencil,
  Eraser,
  Trash2,
  Undo,
  Redo,
  Download,
  Send,
  Circle,
  Square,
  Minus,
  Palette,
  Play,
  Pause,
} from "lucide-react";
import { NeonButton, NeonCard, BigTimer } from "@/components/ui";
import { cn } from "@/lib/utils";

// ================
// Types
// ================
interface DrawEngineProps {
  taskId: string;
  prompt: string;
  referenceImageUrl?: string;
  timeLimit: number; // in seconds
  onSubmit: (imageData: string) => void;
  onTimeUp?: () => void;
  onStreamFrame?: (dataUrl: string) => void;
  streamInterval?: number; // ms between stream frames
}

type Tool = "pencil" | "eraser" | "line" | "rectangle" | "circle";

interface HistoryState {
  dataUrl: string;
}

// ================
// Color Palette
// ================
const COLORS = [
  "#FFFFFF", // White
  "#FF073A", // Neon Red
  "#39FF14", // Neon Green
  "#00E5FF", // Neon Cyan
  "#BF00FF", // Neon Purple
  "#FFD700", // Gold
  "#FF6B00", // Orange
  "#FF1493", // Pink
  "#000000", // Black
];

const BRUSH_SIZES = [2, 4, 8, 16, 24];

// ================
// Main Draw Engine Component
// ================
export function DrawEngine({
  taskId,
  prompt,
  referenceImageUrl,
  timeLimit,
  onSubmit,
  onTimeUp,
  onStreamFrame,
  streamInterval = 1000,
}: DrawEngineProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [ctx, setCtx] = useState<CanvasRenderingContext2D | null>(null);

  // Drawing state
  const [isPaused, setIsPaused] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isTimerActive, setIsTimerActive] = useState(true);
  const [tool, setTool] = useState<Tool>("pencil");
  const [color, setColor] = useState("#FFFFFF");
  const [brushSize, setBrushSize] = useState(4);
  const [timeRemaining, setTimeRemaining] = useState(timeLimit);

  // History for undo/redo
  const [history, setHistory] = useState<HistoryState[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);

  // Shape drawing state
  const [shapeStart, setShapeStart] = useState<{ x: number; y: number } | null>(
    null
  );
  const [previewCanvas, setPreviewCanvas] = useState<HTMLCanvasElement | null>(
    null
  );

  // Initialize canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const context = canvas.getContext("2d");
    if (!context) return;

    // Set canvas size to full available space
    const container = containerRef.current;
    if (container) {
      canvas.width = container.clientWidth;
      canvas.height = container.clientHeight;
    }

    // Set initial styles
    context.fillStyle = "#000000";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.lineCap = "round";
    context.lineJoin = "round";

    setCtx(context);

    // Save initial state
    saveToHistory(context);

    // Create preview canvas for shapes
    const preview = document.createElement("canvas");
    preview.width = canvas.width;
    preview.height = canvas.height;
    setPreviewCanvas(preview);
  }, []);

  // Handle time up
  useEffect(() => {
    if (timeRemaining <= 0 && onTimeUp) {
      setIsSubmitted(true); // Lock the canvas when time is up
      setIsTimerActive(false);
      onTimeUp();
    }
  }, [timeRemaining, onTimeUp]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      // Ignore if typing in input field
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      )
        return;

      const key = e.key.toLowerCase();

      // Tool shortcuts
      if (key === "p") setTool("pencil");
      else if (key === "e") setTool("eraser");
      else if (key === "l") setTool("line");
      else if (key === "r") setTool("rectangle");
      else if (key === "c") setTool("circle");
      // Brush size shortcuts (1-5)
      else if (key >= "1" && key <= "5") {
        const sizeIndex = parseInt(key) - 1;
        setBrushSize(BRUSH_SIZES[sizeIndex]);
      }

      // Undo/Redo
      else if (e.ctrlKey && key === "z") {
        e.preventDefault();
        handleUndo();
      } else if (e.ctrlKey && key === "y") {
        e.preventDefault();
        handleRedo();
      }

      // Clear canvas
      else if (e.ctrlKey && e.shiftKey && key === "x") {
        e.preventDefault();
        handleClear();
      }
    };

    window.addEventListener("keydown", handleKeyPress);
    return () => window.removeEventListener("keydown", handleKeyPress);
  }, [historyIndex, history]);

  // Stream frames to server
  useEffect(() => {
    if (!onStreamFrame || !canvasRef.current) return;

    const interval = setInterval(() => {
      const dataUrl = canvasRef.current!.toDataURL("image/jpeg", 0.5);
      onStreamFrame(dataUrl);
    }, streamInterval);

    return () => clearInterval(interval);
  }, [onStreamFrame, streamInterval]);

  // Save current canvas state to history
  const saveToHistory = useCallback(
    (context: CanvasRenderingContext2D) => {
      const canvas = context.canvas;
      const dataUrl = canvas.toDataURL();

      setHistory((prev) => {
        const newHistory = prev.slice(0, historyIndex + 1);
        newHistory.push({ dataUrl });
        return newHistory.slice(-50); // Keep last 50 states
      });
      setHistoryIndex((prev) => Math.min(prev + 1, 49));
    },
    [historyIndex]
  );

  // Restore canvas from history
  const restoreFromHistory = useCallback(
    (index: number) => {
      if (index < 0 || index >= history.length || !ctx) return;

      const img = new Image();
      img.onload = () => {
        ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
        ctx.drawImage(img, 0, 0);
      };
      img.src = history[index].dataUrl;
      setHistoryIndex(index);
    },
    [history, ctx]
  );

  // Get coordinates relative to canvas
  const getCoordinates = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    if ("touches" in e) {
      const touch = e.touches[0] || e.changedTouches[0];
      return {
        x: (touch.clientX - rect.left) * scaleX,
        y: (touch.clientY - rect.top) * scaleY,
      };
    }

    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  // Drawing handlers
  const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    if (!ctx || isPaused) return;

    const coords = getCoordinates(e);
    setIsDrawing(true);

    if (tool === "pencil" || tool === "eraser") {
      ctx.beginPath();
      ctx.moveTo(coords.x, coords.y);
      ctx.strokeStyle = tool === "eraser" ? "#000000" : color;
      ctx.lineWidth = brushSize;
    } else {
      setShapeStart(coords);
    }
  };

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing || !ctx) return;

    const coords = getCoordinates(e);

    if (tool === "pencil" || tool === "eraser") {
      ctx.lineTo(coords.x, coords.y);
      ctx.stroke();
    } else if (shapeStart && previewCanvas) {
      // Draw shape preview
      const previewCtx = previewCanvas.getContext("2d");
      if (previewCtx) {
        previewCtx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
        previewCtx.strokeStyle = color;
        previewCtx.lineWidth = brushSize;

        drawShape(previewCtx, shapeStart, coords, tool);
      }
    }
  };

  const stopDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing || !ctx) return;

    if (shapeStart) {
      const coords = getCoordinates(e);
      ctx.strokeStyle = color;
      ctx.lineWidth = brushSize;
      drawShape(ctx, shapeStart, coords, tool);
      setShapeStart(null);

      if (previewCanvas) {
        const previewCtx = previewCanvas.getContext("2d");
        previewCtx?.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
      }
    }

    setIsDrawing(false);
    ctx.closePath();
    saveToHistory(ctx);
  };

  // Draw shape helper
  const drawShape = (
    context: CanvasRenderingContext2D,
    start: { x: number; y: number },
    end: { x: number; y: number },
    shapeType: Tool
  ) => {
    context.beginPath();

    switch (shapeType) {
      case "line":
        context.moveTo(start.x, start.y);
        context.lineTo(end.x, end.y);
        break;
      case "rectangle":
        context.rect(start.x, start.y, end.x - start.x, end.y - start.y);
        break;
      case "circle":
        const radius = Math.sqrt(
          Math.pow(end.x - start.x, 2) + Math.pow(end.y - start.y, 2)
        );
        context.arc(start.x, start.y, radius, 0, Math.PI * 2);
        break;
    }

    context.stroke();
    context.closePath();
  };

  // Tool handlers
  const handleUndo = () => {
    if (historyIndex > 0) {
      restoreFromHistory(historyIndex - 1);
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      restoreFromHistory(historyIndex + 1);
    }
  };

  const handleClear = () => {
    if (!ctx) return;
    if (confirm("Clear the canvas?")) {
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      saveToHistory(ctx);
    }
  };

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const link = document.createElement("a");
    link.download = `drawing-${taskId}.png`;
    link.href = canvas.toDataURL();
    link.click();
  };

  const handleSubmit = () => {
    console.log("DrawEngine: Submit button clicked");
    const canvas = canvasRef.current;
    if (!canvas) {
      console.error("DrawEngine: Canvas not found!");
      return;
    }

    console.log("DrawEngine: Locking canvas...");
    setIsSubmitted(true); // Lock the canvas
    setIsTimerActive(false); // Stop timer on submit

    console.log("DrawEngine: Converting canvas to data URL...");
    const imageData = canvas.toDataURL("image/png");
    console.log("DrawEngine: Image data size:", imageData.length);

    console.log("DrawEngine: Calling onSubmit...");
    onSubmit(imageData);
  };

  return (
    <div className="h-full flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex-1 min-w-0">
          <h2 className="text-xl font-bold text-neon-purple font-[family-name:var(--font-orbitron)] truncate">
            Drawing Challenge
          </h2>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-foreground/50 text-sm">Draw:</span>
            <span className="text-neon-purple font-medium truncate">"{prompt}"</span>
          </div>
        </div>

        <div className="flex items-center gap-3 flex-shrink-0">
          <BigTimer
            initialTime={timeLimit}
            onTimeChange={setTimeRemaining}
            isRunning={isTimerActive && !isPaused}
            autoStart
            className="scale-75"
          />
          <NeonButton
            variant="outline"
            size="sm"
            onClick={() => setIsPaused(!isPaused)}
            disabled={!isTimerActive}
          >
            {isPaused ? (
              <Play className="w-4 h-4" />
            ) : (
              <Pause className="w-4 h-4" />
            )}
          </NeonButton>
        </div>
      </div>

      {/* Main content: 2 columns layout */}
      <div className="flex-1 grid grid-cols-12 gap-6 min-h-0">
        {/* Left: Canvas & Tools (75%) */}
        <div className="col-span-9 flex flex-col min-h-0">
          <div ref={containerRef} className="flex-1 flex flex-col min-h-0">
            {/* Toolbar */}
            <NeonCard variant="purple" className="mb-3 p-3">
              <div className="flex items-center justify-between flex-wrap gap-3">
                {/* Tools */}
                <div className="flex items-center gap-1">
                  {[
                    { id: "pencil", icon: Pencil, label: "Pencil" },
                    { id: "eraser", icon: Eraser, label: "Eraser" },
                    { id: "line", icon: Minus, label: "Line" },
                    { id: "rectangle", icon: Square, label: "Rectangle" },
                    { id: "circle", icon: Circle, label: "Circle" },
                  ].map(({ id, icon: Icon, label }) => (
                    <button
                      key={id}
                      onClick={() => setTool(id as Tool)}
                      className={cn(
                        "p-2.5 rounded transition-colors",
                        tool === id
                          ? "bg-neon-purple/30 text-neon-purple"
                          : "hover:bg-white/10 text-foreground/60"
                      )}
                      title={label}
                    >
                      <Icon className="w-6 h-6" />
                    </button>
                  ))}
                </div>

                {/* Color picker */}
                <div className="flex items-center gap-1">
                  <Palette className="w-4 h-4 text-foreground/50 mr-1" />
                  {COLORS.map((c) => (
                    <button
                      key={c}
                      onClick={() => setColor(c)}
                      className={cn(
                        "w-7 h-7 rounded-full border-2 transition-transform",
                        color === c
                          ? "border-white scale-110"
                          : "border-transparent hover:scale-105"
                      )}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>

                {/* Brush size */}
                <div className="flex items-center gap-1">
                  {BRUSH_SIZES.map((size) => (
                    <button
                      key={size}
                      onClick={() => setBrushSize(size)}
                      className={cn(
                        "w-9 h-9 rounded flex items-center justify-center transition-colors",
                        brushSize === size
                          ? "bg-neon-purple/30"
                          : "hover:bg-white/10"
                      )}
                    >
                      <div
                        className="rounded-full bg-white"
                        style={{ width: size, height: size }}
                      />
                    </button>
                  ))}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1">
                  <button
                    onClick={handleUndo}
                    disabled={historyIndex <= 0}
                    className="p-2 rounded hover:bg-white/10 disabled:opacity-30"
                    title="Undo"
                  >
                    <Undo className="w-6 h-6" />
                  </button>
                  <button
                    onClick={handleRedo}
                    disabled={historyIndex >= history.length - 1}
                    className="p-2 rounded hover:bg-white/10 disabled:opacity-30"
                    title="Redo"
                  >
                    <Redo className="w-6 h-6" />
                  </button>
                  <button
                    onClick={handleClear}
                    className="p-2 rounded hover:bg-white/10 text-neon-red"
                    title="Clear"
                  >
                    <Trash2 className="w-6 h-6" />
                  </button>
                  <button
                    onClick={handleDownload}
                    className="p-2 rounded hover:bg-white/10"
                    title="Download"
                  >
                    <Download className="w-6 h-6" />
                  </button>
                </div>
              </div>
            </NeonCard>

            {/* Canvas */}
            <div className="flex-1 relative rounded-lg overflow-hidden border-2 border-neon-purple/30">
              <canvas
                ref={canvasRef}
                className={`w-full h-full touch-none ${
                  isSubmitted
                    ? "cursor-not-allowed opacity-60"
                    : "cursor-crosshair"
                }`}
                onMouseDown={isSubmitted ? undefined : startDrawing}
                onMouseMove={isSubmitted ? undefined : draw}
                onMouseUp={isSubmitted ? undefined : stopDrawing}
                onMouseLeave={isSubmitted ? undefined : stopDrawing}
                onTouchStart={isSubmitted ? undefined : startDrawing}
                onTouchMove={isSubmitted ? undefined : draw}
                onTouchEnd={isSubmitted ? undefined : stopDrawing}
              />
            </div>

            {/* Submit button */}
            <div className="mt-4">
              <NeonButton
                variant="primary"
                onClick={handleSubmit}
                className="w-full"
                size="lg"
                disabled={isSubmitted}
              >
                <Send className="w-5 h-5 mr-2" />
                {isSubmitted ? "Submitted..." : "Submit Drawing"}
              </NeonButton>
            </div>
          </div>
        </div>

        {/* Right: Reference Image & Shortcuts (25%) */}
        <div className="col-span-3 flex flex-col gap-4">
          {/* Reference Image */}
          {referenceImageUrl && (
            <NeonCard variant="purple" className="p-3">
              <h3 className="text-sm font-bold text-neon-purple mb-2 flex items-center gap-2">
                <Palette className="w-4 h-4" /> Reference
              </h3>
              <img
                src={referenceImageUrl}
                alt="Reference"
                className="w-full h-auto rounded border border-neon-purple/30"
              />
            </NeonCard>
          )}

          {/* Shortcuts Guide */}
          <NeonCard variant="purple" className="p-3 flex-1">
            <h3 className="text-sm font-bold text-neon-purple mb-3 flex items-center gap-2">
              <Pencil className="w-4 h-4" /> Shortcuts
            </h3>
            <div className="space-y-3 text-xs">
              {/* Tools */}
              <div>
                <p className="text-foreground/50 mb-1.5">Tools</p>
                <div className="grid grid-cols-2 gap-1.5">
                  <div className="flex items-center gap-2">
                    <kbd className="px-1.5 py-0.5 rounded bg-black/50 border border-neon-purple/30 text-neon-purple font-mono">
                      P
                    </kbd>
                    <span className="text-foreground/70">Pencil</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <kbd className="px-1.5 py-0.5 rounded bg-black/50 border border-neon-purple/30 text-neon-purple font-mono">
                      E
                    </kbd>
                    <span className="text-foreground/70">Eraser</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <kbd className="px-1.5 py-0.5 rounded bg-black/50 border border-neon-purple/30 text-neon-purple font-mono">
                      L
                    </kbd>
                    <span className="text-foreground/70">Line</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <kbd className="px-1.5 py-0.5 rounded bg-black/50 border border-neon-purple/30 text-neon-purple font-mono">
                      R
                    </kbd>
                    <span className="text-foreground/70">Rectangle</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <kbd className="px-1.5 py-0.5 rounded bg-black/50 border border-neon-purple/30 text-neon-purple font-mono">
                      C
                    </kbd>
                    <span className="text-foreground/70">Circle</span>
                  </div>
                </div>
              </div>

              <div className="border-t border-border/30 pt-3">
                <p className="text-foreground/50 mb-1.5">Brush Size</p>
                <div className="flex items-center gap-2">
                  <kbd className="px-1.5 py-0.5 rounded bg-black/50 border border-neon-purple/30 text-neon-purple font-mono">
                    1-5
                  </kbd>
                  <span className="text-foreground/70">Change size</span>
                </div>
              </div>

              <div className="border-t border-border/30 pt-3">
                <p className="text-foreground/50 mb-1.5">Actions</p>
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <kbd className="px-1.5 py-0.5 rounded bg-black/50 border border-neon-purple/30 text-neon-purple font-mono text-[10px]">
                      Ctrl+Z
                    </kbd>
                    <span className="text-foreground/70">Undo</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <kbd className="px-1.5 py-0.5 rounded bg-black/50 border border-neon-purple/30 text-neon-purple font-mono text-[10px]">
                      Ctrl+Y
                    </kbd>
                    <span className="text-foreground/70">Redo</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <kbd className="px-1.5 py-0.5 rounded bg-black/50 border border-neon-purple/30 text-neon-red font-mono text-[10px]">
                      Ctrl+Shift+X
                    </kbd>
                    <span className="text-foreground/70">Clear All</span>
                  </div>
                </div>
              </div>
            </div>
          </NeonCard>
        </div>
      </div>
    </div>
  );
}

export default DrawEngine;
