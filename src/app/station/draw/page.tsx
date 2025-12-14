"use client";

import React, { useEffect, useState, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Palette,
  Trophy,
  Pencil,
  Eraser,
  Circle,
  Square,
  Minus,
  Undo2,
  Redo2,
  Trash2,
  Download,
  Play,
  RefreshCw,
  CheckCircle,
  Star,
} from "lucide-react";
import {
  NeonCard,
  NeonButton,
  GlitchText,
  StatusBadge,
  useBlindMode,
} from "@/components/ui";
import { BlindOverlay } from "@/components/ui/BlindOverlay"; // Import directly to avoid circular deps
import { BigTimer } from "@/components/ui/Timer";
import {
  getTasksByType,
  createSession,
  submitSession,
  logActivity,
  type Task,
  type Session,
} from "@/lib/supabase-service";
import toast from "react-hot-toast";

type Tool = "pencil" | "eraser" | "line" | "rectangle" | "circle";

interface DrawAction {
  type: "path" | "line" | "rectangle" | "circle";
  points?: { x: number; y: number }[];
  start?: { x: number; y: number };
  end?: { x: number; y: number };
  color: string;
  size: number;
  isEraser?: boolean;
}

const COLORS = [
  "#FFFFFF", // White
  "#00E5FF", // Cyan
  "#39FF14", // Green
  "#FF073A", // Red
  "#BF00FF", // Purple
  "#FFD700", // Gold
  "#FF6B35", // Orange
  "#00FF88", // Mint
  "#FF69B4", // Pink
  "#4169E1", // Royal Blue
];

const BRUSH_SIZES = [2, 4, 8, 12, 20];

