"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus,
  Trash2,
  Edit,
  Save,
  X,
  Code,
  Palette,
  Box,
  Grid3x3,
  Keyboard,
  Upload,
  Image as ImageIcon,
  Eye,
  EyeOff,
  AlertCircle,
  Check,
  FileText,
  Loader2,
  RefreshCw,
  CheckCircle,
  Calculator,
  Bomb,
} from "lucide-react";
import toast from "react-hot-toast";
import { GlitchText, NeonButton, NeonCard, StatusBadge } from "@/components/ui";
import { TaskService, logActivity } from "@/lib/supabase-service";
import type { Task, TaskType } from "@/types/database";

const TASK_TYPES: {
  value: TaskType;
  label: string;
  icon: React.ElementType;
  color: string;
}[] = [
  {
    value: "code",
    label: "Code Challenge",
    icon: Code,
    color: "text-neon-cyan",
  },
  {
    value: "draw",
    label: "Draw Challenge",
    icon: Palette,
    color: "text-neon-green",
  },
  {
    value: "rubik",
    label: "Rubik Challenge",
    icon: Box,
    color: "text-neon-purple",
  },
  {
    value: "pattern",
    label: "Pattern Memory",
    icon: Grid3x3,
    color: "text-neon-orange",
  },
  {
    value: "typing",
    label: "Typing Speed",
    icon: Keyboard,
    color: "text-neon-yellow",
  },
  {
    value: "sudoku",
    label: "Sudoku Puzzle",
    icon: Grid3x3,
    color: "text-neon-cyan",
  },
  {
    value: "hanoi",
    label: "Tower of Hanoi",
    icon: Box,
    color: "text-neon-purple",
  },
  {
    value: "math",
    label: "Quick Math",
    icon: Calculator,
    color: "text-neon-cyan",
  },
  {
    value: "minesweeper",
    label: "Minesweeper",
    icon: Bomb,
    color: "text-neon-red",
  },
];

const DIFFICULTIES = ["easy", "medium", "hard"] as const;

interface TaskFormData {
  type: TaskType;
  title: string;
  description: string;
  difficulty: "easy" | "medium" | "hard";
  is_active: boolean;
  time_limit?: number; // Time limit in seconds
  // Code specific
  test_cases?: {
    input: string;
    expected_output: string;
    is_hidden?: boolean;
  }[];
  starter_code?: string;
  // Draw specific
  reference_image_url?: string;
  grading_criteria?: string;
  // Rubik specific
  pattern_size?: number;
  num_rounds?: number;
  // Typing specific
  text_content?: string;
  language?: string;
  // Sudoku specific
  sudoku_difficulty?: "easy" | "medium" | "hard";
  // Hanoi specific
  num_disks?: number;
  // Math specific
  math_difficulty?: "easy" | "medium" | "hard";
  // Minesweeper specific
  grid_size?: number;
  mine_count?: number;
}

const defaultFormData: TaskFormData = {
  type: "code",
  title: "",
  description: "",
  difficulty: "medium",
  is_active: true,
  time_limit: 300, // Default 5 minutes
  test_cases: [{ input: "", expected_output: "", is_hidden: false }],
  starter_code: "",
  reference_image_url: "",
  grading_criteria: "",
  pattern_size: 3,
  num_rounds: 10,
  text_content: "",
  language: "javascript",
  sudoku_difficulty: "medium",
  num_disks: 4,
  math_difficulty: "medium",
  grid_size: 9,
  mine_count: 10,
};

