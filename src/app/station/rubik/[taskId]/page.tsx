'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { ArrowLeft, Box, Loader2 } from 'lucide-react';
import { NeonButton, GlitchText } from '@/components/ui';
import { RubikEngine } from '@/components/games/RubikEngine';
import { TaskService, SessionService } from '@/lib/supabase-service';
import type { Task, Session } from '@/types/database';
import toast from 'react-hot-toast';

export default function RubikTaskPage() {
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
      
      if (!taskData || taskData.type !== 'rubik') {
        toast.error('Invalid rubik task');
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

  const handleSubmit = async (time: number, moves: number) => {
    if (!session || !task) return;

    try {
      await SessionService.update(session.id, {
        submission_data: JSON.stringify({ time, moves }),
        status: 'completed',
        end_time: new Date().toISOString(),
        final_score: Math.max(0, 100 - Math.floor(time / 10)), // Simple scoring
      });

      toast.success('Challenge completed!');
      router.push('/station');
    } catch (error) {
      console.error('Failed to submit:', error);
      toast.error('Failed to submit result');
    }
  };

  if (loading) {
    return (
      <main className="min-h-screen p-4 md:p-8 grid-background flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-neon-purple animate-spin mx-auto mb-4" />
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
          <div className="flex items-center gap-2 px-4 py-2 rounded-full border border-neon-purple/30 bg-neon-purple/5">
            <Box className="w-4 h-4 text-neon-purple" />
            <span className="text-sm text-neon-purple font-mono">{task.title}</span>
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
          </div>
          
          <NeonButton
            variant="purple"
            size="lg"
            onClick={() => handleSubmit(30, 10)}
          >
            <Box className="w-5 h-5" />
            Complete Challenge (Demo)
          </NeonButton>

          <p className="text-foreground/40 text-sm mt-4">
            Full Rubik's game integration coming soon
          </p>
        </motion.div>
      </div>
    </main>
  );
}
