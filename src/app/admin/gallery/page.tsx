"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Image as ImageIcon,
  Download,
  Eye,
  X,
  Calendar,
  User,
  Award,
  RefreshCw,
  Filter,
  Loader2,
  Sparkles,
  Palette,
} from "lucide-react";
import { NeonCard, NeonButton, GlitchText } from "@/components/ui";
import { supabase } from "@/lib/supabase";
import toast from "react-hot-toast";

// Sparkle animation
const SparkleEffect = () => {
  const sparkles = Array.from({ length: 10 }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    y: Math.random() * 100,
    size: 3 + Math.random() * 4,
    delay: Math.random() * 3,
  }));

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {sparkles.map((s) => (
        <motion.div
          key={s.id}
          className="absolute text-neon-orange"
          style={{ left: `${s.x}%`, top: `${s.y}%` }}
          animate={{
            scale: [0, 1, 0],
            opacity: [0, 1, 0],
            rotate: [0, 180],
          }}
          transition={{
            duration: 2,
            delay: s.delay,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        >
          <Sparkles size={s.size} />
        </motion.div>
      ))}
    </div>
  );
};

interface DrawingSubmission {
  id: string;
  team_id: string;
  task_id: string;
  team_name: string;
  task_title: string;
  image_url: string;
  score: number | null;
  ai_feedback: string | null;
  submitted_at: string;
}