export default function DrawChallengePage() {
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const blindMode = useBlindMode();

  // State
  const [loading, setLoading] = useState(true);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [gameStarted, setGameStarted] = useState(false);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(180);
  const [prompt, setPrompt] = useState("");
  const [teamId] = useState<string | null>(null);

  // Drawing state
  const [tool, setTool] = useState<Tool>("pencil");
  const [color, setColor] = useState("#FFFFFF");
  const [brushSize, setBrushSize] = useState(4);
  const [isDrawing, setIsDrawing] = useState(false);
  const [actions, setActions] = useState<DrawAction[]>([]);
  const [redoStack, setRedoStack] = useState<DrawAction[]>([]);
  const [currentPath, setCurrentPath] = useState<{ x: number; y: number }[]>(
    []
  );
  const [startPoint, setStartPoint] = useState<{ x: number; y: number } | null>(
    null
  );

  // Grading state
  const [isGrading, setIsGrading] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Load tasks
  useEffect(() => {
    async function loadTasks() {
      const drawTasks = await getTasksByType("draw");
      setTasks(drawTasks);
      if (drawTasks.length > 0) {
        selectTask(drawTasks[0]);
      }
      setLoading(false);
    }
    loadTasks();
  }, []);

  // Initialize canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Set canvas size
    canvas.width = 800;
    canvas.height = 600;

    // Fill with dark background
    ctx.fillStyle = "#0a0a0a";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }, []);

  // Redraw canvas when actions change
  useEffect(() => {
    redrawCanvas();
  }, [actions]);

  const redrawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Clear canvas
    ctx.fillStyle = "#0a0a0a";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Redraw all actions
    actions.forEach((action) => {
      ctx.strokeStyle = action.isEraser ? "#0a0a0a" : action.color;
      ctx.lineWidth = action.size;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      if (action.type === "path" && action.points) {
        ctx.beginPath();
        action.points.forEach((point, index) => {
          if (index === 0) {
            ctx.moveTo(point.x, point.y);
          } else {
            ctx.lineTo(point.x, point.y);
          }
        });
        ctx.stroke();
      } else if (action.type === "line" && action.start && action.end) {
        ctx.beginPath();
        ctx.moveTo(action.start.x, action.start.y);
        ctx.lineTo(action.end.x, action.end.y);
        ctx.stroke();
      } else if (action.type === "rectangle" && action.start && action.end) {
        ctx.strokeRect(
          action.start.x,
          action.start.y,
          action.end.x - action.start.x,
          action.end.y - action.start.y
        );
      } else if (action.type === "circle" && action.start && action.end) {
        const radius = Math.sqrt(
          Math.pow(action.end.x - action.start.x, 2) +
            Math.pow(action.end.y - action.start.y, 2)
        );
        ctx.beginPath();
        ctx.arc(action.start.x, action.start.y, radius, 0, Math.PI * 2);
        ctx.stroke();
      }
    });
  }, [actions]);

  const selectTask = (task: Task) => {
    setSelectedTask(task);
    setTimeLeft(task.time_limit || 180);

    // Get prompt from task assets/description or use default
    const taskAssets = task.assets as { prompt?: string } | null;
    const defaultPrompts = [
      "A futuristic city with flying cars",
      "A friendly robot helping humans",
      "An alien landscape with strange plants",
      "A magical forest with glowing creatures",
      "An underwater kingdom",
      "A space station orbiting Earth",
    ];
    setPrompt(
      taskAssets?.prompt ||
        task.description ||
        defaultPrompts[Math.floor(Math.random() * defaultPrompts.length)]
    );
  };

  const getMousePos = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!gameStarted) return;

    const pos = getMousePos(e);
    setIsDrawing(true);
    setStartPoint(pos);

    if (tool === "pencil" || tool === "eraser") {
      setCurrentPath([pos]);
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !gameStarted) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const pos = getMousePos(e);

    if (tool === "pencil" || tool === "eraser") {
      // Draw immediately for smooth lines
      ctx.strokeStyle = tool === "eraser" ? "#0a0a0a" : color;
      ctx.lineWidth = brushSize;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      ctx.beginPath();
      const lastPoint = currentPath[currentPath.length - 1];
      if (lastPoint) {
        ctx.moveTo(lastPoint.x, lastPoint.y);
        ctx.lineTo(pos.x, pos.y);
        ctx.stroke();
      }

      setCurrentPath((prev) => [...prev, pos]);
    } else if (startPoint) {
      // Preview shape
      redrawCanvas();

      ctx.strokeStyle = color;
      ctx.lineWidth = brushSize;
      ctx.lineCap = "round";
      ctx.setLineDash([5, 5]);

      if (tool === "line") {
        ctx.beginPath();
        ctx.moveTo(startPoint.x, startPoint.y);
        ctx.lineTo(pos.x, pos.y);
        ctx.stroke();
      } else if (tool === "rectangle") {
        ctx.strokeRect(
          startPoint.x,
          startPoint.y,
          pos.x - startPoint.x,
          pos.y - startPoint.y
        );
      } else if (tool === "circle") {
        const radius = Math.sqrt(
          Math.pow(pos.x - startPoint.x, 2) + Math.pow(pos.y - startPoint.y, 2)
        );
        ctx.beginPath();
        ctx.arc(startPoint.x, startPoint.y, radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.setLineDash([]);
    }
  };

  const handleMouseUp = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !gameStarted) return;

    const pos = getMousePos(e);
    setIsDrawing(false);

    let newAction: DrawAction | null = null;

    if (tool === "pencil" || tool === "eraser") {
      if (currentPath.length > 1) {
        newAction = {
          type: "path",
          points: [...currentPath],
          color,
          size: brushSize,
          isEraser: tool === "eraser",
        };
      }
    } else if (startPoint) {
      if (tool === "line") {
        newAction = {
          type: "line",
          start: startPoint,
          end: pos,
          color,
          size: brushSize,
        };
      } else if (tool === "rectangle") {
        newAction = {
          type: "rectangle",
          start: startPoint,
          end: pos,
          color,
          size: brushSize,
        };
      } else if (tool === "circle") {
        newAction = {
          type: "circle",
          start: startPoint,
          end: pos,
          color,
          size: brushSize,
        };
      }
    }

    if (newAction) {
      setActions((prev) => [...prev, newAction!]);
      setRedoStack([]);
    }

    setCurrentPath([]);
    setStartPoint(null);
  };

  const undo = () => {
    if (actions.length === 0) return;
    const lastAction = actions[actions.length - 1];
    setActions((prev) => prev.slice(0, -1));
    setRedoStack((prev) => [lastAction, ...prev]);
  };

  const redo = () => {
    if (redoStack.length === 0) return;
    const nextAction = redoStack[0];
    setRedoStack((prev) => prev.slice(1));
    setActions((prev) => [...prev, nextAction]);
  };

  const clearCanvas = () => {
    setActions([]);
    setRedoStack([]);
    redrawCanvas();
  };

  const downloadImage = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const link = document.createElement("a");
    link.download = `drawing-${Date.now()}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  const startGame = async () => {
    if (!selectedTask) return;

    setGameStarted(true);
    clearCanvas();

    if (teamId) {
      const newSession = await createSession({
        team_id: teamId,
        task_id: selectedTask.id,
        device_id: null,
        start_time: new Date().toISOString(),
        end_time: null,
        score: 0,
        submission_data: null,
        status: "in_progress",
      });
      setSession(newSession);
    }

    await logActivity("session_started", {
      task_id: selectedTask.id,
      prompt,
    });

    toast.success("Start drawing! Be creative!");
  };

  const submitDrawing = async () => {
    if (!selectedTask) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    setIsGrading(true);

    try {
      // Get image data
      const imageData = canvas.toDataURL("image/png");

      // Get task assets for reference image and grading criteria
      const taskAssets = selectedTask.assets as {
        prompt?: string;
        reference_image_url?: string;
        grading_criteria?: string;
      } | null;

      // Upload player's drawing to Cloudinary for permanent storage
      let playerImageUrl = imageData;
      try {
        const uploadResponse = await fetch("/api/upload", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            image: imageData,
            folder: "it1camp/drawings",
          }),
        });
        const uploadData = await uploadResponse.json();
        if (uploadData.url) {
          playerImageUrl = uploadData.url;
        }
      } catch (uploadError) {
        console.warn(
          "Failed to upload to Cloudinary, using base64:",
          uploadError
        );
      }

      // Send to AI for grading with reference image comparison
      const response = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "grade_drawing",
          prompt,
          imageBase64: imageData,
          playerImageUrl,
          referenceImageUrl: taskAssets?.reference_image_url || null,
          gradingCriteria: taskAssets?.grading_criteria || null,
          maxScore: selectedTask.max_score,
        }),
      });

      const data = await response.json();

      // Calculate final score
      const finalScore = data.totalScore ?? data.score ?? 0;
      setScore(finalScore);
      setFeedback(data.feedback || "Great work!");

      if (session) {
        await submitSession(session.id, finalScore, {
          prompt,
          feedback: data.feedback,
          strengths: data.strengths,
          improvements: data.improvements,
          referenceComparison: data.referenceComparison,
          playerImageUrl,
        });
      }

      await logActivity("session_completed", {
        task_id: selectedTask.id,
        score: finalScore,
        prompt,
      });

      toast.success(`Drawing submitted! Score: ${finalScore}`);
    } catch (error) {
      console.error("Error submitting drawing:", error);
      toast.error("Failed to submit drawing");
    } finally {
      setIsGrading(false);
      setGameStarted(false);
    }
  };

  const handleTimeUp = async () => {
    toast.error("Time is up!");
    await submitDrawing();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 border-4 border-neon-purple/30 border-t-neon-purple rounded-full animate-spin mx-auto" />
          <p className="text-foreground/50">Loading drawing challenge...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-background-secondary/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <NeonButton
                variant="outline"
                size="sm"
                onClick={() => router.push("/station")}
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
              </NeonButton>
              <div className="flex items-center gap-2">
                <Palette className="w-6 h-6 text-neon-purple" />
                <GlitchText
                  text="DRAW CHALLENGE"
                  className="text-xl text-neon-purple"
                />
              </div>
            </div>

            <div className="flex items-center gap-4">
              {gameStarted && (
                <BigTimer
                  initialTime={timeLeft}
                  isRunning={gameStarted}
                  onComplete={handleTimeUp}
                  variant="purple"
                  size="sm"
                />
              )}
              <div className="flex items-center gap-2">
                <Trophy className="w-5 h-5 text-neon-orange" />
                <span className="font-bold text-neon-orange font-[family-name:var(--font-orbitron)]">
                  {score}
                </span>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6">
        {!gameStarted && !feedback ? (
          // Task Selection
          <div className="max-w-2xl mx-auto space-y-6">
            <NeonCard className="p-6">
              <h2 className="text-lg font-medium mb-4">Select Challenge</h2>
              <div className="space-y-3">
                {tasks.map((task) => (
                  <motion.button
                    key={task.id}
                    onClick={() => selectTask(task)}
                    className={`w-full p-4 rounded-lg border transition-all text-left ${
                      selectedTask?.id === task.id
                        ? "bg-neon-purple/20 border-neon-purple"
                        : "bg-background-secondary/30 border-border hover:border-neon-purple/50"
                    }`}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-medium">{task.title}</h3>
                        <p className="text-sm text-foreground/50 mt-1">
                          {task.description}
                        </p>
                      </div>
                      <div className="text-right">
                        <StatusBadge
                          status={task.difficulty}
                          variant={
                            task.difficulty === "easy"
                              ? "success"
                              : task.difficulty === "medium"
                              ? "warning"
                              : "error"
                          }
                        />
                        <div className="text-xs text-foreground/50 mt-1">
                          {task.time_limit}s • {task.max_score}pts
                        </div>
                      </div>
                    </div>
                  </motion.button>
                ))}
              </div>
            </NeonCard>

            {selectedTask && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <NeonCard className="p-6 text-center">
                  <h3 className="text-sm text-foreground/50 mb-2">
                    Your Prompt
                  </h3>
                  <p className="text-xl font-medium text-neon-purple">
                    &ldquo;{prompt}&rdquo;
                  </p>
                </NeonCard>

                <NeonButton
                  variant="primary"
                  size="lg"
                  onClick={startGame}
                  className="w-full gap-2 mt-4"
                >
                  <Play className="w-5 h-5" />
                  Start Drawing
                </NeonButton>
              </motion.div>
            )}
          </div>
        ) : feedback ? (
          // Result Screen
          <div className="max-w-2xl mx-auto">
            <NeonCard className="p-8 text-center">
              <div className="mb-6">
                <div className="w-20 h-20 mx-auto rounded-full bg-neon-purple/20 flex items-center justify-center mb-4">
                  <Star className="w-10 h-10 text-neon-purple" />
                </div>
                <GlitchText
                  text="DRAWING COMPLETE!"
                  className="text-2xl text-neon-purple mb-2"
                />
                <p className="text-foreground/50">
                  Prompt: &ldquo;{prompt}&rdquo;
                </p>
              </div>

              <div className="text-5xl font-bold text-neon-orange font-[family-name:var(--font-orbitron)] mb-4">
                {score}
                <span className="text-lg text-foreground/50 ml-2">
                  / {selectedTask?.max_score}
                </span>
              </div>

              <div className="bg-background-secondary/30 rounded-lg p-4 mb-6 text-left">
                <h4 className="font-medium mb-2">AI Feedback</h4>
                <p className="text-sm text-foreground/70">{feedback}</p>
              </div>

              <div className="flex gap-3">
                <NeonButton
                  variant="secondary"
                  onClick={() => {
                    setFeedback(null);
                    setScore(0);
                  }}
                  className="flex-1"
                >
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Try Again
                </NeonButton>
                <NeonButton
                  variant="primary"
                  onClick={() => router.push("/station")}
                  className="flex-1"
                >
                  Back to Menu
                </NeonButton>
              </div>
            </NeonCard>
          </div>
        ) : (
          // Drawing Canvas
          <BlindOverlay
            isEnabled={blindMode.isEnabled}
            countdownSeconds={blindMode.countdownSeconds}
              isLoading={blindMode.isLoading}
              gameStarted={gameStarted}
            >
            <div className="grid lg:grid-cols-[1fr_auto] gap-6">
              {/* Canvas Area */}
              <div className="space-y-4">
                {/* Prompt Display */}
                <NeonCard className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-sm text-foreground/50">Draw:</span>
                      <span className="ml-2 font-medium text-neon-purple">
                        &ldquo;{prompt}&rdquo;
                      </span>
                    </div>
                    <StatusBadge status="Drawing" variant="info" pulse />
                  </div>
                </NeonCard>

                {/* Canvas */}
                <NeonCard className="p-0 overflow-hidden">
                  <div ref={containerRef} className="relative bg-[#0a0a0a]">
                    <canvas
                      ref={canvasRef}
                      className="w-full max-h-[600px] object-contain cursor-crosshair"
                      onMouseDown={handleMouseDown}
                      onMouseMove={handleMouseMove}
                      onMouseUp={handleMouseUp}
                      onMouseLeave={handleMouseUp}
                    />
                  </div>
                </NeonCard>

                {/* Submit Button */}
                <NeonButton
                  variant="primary"
                  size="lg"
                  onClick={submitDrawing}
                  disabled={isGrading}
                  className="w-full gap-2"
                >
                  {isGrading ? (
                    <>
                      <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                      Grading...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-5 h-5" />
                      Submit Drawing
                    </>
                  )}
                </NeonButton>
              </div>

              {/* Toolbar */}
              <div className="lg:w-16 flex lg:flex-col gap-2">
                {/* Tools */}
                <NeonCard className="p-2">
                  <div className="flex lg:flex-col gap-1">
                    {[
                      { id: "pencil" as Tool, icon: Pencil },
                      { id: "eraser" as Tool, icon: Eraser },
                      { id: "line" as Tool, icon: Minus },
                      { id: "rectangle" as Tool, icon: Square },
                      { id: "circle" as Tool, icon: Circle },
                    ].map((t) => (
                      <motion.button
                        key={t.id}
                        onClick={() => setTool(t.id)}
                        className={`p-2 rounded-lg transition-colors ${
                          tool === t.id
                            ? "bg-neon-purple text-white"
                            : "bg-background-secondary/50 hover:bg-background-secondary"
                        }`}
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                      >
                        <t.icon className="w-5 h-5" />
                      </motion.button>
                    ))}
                  </div>
                </NeonCard>

                {/* Colors */}
                <NeonCard className="p-2">
                  <div className="flex lg:flex-col gap-1 flex-wrap">
                    {COLORS.map((c) => (
                      <motion.button
                        key={c}
                        onClick={() => setColor(c)}
                        className={`w-6 h-6 rounded-full border-2 transition-transform ${
                          color === c
                            ? "border-white scale-125"
                            : "border-transparent"
                        }`}
                        style={{ backgroundColor: c }}
                        whileHover={{ scale: 1.2 }}
                        whileTap={{ scale: 0.9 }}
                      />
                    ))}
                  </div>
                </NeonCard>

                {/* Brush Sizes */}
                <NeonCard className="p-2">
                  <div className="flex lg:flex-col gap-1">
                    {BRUSH_SIZES.map((size) => (
                      <motion.button
                        key={size}
                        onClick={() => setBrushSize(size)}
                        className={`p-2 rounded-lg flex items-center justify-center ${
                          brushSize === size
                            ? "bg-neon-purple"
                            : "bg-background-secondary/50 hover:bg-background-secondary"
                        }`}
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                      >
                        <div
                          className="rounded-full bg-white"
                          style={{ width: size, height: size }}
                        />
                      </motion.button>
                    ))}
                  </div>
                </NeonCard>

                {/* Actions */}
                <NeonCard className="p-2">
                  <div className="flex lg:flex-col gap-1">
                    <motion.button
                      onClick={undo}
                      disabled={actions.length === 0}
                      className="p-2 rounded-lg bg-background-secondary/50 hover:bg-background-secondary disabled:opacity-30"
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.9 }}
                    >
                      <Undo2 className="w-5 h-5" />
                    </motion.button>
                    <motion.button
                      onClick={redo}
                      disabled={redoStack.length === 0}
                      className="p-2 rounded-lg bg-background-secondary/50 hover:bg-background-secondary disabled:opacity-30"
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.9 }}
                    >
                      <Redo2 className="w-5 h-5" />
                    </motion.button>
                    <motion.button
                      onClick={clearCanvas}
                      className="p-2 rounded-lg bg-background-secondary/50 hover:bg-neon-red/20 text-neon-red"
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.9 }}
                    >
                      <Trash2 className="w-5 h-5" />
                    </motion.button>
                    <motion.button
                      onClick={downloadImage}
                      className="p-2 rounded-lg bg-background-secondary/50 hover:bg-background-secondary"
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.9 }}
                    >
                      <Download className="w-5 h-5" />
                    </motion.button>
                  </div>
                </NeonCard>
              </div>
            </div>
          </BlindOverlay>
        )}
      </main>
    </div>
  );
}
