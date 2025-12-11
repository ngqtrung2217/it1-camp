'use client';

import React, { useRef, useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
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
} from 'lucide-react';
import { NeonButton, NeonCard, BigTimer } from '@/components/ui';
import { cn } from '@/lib/utils';

// ================
// Types
// ================
interface DrawEngineProps {
  taskId: string;
  prompt: string;
  timeLimit: number; // in seconds
  onSubmit: (imageData: string) => void;
  onTimeUp?: () => void;
  onStreamFrame?: (dataUrl: string) => void;
  streamInterval?: number; // ms between stream frames
}

type Tool = 'pencil' | 'eraser' | 'line' | 'rectangle' | 'circle';

interface HistoryState {
  dataUrl: string;
}

// ================
// Color Palette
// ================
const COLORS = [
  '#FFFFFF', // White
  '#FF073A', // Neon Red
  '#39FF14', // Neon Green
  '#00E5FF', // Neon Cyan
  '#BF00FF', // Neon Purple
  '#FFD700', // Gold
  '#FF6B00', // Orange
  '#FF1493', // Pink
  '#000000', // Black
];

const BRUSH_SIZES = [2, 4, 8, 16, 24];

// ================
// Main Draw Engine Component
// ================
export function DrawEngine({
  taskId,
  prompt,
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
  const [isDrawing, setIsDrawing] = useState(false);
  const [tool, setTool] = useState<Tool>('pencil');
  const [color, setColor] = useState('#FFFFFF');
  const [brushSize, setBrushSize] = useState(4);
  const [timeRemaining, setTimeRemaining] = useState(timeLimit);
  
  // History for undo/redo
  const [history, setHistory] = useState<HistoryState[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  
  // Shape drawing state
  const [shapeStart, setShapeStart] = useState<{ x: number; y: number } | null>(null);
  const [previewCanvas, setPreviewCanvas] = useState<HTMLCanvasElement | null>(null);

  // Initialize canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const context = canvas.getContext('2d');
    if (!context) return;

    // Set canvas size
    const container = containerRef.current;
    if (container) {
      canvas.width = container.clientWidth;
      canvas.height = container.clientHeight - 100; // Leave room for toolbar
    }

    // Set initial styles
    context.fillStyle = '#000000';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.lineCap = 'round';
    context.lineJoin = 'round';

    setCtx(context);
    
    // Save initial state
    saveToHistory(context);

    // Create preview canvas for shapes
    const preview = document.createElement('canvas');
    preview.width = canvas.width;
    preview.height = canvas.height;
    setPreviewCanvas(preview);
  }, []);

  // Handle time up
  useEffect(() => {
    if (timeRemaining <= 0 && onTimeUp) {
      onTimeUp();
    }
  }, [timeRemaining, onTimeUp]);

  // Stream frames to server
  useEffect(() => {
    if (!onStreamFrame || !canvasRef.current) return;

    const interval = setInterval(() => {
      const dataUrl = canvasRef.current!.toDataURL('image/jpeg', 0.5);
      onStreamFrame(dataUrl);
    }, streamInterval);

    return () => clearInterval(interval);
  }, [onStreamFrame, streamInterval]);

  // Save current canvas state to history
  const saveToHistory = useCallback((context: CanvasRenderingContext2D) => {
    const canvas = context.canvas;
    const dataUrl = canvas.toDataURL();
    
    setHistory(prev => {
      const newHistory = prev.slice(0, historyIndex + 1);
      newHistory.push({ dataUrl });
      return newHistory.slice(-50); // Keep last 50 states
    });
    setHistoryIndex(prev => Math.min(prev + 1, 49));
  }, [historyIndex]);

  // Restore canvas from history
  const restoreFromHistory = useCallback((index: number) => {
    if (index < 0 || index >= history.length || !ctx) return;
    
    const img = new Image();
    img.onload = () => {
      ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      ctx.drawImage(img, 0, 0);
    };
    img.src = history[index].dataUrl;
    setHistoryIndex(index);
  }, [history, ctx]);

  // Get coordinates relative to canvas
  const getCoordinates = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    if ('touches' in e) {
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
    if (!ctx) return;
    
    const coords = getCoordinates(e);
    setIsDrawing(true);

    if (tool === 'pencil' || tool === 'eraser') {
      ctx.beginPath();
      ctx.moveTo(coords.x, coords.y);
      ctx.strokeStyle = tool === 'eraser' ? '#000000' : color;
      ctx.lineWidth = brushSize;
    } else {
      setShapeStart(coords);
    }
  };

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing || !ctx) return;
    
    const coords = getCoordinates(e);

    if (tool === 'pencil' || tool === 'eraser') {
      ctx.lineTo(coords.x, coords.y);
      ctx.stroke();
    } else if (shapeStart && previewCanvas) {
      // Draw shape preview
      const previewCtx = previewCanvas.getContext('2d');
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
        const previewCtx = previewCanvas.getContext('2d');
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
      case 'line':
        context.moveTo(start.x, start.y);
        context.lineTo(end.x, end.y);
        break;
      case 'rectangle':
        context.rect(start.x, start.y, end.x - start.x, end.y - start.y);
        break;
      case 'circle':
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
    if (confirm('Clear the canvas?')) {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      saveToHistory(ctx);
    }
  };

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const link = document.createElement('a');
    link.download = `drawing-${taskId}.png`;
    link.href = canvas.toDataURL();
    link.click();
  };

  const handleSubmit = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const imageData = canvas.toDataURL('image/png');
    onSubmit(imageData);
  };

  return (
    <div className="h-full flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-neon-purple font-[family-name:var(--font-orbitron)]">
            Drawing Challenge
          </h2>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-foreground/50 text-sm">Draw:</span>
            <span className="text-neon-purple font-medium">"{prompt}"</span>
          </div>
        </div>
        
        <BigTimer
          initialTime={timeLimit}
          onTimeChange={setTimeRemaining}
          autoStart
          className="scale-75"
        />
      </div>

      {/* Main canvas area */}
      <div ref={containerRef} className="flex-1 flex flex-col min-h-0">
        {/* Toolbar */}
        <NeonCard variant="purple" className="mb-3 p-3">
          <div className="flex items-center justify-between flex-wrap gap-3">
            {/* Tools */}
            <div className="flex items-center gap-1">
              {[
                { id: 'pencil', icon: Pencil, label: 'Pencil' },
                { id: 'eraser', icon: Eraser, label: 'Eraser' },
                { id: 'line', icon: Minus, label: 'Line' },
                { id: 'rectangle', icon: Square, label: 'Rectangle' },
                { id: 'circle', icon: Circle, label: 'Circle' },
              ].map(({ id, icon: Icon, label }) => (
                <button
                  key={id}
                  onClick={() => setTool(id as Tool)}
                  className={cn(
                    'p-2 rounded transition-colors',
                    tool === id
                      ? 'bg-neon-purple/30 text-neon-purple'
                      : 'hover:bg-white/10 text-foreground/60'
                  )}
                  title={label}
                >
                  <Icon className="w-5 h-5" />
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
                    'w-6 h-6 rounded-full border-2 transition-transform',
                    color === c
                      ? 'border-white scale-110'
                      : 'border-transparent hover:scale-105'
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
                    'w-8 h-8 rounded flex items-center justify-center transition-colors',
                    brushSize === size
                      ? 'bg-neon-purple/30'
                      : 'hover:bg-white/10'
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
                <Undo className="w-5 h-5" />
              </button>
              <button
                onClick={handleRedo}
                disabled={historyIndex >= history.length - 1}
                className="p-2 rounded hover:bg-white/10 disabled:opacity-30"
                title="Redo"
              >
                <Redo className="w-5 h-5" />
              </button>
              <button
                onClick={handleClear}
                className="p-2 rounded hover:bg-white/10 text-neon-red"
                title="Clear"
              >
                <Trash2 className="w-5 h-5" />
              </button>
              <button
                onClick={handleDownload}
                className="p-2 rounded hover:bg-white/10"
                title="Download"
              >
                <Download className="w-5 h-5" />
              </button>
            </div>
          </div>
        </NeonCard>

        {/* Canvas */}
        <div className="flex-1 relative rounded-lg overflow-hidden border-2 border-neon-purple/30">
          <canvas
            ref={canvasRef}
            className="w-full h-full cursor-crosshair touch-none"
            onMouseDown={startDrawing}
            onMouseMove={draw}
            onMouseUp={stopDrawing}
            onMouseLeave={stopDrawing}
            onTouchStart={startDrawing}
            onTouchMove={draw}
            onTouchEnd={stopDrawing}
          />
          
          {/* Brush cursor preview */}
          <div
            className="pointer-events-none fixed rounded-full border border-white/50"
            style={{
              width: brushSize * 2,
              height: brushSize * 2,
              transform: 'translate(-50%, -50%)',
            }}
          />
        </div>

        {/* Submit button */}
        <div className="mt-4">
          <NeonButton
            variant="primary"
            onClick={handleSubmit}
            className="w-full"
            size="lg"
          >
            <Send className="w-5 h-5 mr-2" />
            Submit Drawing
          </NeonButton>
        </div>
      </div>
    </div>
  );
}

export default DrawEngine;
