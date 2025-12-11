'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { ArrowLeft, Palette, Loader2 } from 'lucide-react';
import { NeonButton, GlitchText } from '@/components/ui';
import { DrawEngine } from '@/components/games/DrawEngine';
import { TaskService, SessionService } from '@/lib/supabase-service';
import type { Task, Session } from '@/types/database';
import toast from 'react-hot-toast';

export default function DrawTaskPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [task, setTask] = useState<Task | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  const taskId = (params?.taskId as string) || searchParams?.get('taskId');

  useEffect(() => {
    if (!taskId) {
      toast.error('No task selected');
      router.push('/station/select-type');
      return;
    }

    loadTask();
  }, [taskId]);

  const loadTask = async () => {
    try {
      setLoading(true);
      const taskData = await TaskService.getById(taskId!);
      
      if (!taskData || taskData.type !== 'draw') {
        toast.error('Invalid draw task');
        router.push('/station/select-type');
        return;
      }

      setTask(taskData);

      const teamData = localStorage.getItem('selected_team_data');
      if (teamData) {
        const team = JSON.parse(teamData);
        const newSession = await SessionService.create({
          team_id: team.id,
          device_id: '',
          task_id: taskData.id,
          start_time: new Date().toISOString(),
          end_time: null,
          status: 'in_progress',
          final_score: null,
          penalty_count: 0,
          ai_feedback: null,
          admin_override: false,
          submission_data: null,
        });
        setSession(newSession);
      }
    } catch (error) {
      console.error('Failed to load task:', error);
      toast.error('Failed to load task');
      router.push('/station/select-type');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (imageUrl: string) => {
    if (!session || !task) return;

    try {
      await SessionService.update(session.id, {
        submission_data: imageUrl,
        status: 'completed',
        end_time: new Date().toISOString(),
      });

      toast.success('Drawing submitted successfully!');
      router.push('/station');
    } catch (error) {
      console.error('Failed to submit:', error);
      toast.error('Failed to submit drawing');
    }
  };

  if (loading) {
    return (
      <main className="min-h-screen p-4 md:p-8 grid-background flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-neon-green animate-spin mx-auto mb-4" />
          <p className="text-foreground/50">Loading task...</p>
        </div>
      </main>
    );
  }

  if (!task) {
    return null;
  }

  return (
    <main className="min-h-screen p-4 md:p-8 grid-background">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <NeonButton variant="outline" onClick={() => router.push('/station')}>
            <ArrowLeft className="w-4 h-4" />
            Back to Lobby
          </NeonButton>
          <div className="flex items-center gap-2 px-4 py-2 rounded-full border border-neon-green/30 bg-neon-green/5">
            <Palette className="w-4 h-4 text-neon-green" />
            <span className="text-sm text-neon-green font-mono">{task.title}</span>
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center"
        >
          <div className="mb-8">
            <GlitchText text={task.title} as="h2" className="text-3xl mb-4" />
            <p className="text-foreground/70">{task.description}</p>
            
            {task.assets?.reference_image_url && (
              <div className="mt-6">
                <img
                  src={task.assets.reference_image_url}
                  alt="Reference"
                  className="max-w-md mx-auto rounded-lg border-2 border-neon-green/30"
                />
              </div>
            )}
          </div>
          
          <NeonButton
            variant="green"
            size="lg"
            onClick={() => handleSubmit('image-url')}
          >
            <Palette className="w-5 h-5" />
            Submit Drawing (Demo)
          </NeonButton>

          <p className="text-foreground/40 text-sm mt-4">
            Full drawing canvas integration coming soon
          </p>
        </motion.div>
      </div>
    </main>
  );
}