export default function GalleryPage() {
  const [submissions, setSubmissions] = useState<DrawingSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState<DrawingSubmission | null>(
    null
  );
  const [filterScore, setFilterScore] = useState<"all" | "scored" | "unscored">(
    "all"
  );

  useEffect(() => {
    loadSubmissions();
  }, []);

  const loadSubmissions = async () => {
    try {
      setLoading(true);

      // Query sessions with draw tasks and image submissions
      const { data, error } = await supabase
        .from("sessions")
        .select(
          `
          id,
          final_score,
          ai_feedback,
          submission_data,
          created_at,
          team:teams!inner(id, name),
          task:tasks!inner(id, title, type)
        `
        )
        .eq("task.type", "draw")
        .not("submission_data", "is", null)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Query error:", error);
        throw error;
      }

      // Parse and format submissions
      const formatted = (data || [])
        .map((session: any) => {
          // submission_data is the Cloudinary URL or data URL
          let imageUrl = session.submission_data;

          // Handle if it's stored as JSON object
          if (typeof imageUrl === "object" && imageUrl !== null) {
            imageUrl =
              imageUrl.dataUrl ||
              imageUrl.imageUrl ||
              imageUrl.image ||
              imageUrl.url;
          }

          if (!imageUrl || typeof imageUrl !== "string") {
            console.log("Skipping session - no valid image URL:", session.id);
            return null;
          }

          // Extract AI feedback text
          let feedbackText = null;
          if (session.ai_feedback) {
            if (typeof session.ai_feedback === "string") {
              feedbackText = session.ai_feedback;
            } else if (session.ai_feedback.comment) {
              feedbackText = session.ai_feedback.comment;
            } else if (session.ai_feedback.feedback) {
              feedbackText = session.ai_feedback.feedback;
            }
          }

          return {
            id: session.id,
            team_id: session.team?.id,
            task_id: session.task?.id,
            team_name: session.team?.name || "Unknown Team",
            task_title: session.task?.title || "Unknown Task",
            image_url: imageUrl,
            score: session.final_score,
            ai_feedback: feedbackText,
            submitted_at: session.created_at,
          };
        })
        .filter((s): s is DrawingSubmission => s !== null);

      console.log("Loaded submissions:", formatted.length);

      setSubmissions(formatted);
    } catch (error) {
      console.error("Failed to load submissions:", error);
      toast.error("Failed to load gallery");
    } finally {
      setLoading(false);
    }
  };

  const downloadImage = (submission: DrawingSubmission) => {
    const link = document.createElement("a");
    link.href = submission.image_url;
    link.download = `${submission.team_name}_${
      submission.task_title
    }_${new Date(submission.submitted_at).toISOString()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Image downloaded!");
  };

  const filteredSubmissions = submissions.filter((s) => {
    if (filterScore === "scored") return s.score !== null;
    if (filterScore === "unscored") return s.score === null;
    return true;
  });

  return (
    <div className="min-h-screen bg-background-primary p-6 relative">
      <SparkleEffect />
      
      <div className="max-w-7xl mx-auto relative z-10">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3">
            <motion.div
              className="p-2 rounded-lg bg-neon-orange/10 border border-neon-orange/30"
              whileHover={{ scale: 1.1, rotate: 10 }}
            >
              <Palette className="w-6 h-6 text-neon-orange" />
            </motion.div>
            <GlitchText
              text="DRAWING GALLERY"
              className="text-3xl md:text-4xl font-bold text-neon-cyan"
            />
          </div>
          <p className="text-foreground/60 mt-2 ml-14">
            View all drawing submissions from teams
          </p>
        </div>

        {/* Controls */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <Filter className="w-5 h-5 text-neon-cyan" />
            <select
              value={filterScore}
              onChange={(e) => setFilterScore(e.target.value as any)}
              className="px-4 py-2 rounded-lg bg-background-card border border-neon-cyan/30 text-foreground focus:outline-none focus:ring-2 focus:ring-neon-cyan transition-all"
            >
              <option value="all">All Submissions</option>
              <option value="scored">Scored Only</option>
              <option value="unscored">Unscored Only</option>
            </select>
            <span className="text-sm text-foreground/50">
              {filteredSubmissions.length}{" "}
              {filteredSubmissions.length === 1 ? "submission" : "submissions"}
            </span>
          </div>

          <NeonButton
            variant="cyan"
            icon={<RefreshCw className="w-4 h-4" />}
            onClick={loadSubmissions}
            disabled={loading}
          >
            Refresh
          </NeonButton>
        </div>

        {/* Gallery Grid */}
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <Loader2 className="w-8 h-8 animate-spin text-neon-cyan" />
          </div>
        ) : filteredSubmissions.length === 0 ? (
          <NeonCard variant="cyan" className="p-12 text-center">
            <ImageIcon className="w-16 h-16 mx-auto mb-4 text-foreground/30" />
            <p className="text-foreground/60">No drawing submissions yet</p>
          </NeonCard>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            <AnimatePresence>
              {filteredSubmissions.map((submission, index) => (
                <motion.div
                  key={submission.id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ delay: index * 0.05 }}
                  layout
                >
                  <motion.div
                    className="cursor-pointer"
                    whileHover={{ scale: 1.03, y: -5 }}
                    onClick={() => setSelectedImage(submission)}
                  >
                    <NeonCard variant="cyan" className="p-4 group">
                      {/* Image */}
                      <div className="relative aspect-square rounded-lg overflow-hidden mb-3 bg-background-secondary">
                        <motion.div
                          className="absolute inset-0 bg-neon-cyan/20 opacity-0 group-hover:opacity-100 transition-opacity z-10 flex items-center justify-center"
                        >
                          <Eye className="w-8 h-8 text-white" />
                        </motion.div>
                        <img
                          src={submission.image_url}
                          alt={`${submission.team_name} - ${submission.task_title}`}
                          className="w-full h-full object-contain"
                        />
                        {submission.score !== null && (
                          <div className="absolute top-2 right-2 px-2 py-1 rounded-lg bg-neon-green/90 backdrop-blur text-xs font-bold">
                            {submission.score} pts
                          </div>
                        )}
                      </div>

                      {/* Info */}
                      <div className="space-y-2">
                        <h3 className="font-semibold text-foreground line-clamp-1">
                          {submission.team_name}
                        </h3>
                        <p className="text-sm text-foreground/60 line-clamp-1">
                          {submission.task_title}
                        </p>
                        <div className="flex items-center justify-between text-xs text-foreground/50">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {new Date(
                              submission.submitted_at
                            ).toLocaleDateString()}
                          </span>
                          <Eye className="w-4 h-4 text-neon-cyan" />
                        </div>
                      </div>
                    </NeonCard>
                  </motion.div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Lightbox Modal */}
      <AnimatePresence>
        {selectedImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur"
            onClick={() => setSelectedImage(null)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative max-w-5xl w-full max-h-[90vh] overflow-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <NeonCard variant="cyan" className="p-6">
                {/* Close Button */}
                <button
                  onClick={() => setSelectedImage(null)}
                  className="absolute top-4 right-4 p-2 rounded-lg bg-background-secondary hover:bg-neon-red/20 transition-colors z-10"
                >
                  <X className="w-6 h-6" />
                </button>

                {/* Image */}
                <div className="mb-6 rounded-lg overflow-hidden bg-background-secondary">
                  <img
                    src={selectedImage.image_url}
                    alt={`${selectedImage.team_name} - ${selectedImage.task_title}`}
                    className="w-full h-auto max-h-[60vh] object-contain mx-auto"
                  />
                </div>

                {/* Details */}
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <h2 className="text-2xl font-bold text-neon-cyan mb-4">
                      {selectedImage.team_name}
                    </h2>
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 text-foreground/80">
                        <ImageIcon className="w-5 h-5 text-neon-cyan" />
                        <span>{selectedImage.task_title}</span>
                      </div>
                      <div className="flex items-center gap-2 text-foreground/80">
                        <Calendar className="w-5 h-5 text-neon-cyan" />
                        <span>
                          {new Date(
                            selectedImage.submitted_at
                          ).toLocaleString()}
                        </span>
                      </div>
                      {selectedImage.score !== null && (
                        <div className="flex items-center gap-2">
                          <Award className="w-5 h-5 text-neon-green" />
                          <span className="text-neon-green font-bold text-xl">
                            {selectedImage.score} points
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div>
                    {selectedImage.ai_feedback && (
                      <div className="p-4 rounded-lg bg-background-secondary border border-neon-purple/30">
                        <h3 className="text-sm font-semibold text-neon-purple mb-2">
                          AI Feedback
                        </h3>
                        <p className="text-sm text-foreground/70 whitespace-pre-wrap">
                          {selectedImage.ai_feedback}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-3 mt-6">
                  <NeonButton
                    variant="cyan"
                    icon={<Download className="w-4 h-4" />}
                    onClick={() => downloadImage(selectedImage)}
                    className="flex-1"
                  >
                    Download
                  </NeonButton>
                  <NeonButton
                    variant="red"
                    icon={<X className="w-4 h-4" />}
                    onClick={() => setSelectedImage(null)}
                    className="flex-1"
                  >
                    Close
                  </NeonButton>
                </div>
              </NeonCard>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