export default function TaskManagementPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [formData, setFormData] = useState<TaskFormData>(defaultFormData);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [filter, setFilter] = useState<TaskType | "all">("all");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadTasks = useCallback(async () => {
    try {
      const data = await TaskService.getAll();
      setTasks(data);
    } catch (error) {
      console.error("Failed to load tasks:", error);
      toast.error("Failed to load tasks");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      toast.error("Image size must be less than 10MB");
      return;
    }

    // Validate file type
    if (!file.type.startsWith("image/")) {
      toast.error("Please upload an image file");
      return;
    }

    setUploading(true);
    try {
      const cloudName =
        process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || "dkpowboln";
      const uploadPreset =
        process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET || "it1camp";

      console.log("Uploading to Cloudinary:", {
        cloudName,
        uploadPreset,
        fileName: file.name,
      });

      const formDataUpload = new FormData();
      formDataUpload.append("file", file);
      formDataUpload.append("upload_preset", uploadPreset);

      const res = await fetch(
        `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
        {
          method: "POST",
          body: formDataUpload,
        }
      );

      const data = await res.json();
      console.log("Cloudinary response:", data);

      if (data.error) {
        console.error("Cloudinary error:", data.error);
        toast.error(`Upload failed: ${data.error.message}`);
        return;
      }

      if (data.secure_url) {
        setFormData({ ...formData, reference_image_url: data.secure_url });
        toast.success("Image uploaded successfully!");
      } else {
        toast.error("No URL returned from upload");
      }
    } catch (error) {
      console.error("Upload error:", error);
      toast.error("Failed to upload image. Check console for details.");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e?: React.FormEvent | React.MouseEvent) => {
    e?.preventDefault();
    setSaving(true);

    try {
      const taskData: Partial<Task> = {
        type: formData.type,
        title: formData.title,
        description: formData.description,
        difficulty: formData.difficulty,
        active: formData.is_active, // Map is_active to active for database
        assets: {},
      };

      // Add type-specific data
      if (formData.type === "code") {
        taskData.assets = {
          test_cases: formData.test_cases,
          starter_code: formData.starter_code,
        };
      } else if (formData.type === "draw") {
        taskData.assets = {
          reference_image_url: formData.reference_image_url,
          grading_criteria: formData.grading_criteria,
        };
      } else if (formData.type === "pattern") {
        taskData.assets = {
          pattern_size: formData.pattern_size,
          num_rounds: formData.num_rounds,
        };
      } else if (formData.type === "rubik") {
        // Rubik is speedcubing timer, minimal config needed
        taskData.assets = {};
      } else if (formData.type === "typing") {
        taskData.assets = {
          text_content: formData.text_content,
          language: formData.language,
        };
      } else if (formData.type === "sudoku") {
        taskData.assets = {
          sudoku_difficulty: formData.sudoku_difficulty,
        };
      } else if (formData.type === "hanoi") {
        taskData.assets = {
          num_disks: formData.num_disks,
        };
      } else if (formData.type === "math") {
        taskData.assets = {
          math_difficulty: formData.math_difficulty,
        };
      } else if (formData.type === "minesweeper") {
        taskData.assets = {
          grid_size: formData.grid_size,
          mine_count: formData.mine_count,
        };
      }

      if (editingTask) {
        await TaskService.update(editingTask.id, taskData);
        await logActivity("task_updated", `Task "${formData.title}" updated`);
        toast.success("Task updated successfully!");
      } else {
        await TaskService.create(taskData as Omit<Task, "id" | "created_at">);
        await logActivity("task_created", `Task "${formData.title}" created`);
        toast.success("Task created successfully!");
      }

      setShowForm(false);
      setEditingTask(null);
      setFormData(defaultFormData);
      loadTasks();
    } catch (error: any) {
      console.error("Save error:", error);
      const errorMsg = error?.message || error?.toString() || "Unknown error";
      toast.error(`Failed to save task: ${errorMsg}`);
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (task: Task) => {
    setEditingTask(task);
    setFormData({
      type: task.type,
      title: task.title,
      description: task.description || "",
      difficulty: task.difficulty,
      is_active: task.is_active ?? true,
      time_limit: task.time_limit || 300,
      test_cases: task.assets?.test_cases || [
        { input: "", expected_output: "", is_hidden: false },
      ],
      starter_code: task.assets?.starter_code || "",
      reference_image_url: task.assets?.reference_image_url || "",
      grading_criteria: task.assets?.grading_criteria || "",
      pattern_size: task.assets?.pattern_size || 3,
      num_rounds: task.assets?.num_rounds || 10,
    });
    setShowForm(true);
  };

  const handleDelete = async (task: Task) => {
    if (!confirm(`Are you sure you want to delete "${task.title}"?`)) return;

    try {
      await TaskService.delete(task.id);
      await logActivity("task_deleted", `Task "${task.title}" deleted`);
      toast.success("Task deleted successfully!");
      loadTasks();
    } catch (error) {
      console.error("Delete error:", error);
      toast.error("Failed to delete task");
    }
  };

  const handleToggleActive = async (task: Task) => {
    try {
      await TaskService.update(task.id, { is_active: !task.is_active });
      await logActivity(
        task.is_active ? "task_deactivated" : "task_activated",
        `Task "${task.title}" ${task.is_active ? "deactivated" : "activated"}`
      );
      toast.success(`Task ${task.is_active ? "deactivated" : "activated"}!`);
      loadTasks();
    } catch (error) {
      console.error("Toggle error:", error);
      toast.error("Failed to update task");
    }
  };

  const addTestCase = () => {
    setFormData({
      ...formData,
      test_cases: [
        ...(formData.test_cases || []),
        { input: "", expected_output: "", is_hidden: false },
      ],
    });
  };

  const removeTestCase = (index: number) => {
    setFormData({
      ...formData,
      test_cases: formData.test_cases?.filter((_, i) => i !== index),
    });
  };

  const updateTestCase = (
    index: number,
    field: string,
    value: string | boolean
  ) => {
    const updated = [...(formData.test_cases || [])];
    updated[index] = { ...updated[index], [field]: value };
    setFormData({ ...formData, test_cases: updated });
  };

  const filteredTasks =
    filter === "all" ? tasks : tasks.filter((t) => t.type === filter);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-neon-cyan/30 border-t-neon-cyan rounded-full animate-spin mx-auto mb-4" />
          <p className="text-foreground/50">Loading tasks...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <GlitchText
            text="TASK MANAGEMENT"
            as="h1"
            className="text-2xl md:text-3xl text-neon-cyan"
          />
          <p className="text-foreground/50 text-sm mt-1">
            Create and manage game challenges
          </p>
        </div>
        <NeonButton
          variant="cyan"
          onClick={() => {
            setEditingTask(null);
            setFormData(defaultFormData);
            setShowForm(true);
          }}
          className="gap-2"
        >
          <Plus className="w-4 h-4" />
          Create Task
        </NeonButton>
      </div>

      {/* Filters */}
      <div className="flex gap-2 flex-wrap">
        <button
          onClick={() => setFilter("all")}
          className={`px-4 py-2 rounded-lg border text-sm transition-colors ${
            filter === "all"
              ? "bg-neon-cyan/10 border-neon-cyan text-neon-cyan"
              : "border-border hover:border-foreground/50"
          }`}
        >
          All ({tasks.length})
        </button>
        {TASK_TYPES.map((type) => {
          const count = tasks.filter((t) => t.type === type.value).length;
          const Icon = type.icon;
          return (
            <button
              key={type.value}
              onClick={() => setFilter(type.value)}
              className={`px-4 py-2 rounded-lg border text-sm transition-colors flex items-center gap-2 ${
                filter === type.value
                  ? "bg-neon-cyan/10 border-neon-cyan text-neon-cyan"
                  : "border-border hover:border-foreground/50"
              }`}
            >
              <Icon className={`w-4 h-4 ${type.color}`} />
              {type.label} ({count})
            </button>
          );
        })}
      </div>

      {/* Tasks Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <AnimatePresence>
          {filteredTasks.map((task) => {
            const typeInfo = TASK_TYPES.find((t) => t.value === task.type);
            const Icon = typeInfo?.icon || FileText;

            return (
              <motion.div
                key={task.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
              >
                <NeonCard className="p-4 h-full flex flex-col">
                  <div className="flex items-start justify-between mb-3">
                    <div
                      className={`p-2 rounded-lg bg-background-secondary ${typeInfo?.color}`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge
                        status={task.is_active ? "Active" : "Inactive"}
                        variant={task.is_active ? "success" : "default"}
                      />
                    </div>
                  </div>

                  <h3 className="font-medium mb-1">{task.title}</h3>
                  <p className="text-sm text-foreground/50 line-clamp-2 mb-3 flex-1">
                    {task.description || "No description"}
                  </p>

                  <div className="flex items-center gap-2 mb-3 text-xs text-foreground/40">
                    <StatusBadge
                      status={task.difficulty}
                      variant={
                        task.difficulty === "easy"
                          ? "success"
                          : task.difficulty === "medium"
                          ? "warning"
                          : "error"
                      }
                      size="sm"
                    />
                  </div>

                  {/* Preview for draw tasks */}
                  {task.type === "draw" && task.assets?.reference_image_url && (
                    <div className="mb-3 rounded-lg overflow-hidden border border-border">
                      <img
                        src={task.assets.reference_image_url}
                        alt="Reference"
                        className="w-full h-24 object-cover"
                      />
                    </div>
                  )}

                  <div className="flex items-center gap-2 pt-3 border-t border-border">
                    <NeonButton
                      variant="outline"
                      size="sm"
                      onClick={() => handleEdit(task)}
                      className="flex-1 gap-1"
                    >
                      <Edit className="w-3 h-3" />
                      Edit
                    </NeonButton>
                    <NeonButton
                      variant={task.is_active ? "outline" : "green"}
                      size="sm"
                      onClick={() => handleToggleActive(task)}
                    >
                      {task.is_active ? (
                        <EyeOff className="w-3 h-3" />
                      ) : (
                        <Eye className="w-3 h-3" />
                      )}
                    </NeonButton>
                    <NeonButton
                      variant="red"
                      size="sm"
                      onClick={() => handleDelete(task)}
                    >
                      <Trash2 className="w-3 h-3" />
                    </NeonButton>
                  </div>
                </NeonCard>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {filteredTasks.length === 0 && (
          <div className="col-span-full text-center py-12">
            <FileText className="w-12 h-12 mx-auto text-foreground/20 mb-4" />
            <p className="text-foreground/50">No tasks found</p>
            <NeonButton
              variant="cyan"
              size="sm"
              className="mt-4"
              onClick={() => setShowForm(true)}
            >
              Create your first task
            </NeonButton>
          </div>
        )}
      </div>

      {/* Task Form Modal */}
      <AnimatePresence>
        {showForm && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
              onClick={() => setShowForm(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="fixed inset-4 md:inset-auto md:left-1/2 md:top-1/2 md:-translate-x-1/2 md:-translate-y-1/2 md:w-full md:max-w-2xl md:max-h-[90vh] bg-background border border-border rounded-xl shadow-2xl z-50 overflow-hidden flex flex-col"
            >
              <div className="flex items-center justify-between p-4 border-b border-border">
                <h2 className="text-lg font-medium">
                  {editingTask ? "Edit Task" : "Create New Task"}
                </h2>
                <button
                  onClick={() => setShowForm(false)}
                  className="p-2 rounded-lg hover:bg-border/50 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form
                onSubmit={handleSubmit}
                className="flex-1 overflow-y-auto p-4 space-y-4"
              >
                {/* Task Type */}
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Task Type
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {TASK_TYPES.map((type) => {
                      const Icon = type.icon;
                      return (
                        <button
                          key={type.value}
                          type="button"
                          onClick={() =>
                            setFormData({ ...formData, type: type.value })
                          }
                          className={`p-3 rounded-lg border text-center transition-all ${
                            formData.type === type.value
                              ? "bg-neon-cyan/10 border-neon-cyan text-neon-cyan"
                              : "border-border hover:border-foreground/50"
                          }`}
                        >
                          <Icon
                            className={`w-5 h-5 mx-auto mb-1 ${type.color}`}
                          />
                          <span className="text-xs">{type.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Basic Info */}
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium mb-2">
                      Title
                    </label>
                    <input
                      type="text"
                      value={formData.title}
                      onChange={(e) =>
                        setFormData({ ...formData, title: e.target.value })
                      }
                      className="w-full px-4 py-2 bg-background-secondary border border-border rounded-lg focus:border-neon-cyan focus:ring-1 focus:ring-neon-cyan/50"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">
                      Difficulty
                    </label>
                    <select
                      value={formData.difficulty}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          difficulty: e.target
                            .value as typeof formData.difficulty,
                        })
                      }
                      className="w-full px-4 py-2 bg-background-secondary border border-border rounded-lg focus:border-neon-cyan"
                    >
                      {DIFFICULTIES.map((d) => (
                        <option key={d} value={d}>
                          {d.charAt(0).toUpperCase() + d.slice(1)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">
                      Time Limit (seconds)
                    </label>
                    <input
                      type="number"
                      value={formData.time_limit || 300}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          time_limit: parseInt(e.target.value) || 300,
                        })
                      }
                      min="60"
                      step="60"
                      className="w-full px-4 py-2 bg-background-secondary border border-border rounded-lg focus:border-neon-cyan"
                      placeholder="e.g., 300 (5 minutes)"
                    />
                    <p className="text-xs text-foreground/60 mt-1">
                      Common: 300s (5min), 600s (10min), 1200s (20min)
                    </p>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Description
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) =>
                      setFormData({ ...formData, description: e.target.value })
                    }
                    className="w-full px-4 py-2 bg-background-secondary border border-border rounded-lg focus:border-neon-cyan min-h-[100px]"
                    required
                  />
                </div>

                {/* Code-specific fields */}
                {formData.type === "code" && (
                  <>
                    <div>
                      <label className="block text-sm font-medium mb-2">
                        Starter Code (optional)
                      </label>
                      <textarea
                        value={formData.starter_code}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            starter_code: e.target.value,
                          })
                        }
                        className="w-full px-4 py-2 bg-background-secondary border border-border rounded-lg focus:border-neon-cyan min-h-[100px] font-mono text-sm"
                        placeholder="// Write your starter code here..."
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <label className="text-sm font-medium">
                          Test Cases
                        </label>
                        <NeonButton
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={addTestCase}
                        >
                          <Plus className="w-3 h-3 mr-1" />
                          Add
                        </NeonButton>
                      </div>
                      <div className="space-y-3">
                        {formData.test_cases?.map((tc, index) => (
                          <div
                            key={index}
                            className="p-3 bg-background-secondary rounded-lg border border-border"
                          >
                            <div className="grid gap-2 md:grid-cols-2 mb-2">
                              <div>
                                <label className="text-xs text-foreground/50">
                                  Input
                                </label>
                                <input
                                  type="text"
                                  value={tc.input}
                                  onChange={(e) =>
                                    updateTestCase(
                                      index,
                                      "input",
                                      e.target.value
                                    )
                                  }
                                  className="w-full px-3 py-1.5 bg-background border border-border rounded text-sm font-mono"
                                  placeholder="[1, 2, 3]"
                                />
                              </div>
                              <div>
                                <label className="text-xs text-foreground/50">
                                  Expected Output
                                </label>
                                <input
                                  type="text"
                                  value={tc.expected_output}
                                  onChange={(e) =>
                                    updateTestCase(
                                      index,
                                      "expected_output",
                                      e.target.value
                                    )
                                  }
                                  className="w-full px-3 py-1.5 bg-background border border-border rounded text-sm font-mono"
                                  placeholder="6"
                                />
                              </div>
                            </div>
                            <div className="flex items-center justify-between">
                              <label className="flex items-center gap-2 text-xs">
                                <input
                                  type="checkbox"
                                  checked={tc.is_hidden}
                                  onChange={(e) =>
                                    updateTestCase(
                                      index,
                                      "is_hidden",
                                      e.target.checked
                                    )
                                  }
                                  className="rounded border-border"
                                />
                                Hidden test case
                              </label>
                              {formData.test_cases &&
                                formData.test_cases.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => removeTestCase(index)}
                                    className="text-neon-red hover:text-neon-red/80"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                {/* Draw-specific fields */}
                {formData.type === "draw" && (
                  <>
                    <div>
                      <label className="block text-sm font-medium mb-2 flex items-center gap-2">
                        <Upload className="w-4 h-4 text-neon-green" />
                        Reference Image
                      </label>

                      {/* Setup instruction */}
                      {!process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME && (
                        <div className="mb-3 p-3 bg-neon-yellow/10 border border-neon-yellow/30 rounded-lg text-sm">
                          <p className="text-neon-yellow font-medium mb-1">
                            ⚠️ Cloudinary chưa được setup
                          </p>
                          <p className="text-foreground/70 text-xs">
                            Để upload ảnh, vui lòng:
                          </p>
                          <ol className="text-foreground/70 text-xs mt-2 ml-4 space-y-1 list-decimal">
                            <li>
                              Tạo tài khoản tại{" "}
                              <a
                                href="https://cloudinary.com"
                                target="_blank"
                                className="text-neon-cyan underline"
                              >
                                cloudinary.com
                              </a>
                            </li>
                            <li>
                              Tạo Upload Preset ở chế độ{" "}
                              <strong>Unsigned</strong>
                            </li>
                            <li>
                              Cập nhật file{" "}
                              <code className="px-1 bg-black/50 rounded">
                                .env.local
                              </code>
                            </li>
                            <li>Restart dev server</li>
                          </ol>
                          <p className="text-xs text-foreground/50 mt-2">
                            Xem file{" "}
                            <code className="px-1 bg-black/50 rounded">
                              CLOUDINARY_SETUP.md
                            </code>{" "}
                            để biết chi tiết
                          </p>
                        </div>
                      )}

                      <div className="space-y-3">
                        {formData.reference_image_url ? (
                          <div className="relative group">
                            <img
                              src={formData.reference_image_url}
                              alt="Reference"
                              className="w-full max-h-64 object-contain rounded-lg border-2 border-neon-green/30 bg-background-secondary p-2"
                            />
                            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center gap-2">
                              <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                className="p-2 bg-neon-cyan hover:bg-neon-cyan/80 rounded-lg text-white transition-colors"
                              >
                                <RefreshCw className="w-5 h-5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setFormData({
                                    ...formData,
                                    reference_image_url: "",
                                  })
                                }
                                className="p-2 bg-red-500 hover:bg-red-600 rounded-lg text-white transition-colors"
                              >
                                <X className="w-5 h-5" />
                              </button>
                            </div>
                            <div className="mt-2 p-2 bg-neon-green/10 border border-neon-green/30 rounded text-xs text-neon-green flex items-center gap-2">
                              <CheckCircle className="w-4 h-4" />
                              <span>Image uploaded successfully</span>
                            </div>
                          </div>
                        ) : (
                          <div
                            onClick={() =>
                              !uploading && fileInputRef.current?.click()
                            }
                            className={`border-2 border-dashed rounded-lg p-8 text-center transition-all ${
                              uploading
                                ? "border-neon-cyan bg-neon-cyan/5 cursor-wait"
                                : "border-border hover:border-neon-cyan/50 hover:bg-neon-cyan/5 cursor-pointer"
                            }`}
                          >
                            {uploading ? (
                              <>
                                <Loader2 className="w-12 h-12 mx-auto mb-3 text-neon-cyan animate-spin" />
                                <p className="text-sm font-medium text-neon-cyan">
                                  Uploading image...
                                </p>
                                <p className="text-xs text-foreground/40 mt-1">
                                  Please wait
                                </p>
                              </>
                            ) : (
                              <>
                                <Upload className="w-12 h-12 mx-auto mb-3 text-foreground/30" />
                                <p className="text-sm font-medium text-foreground/70">
                                  Click to upload reference image
                                </p>
                                <p className="text-xs text-foreground/40 mt-1">
                                  PNG, JPG, GIF up to 10MB
                                </p>
                              </>
                            )}
                          </div>
                        )}
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handleImageUpload}
                          className="hidden"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium mb-2">
                        Grading Criteria
                      </label>
                      <textarea
                        value={formData.grading_criteria}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            grading_criteria: e.target.value,
                          })
                        }
                        className="w-full px-4 py-2 bg-background-secondary border border-border rounded-lg focus:border-neon-cyan min-h-[80px]"
                        placeholder="Describe how the AI should grade this drawing..."
                      />
                    </div>
                  </>
                )}

                {/* Pattern-specific fields */}
                {formData.type === "pattern" && (
                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <label className="block text-sm font-medium mb-2">
                        Grid Size
                      </label>
                      <select
                        value={formData.pattern_size}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            pattern_size: parseInt(e.target.value),
                          })
                        }
                        className="w-full px-4 py-2 bg-background-secondary border border-border rounded-lg focus:border-neon-cyan"
                      >
                        <option value={3}>3x3</option>
                        <option value={4}>4x4</option>
                        <option value={5}>5x5</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-2">
                        Number of Rounds
                      </label>
                      <input
                        type="number"
                        value={formData.num_rounds}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            num_rounds: parseInt(e.target.value),
                          })
                        }
                        className="w-full px-4 py-2 bg-background-secondary border border-border rounded-lg focus:border-neon-cyan"
                        min={5}
                        max={20}
                      />
                    </div>
                  </div>
                )}

                {/* Rubik-specific fields */}
                {formData.type === "rubik" && (
                  <div className="p-4 bg-neon-purple/10 border border-neon-purple/30 rounded-lg">
                    <p className="text-sm text-foreground/70">
                      <strong className="text-neon-purple">
                        Rubik Challenge:
                      </strong>{" "}
                      Players will solve a virtual Rubik's cube or perform cube
                      operations.
                    </p>
                  </div>
                )}

                {/* Typing-specific fields */}
                {formData.type === "typing" && (
                  <>
                    <div>
                      <label className="block text-sm font-medium mb-2">
                        Language Type
                      </label>
                      <select
                        value={formData.language}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            language: e.target.value,
                          })
                        }
                        className="w-full px-4 py-2 bg-background-secondary border border-border rounded-lg focus:border-neon-cyan"
                      >
                        <optgroup label="Natural Languages">
                          <option value="vietnamese">Tiếng Việt</option>
                          <option value="english">English</option>
                        </optgroup>
                        <optgroup label="Programming Languages">
                          <option value="javascript">JavaScript</option>
                          <option value="python">Python</option>
                          <option value="java">Java</option>
                          <option value="cpp">C++</option>
                          <option value="csharp">C#</option>
                          <option value="typescript">TypeScript</option>
                          <option value="go">Go</option>
                          <option value="rust">Rust</option>
                        </optgroup>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium mb-2">
                        {formData.language === "vietnamese" ||
                        formData.language === "english"
                          ? "Text to Type"
                          : "Code Snippet to Type"}
                      </label>
                      <textarea
                        value={formData.text_content}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            text_content: e.target.value,
                          })
                        }
                        className="w-full px-4 py-3 bg-black/50 border border-border rounded-lg focus:border-neon-yellow font-mono text-sm min-h-[200px]"
                        placeholder={
                          formData.language === "vietnamese"
                            ? "Trong một ngày đẹp trời, chúng tôi đi dạo công viên và ngắm nhìn những cánh hoa rơi..."
                            : formData.language === "english"
                            ? "The quick brown fox jumps over the lazy dog. Programming is the art of telling..."
                            : "function fibonacci(n) {\n  if (n <= 1) return n;\n  return fibonacci(n - 1) + fibonacci(n - 2);\n}"
                        }
                        spellCheck={false}
                      />
                      <p className="text-xs text-foreground/50 mt-2">
                        Players will need to type this{" "}
                        {formData.language === "vietnamese" ||
                        formData.language === "english"
                          ? "text"
                          : "code"}{" "}
                        exactly as shown, including all spacing and punctuation.
                      </p>
                    </div>
                  </>
                )}

                {/* Sudoku-specific fields */}
                {formData.type === "sudoku" && (
                  <>
                    <div>
                      <label className="block text-sm font-medium mb-2">
                        Sudoku Difficulty
                      </label>
                      <select
                        value={formData.sudoku_difficulty}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            sudoku_difficulty: e.target.value as
                              | "easy"
                              | "medium"
                              | "hard",
                          })
                        }
                        className="w-full px-4 py-3 bg-background-secondary border border-border rounded-lg focus:border-neon-cyan text-lg"
                      >
                        <option value="easy">Easy (35 empty cells)</option>
                        <option value="medium">Medium (45 empty cells)</option>
                        <option value="hard">Hard (55 empty cells)</option>
                      </select>
                    </div>
                    <div className="p-4 bg-neon-cyan/10 border border-neon-cyan/30 rounded-lg">
                      <p className="text-sm text-foreground/70">
                        <strong className="text-neon-cyan">
                          Sudoku Puzzle:
                        </strong>{" "}
                        Players must fill in the 9×9 grid so that each row,
                        column, and 3×3 box contains all digits 1-9. Difficulty
                        affects the number of pre-filled cells.
                      </p>
                    </div>
                  </>
                )}

                {/* Hanoi-specific fields */}
                {formData.type === "hanoi" && (
                  <>
                    <div>
                      <label className="block text-sm font-medium mb-2">
                        Number of Disks (3-7)
                      </label>
                      <input
                        type="number"
                        min={3}
                        max={7}
                        value={formData.num_disks}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            num_disks: Math.min(
                              7,
                              Math.max(3, parseInt(e.target.value) || 4)
                            ),
                          })
                        }
                        className="w-full px-4 py-3 bg-background-secondary border border-border rounded-lg focus:border-neon-purple text-lg"
                      />
                      <p className="text-xs text-foreground/50 mt-2">
                        Minimum moves required:{" "}
                        <span className="text-neon-yellow font-bold">
                          {Math.pow(2, formData.num_disks || 4) - 1}
                        </span>{" "}
                        (2^n - 1)
                      </p>
                    </div>
                    <div className="p-4 bg-neon-purple/10 border border-neon-purple/30 rounded-lg">
                      <p className="text-sm text-foreground/70">
                        <strong className="text-neon-purple">
                          Tower of Hanoi:
                        </strong>{" "}
                        Players must move all disks from the source tower to the
                        target tower, following the rules: only one disk at a
                        time, and a larger disk cannot be placed on a smaller
                        one.
                      </p>
                    </div>
                  </>
                )}

                {/* Math-specific fields */}
                {formData.type === "math" && (
                  <>
                    <div>
                      <label className="block text-sm font-medium mb-2">
                        Math Difficulty
                      </label>
                      <select
                        value={formData.math_difficulty}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            math_difficulty: e.target.value as
                              | "easy"
                              | "medium"
                              | "hard",
                          })
                        }
                        className="w-full px-4 py-3 bg-background-secondary border border-border rounded-lg focus:border-neon-cyan text-lg"
                      >
                        <option value="easy">
                          Easy (Single operation, numbers &lt; 50)
                        </option>
                        <option value="medium">
                          Medium (Multiple operations, numbers &lt; 100)
                        </option>
                        <option value="hard">
                          Hard (Complex expressions, numbers &lt; 500)
                        </option>
                      </select>
                    </div>
                    <div className="p-4 bg-neon-cyan/10 border border-neon-cyan/30 rounded-lg">
                      <p className="text-sm text-foreground/70">
                        <strong className="text-neon-cyan">Quick Math:</strong>{" "}
                        Players solve math problems with 4 answer choices.
                        Supports +, -, ×, ÷ operations. Build streaks for bonus
                        points!
                      </p>
                    </div>
                  </>
                )}

                {/* Minesweeper-specific fields */}
                {formData.type === "minesweeper" && (
                  <>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium mb-2">
                          Grid Size (5-15)
                        </label>
                        <input
                          type="number"
                          min={5}
                          max={15}
                          value={formData.grid_size}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              grid_size: Math.min(
                                15,
                                Math.max(5, parseInt(e.target.value) || 9)
                              ),
                            })
                          }
                          className="w-full px-4 py-3 bg-background-secondary border border-border rounded-lg focus:border-neon-red text-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-2">
                          Mine Count
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={Math.floor(
                            ((formData.grid_size || 9) *
                              (formData.grid_size || 9)) /
                              3
                          )}
                          value={formData.mine_count}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              mine_count: Math.min(
                                Math.floor(
                                  ((formData.grid_size || 9) *
                                    (formData.grid_size || 9)) /
                                    3
                                ),
                                Math.max(1, parseInt(e.target.value) || 10)
                              ),
                            })
                          }
                          className="w-full px-4 py-3 bg-background-secondary border border-border rounded-lg focus:border-neon-red text-lg"
                        />
                      </div>
                    </div>
                    <p className="text-xs text-foreground/50">
                      Total cells:{" "}
                      <span className="text-neon-cyan font-bold">
                        {(formData.grid_size || 9) * (formData.grid_size || 9)}
                      </span>{" "}
                      | Mine density:{" "}
                      <span className="text-neon-red font-bold">
                        {Math.round(
                          ((formData.mine_count || 10) /
                            ((formData.grid_size || 9) *
                              (formData.grid_size || 9))) *
                            100
                        )}
                        %
                      </span>
                    </p>
                    <div className="p-4 bg-neon-red/10 border border-neon-red/30 rounded-lg">
                      <p className="text-sm text-foreground/70">
                        <strong className="text-neon-red">Minesweeper:</strong>{" "}
                        Classic minesweeper game. Left click to reveal cells,
                        right click to flag. Clear all safe cells to win!
                      </p>
                    </div>
                  </>
                )}

                {/* Active Toggle */}
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id="is_active"
                    checked={formData.is_active}
                    onChange={(e) =>
                      setFormData({ ...formData, is_active: e.target.checked })
                    }
                    className="rounded border-border"
                  />
                  <label htmlFor="is_active" className="text-sm">
                    Task is active and available to players
                  </label>
                </div>
              </form>

              <div className="flex items-center justify-end gap-3 p-4 border-t border-border">
                <NeonButton
                  variant="outline"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </NeonButton>
                <NeonButton
                  variant="cyan"
                  onClick={handleSubmit}
                  disabled={saving || !formData.title}
                  className="gap-2"
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  {editingTask ? "Update Task" : "Create Task"}
                </NeonButton>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
