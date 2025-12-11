'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { v4 as uuidv4 } from 'uuid';
import { Code, Palette, Box, Trophy, Users, Play, ArrowRight, Lock, UserPlus, Pin } from 'lucide-react';
import FingerprintJS from '@fingerprintjs/fingerprintjs';
import {
  ConnectionStatus,
  RegistrationForm,
  ResultScreen,
  SpinWheel,
  GameSelector,
} from '@/components/station';
import { RandomGameSelector } from '@/components/station/RandomGameSelector';
import { AccessCodeModal } from '@/components/station/AccessCodeModal';
import {
  SystemPausedOverlay,
  GlitchText,
  NeonCard,
  NeonButton,
} from '@/components/ui';
import { Team, TeamMember, Task, Session, TaskType, DEFAULT_SETTINGS, SettingKey, EventSettings } from '@/types/database';
import { TeamService, DeviceService, SessionService, TaskService, EventSettingsService, logActivity } from '@/lib/supabase-service';

type StationState = 
  | 'connecting'
  | 'pending'
  | 'approved'
  | 'lobby'
  | 'registration'
  | 'game_select'
  | 'playing'
  | 'result'
  | 'blocked'
  | 'paused';

export default function StationPage() {
  const router = useRouter();
  const [state, setState] = React.useState<StationState>('connecting');
  const [deviceId, setDeviceId] = React.useState<string | null>(null);
  const [deviceName, setDeviceName] = React.useState<string>('');
  const [team, setTeam] = React.useState<Team | null>(null);
  const [settings, setSettings] = React.useState<Record<SettingKey, boolean>>(DEFAULT_SETTINGS);
  const [eventSettings, setEventSettings] = React.useState<EventSettings | null>(null);
  const [currentTask, setCurrentTask] = React.useState<Task | null>(null);
  const [session, setSession] = React.useState<Session | null>(null);
  const [showAccessCodeModal, setShowAccessCodeModal] = React.useState(false);
  const [newAccessCode, setNewAccessCode] = React.useState('');
  const [useRandomMode, setUseRandomMode] = React.useState(false);

  // Get device fingerprint and check status
  React.useEffect(() => {
    const initDevice = async () => {
      try {
        // Check if team was selected from team-access page
        const selectedTeamData = localStorage.getItem("selected_team_data");
        if (selectedTeamData) {
          const teamData = JSON.parse(selectedTeamData);
          setTeam(teamData);
          localStorage.removeItem("selected_team_data");
          localStorage.removeItem("selected_team_id");
          localStorage.removeItem("selected_team_name");
        }

        // Check if there's a saved access code for quick access
        const savedAccessCode = localStorage.getItem("last_access_code");
        if (savedAccessCode && !selectedTeamData) {
          try {
            const savedTeam = await TeamService.getByAccessCode(savedAccessCode);
            if (savedTeam) {
              setTeam(savedTeam);
            }
          } catch (error) {
            // Access code might be invalid, remove it
            localStorage.removeItem("last_access_code");
          }
        }

        // Get device fingerprint
        const fp = await FingerprintJS.load();
        const result = await fp.get();
        const fingerprint = result.visitorId;

        // Check if device exists
        let device = await DeviceService.getByFingerprint(fingerprint);
        
        if (!device) {
          // Register new device
          device = await DeviceService.create({
            fingerprint,
            name: null,
            status: 'pending',
            current_team_id: null,
            last_seen: new Date().toISOString(),
            is_online: true,
          });
          await logActivity('device_connected', `New device connected: ${fingerprint.slice(0, 8)}...`);
          setState('pending');
        } else {
          // Update last seen
          await DeviceService.update(device.id, { 
            last_seen: new Date().toISOString(),
            is_online: true,
          });
          
          if (device.status === 'blocked') {
            setState('blocked');
          } else if (device.status === 'approved') {
            setDeviceName(device.name || `Station ${device.fingerprint.slice(0, 6)}`);
            setState('approved');
            
            // Go to lobby (don't auto-load team, let user choose)
            setTimeout(() => setState('lobby'), 1500);
          } else {
            setState('pending');
          }
        }
        
        setDeviceId(device.id);
      } catch (error) {
        console.error('Device init error:', error);
        toast.error('Failed to connect. Please refresh.');
      }
    };

    initDevice();

    // Cleanup: set offline when leaving
    return () => {
      // This would ideally be handled by a Socket.io disconnect event
    };
  }, []);

  // Load event settings
  React.useEffect(() => {
    const loadEventSettings = async () => {
      try {
        const settings = await EventSettingsService.get();
        if (settings) {
          setEventSettings(settings);
          // Auto-enable random mode if configured
          if (settings.random_task_mode) {
            setUseRandomMode(true);
          }
        }
      } catch (error) {
        console.error('Failed to load event settings:', error);
      }
    };
    
    loadEventSettings();
  }, []);

  // Subscribe to device status changes
  React.useEffect(() => {
    if (!deviceId) return;

    const checkStatus = async () => {
      const device = await DeviceService.getAll().then(
        devices => devices.find(d => d.id === deviceId)
      );
      
      if (!device) return;
      
      if (device.status === 'blocked' && state !== 'blocked') {
        setState('blocked');
        toast.error('This device has been blocked by admin');
      } else if (device.status === 'approved' && state === 'pending') {
        setDeviceName(device.name || `Station ${device.fingerprint.slice(0, 6)}`);
        setState('approved');
        toast.success('Device approved!');
        setTimeout(() => setState('lobby'), 1500);
      }
    };

    const interval = setInterval(checkStatus, 3000);
    return () => clearInterval(interval);
  }, [deviceId, state]);

  // Check for system pause
  React.useEffect(() => {
    if (settings.lock_all_stations && state !== 'connecting' && state !== 'pending') {
      setState('paused');
    }
  }, [settings.lock_all_stations, state]);

  const handleRegister = async (data: { name: string; members: TeamMember[]; notes: string }) => {
    try {
      // Create team in database with access code
      const { team: newTeam, accessCode } = await TeamService.create({
        name: data.name,
        members: data.members,
        notes: data.notes,
      });
      
      await logActivity('team_created', `Team "${data.name}" registered with code ${accessCode}`);
      
      // Save access code to localStorage for quick access
      localStorage.setItem("last_access_code", accessCode);
      
      setTeam(newTeam);
      setNewAccessCode(accessCode);
      setShowAccessCodeModal(true);
      
      toast.success(`Team "${data.name}" registered successfully!`);
    } catch (error) {
      console.error('Registration error:', error);
      toast.error('Failed to register team');
    }
  };

  const handleGameSelect = (type: TaskType) => {
    // Navigate to the dedicated game page
    router.push(`/station/${type}`);
  };

  const handleRandomTaskSelect = (task: Task) => {
    // Navigate to game page with selected task
    router.push(`/station/${task.type}?taskId=${task.id}`);
  };

  const handleSpinResult = (type: TaskType) => {
    setTimeout(() => {
      router.push(`/station/${type}`);
    }, 3000);
  };

  const handlePlayAgain = () => {
    setCurrentTask(null);
    setSession(null);
    setState('game_select');
  };

  const handleGoHome = () => {
    setCurrentTask(null);
    setSession(null);
    setUseRandomMode(false);
    setState('lobby');
  };

  const handleBackToLobby = () => {
    setUseRandomMode(false);
    setState('lobby');
  };

  // Render based on state
  if (state === 'paused') {
    return <SystemPausedOverlay message="The admin has paused all stations. Please wait..." />;
  }

  if (state === 'connecting' || state === 'pending' || state === 'approved' || state === 'blocked') {
    return (
      <ConnectionStatus
        status={state}
        deviceName={deviceName}
        onRetry={() => setState('connecting')}
      />
    );
  }

  return (
    <main className="min-h-screen p-4 md:p-8 grid-background">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-neon-cyan/30 bg-neon-cyan/5 mb-4">
            <span className="w-2 h-2 rounded-full bg-neon-green animate-pulse" />
            <span className="text-xs text-neon-cyan font-mono">{deviceName}</span>
          </div>

          {team && state !== 'lobby' && (
            <div className="text-sm text-foreground/50">
              Team: <span className="text-neon-green">{team.name}</span>
            </div>
          )}
        </div>

        {/* Content */}
        <AnimatePresence mode="wait">
          {state === 'lobby' && (
            <motion.div
              key="lobby"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              <div className="text-center">
                <GlitchText
                  text="WELCOME"
                  as="h1"
                  className="text-4xl md:text-5xl text-neon-cyan mb-4"
                />
                <p className="text-foreground/60">
                  {team
                    ? 'Ready to start your next challenge?'
                    : 'Register your team to begin'}
                </p>
              </div>

              {!team && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="bg-neon-cyan/5 border border-neon-cyan/20 rounded-xl p-4 text-sm text-foreground/70"
                >
                  <p className="font-medium text-neon-cyan mb-2 flex items-center gap-2">
                    <Pin className="w-4 h-4" />
                    Multi-Team Station
                  </p>
                  <ul className="space-y-1 text-xs">
                    <li>• This station can register <strong>multiple teams</strong></li>
                    <li>• Each team gets a <strong>6-digit PIN code</strong></li>
                    <li>• Use PIN to access your team from any station</li>
                  </ul>
                </motion.div>
              )}

              {team ? (
                <div className="space-y-6">
                  <NeonCard variant="green" className="p-6 text-center">
                    <h2 className="text-2xl font-bold text-neon-green font-[family-name:var(--font-orbitron)] mb-2">
                      {team.name}
                    </h2>
                    <p className="text-foreground/50 text-sm">
                      {team.members.map((m) => m.name).join(', ')}
                    </p>
                    <div className="mt-4 text-3xl font-bold text-neon-cyan font-[family-name:var(--font-orbitron)]">
                      {team.total_score} pts
                    </div>
                  </NeonCard>

                  <div className="grid grid-cols-1 gap-3">
                    <NeonButton
                      variant="cyan"
                      size="lg"
                      className="w-full"
                      onClick={() => setState('game_select')}
                    >
                      <Play className="w-5 h-5" />
                      <span>Choose Game Type</span>
                    </NeonButton>

                    {eventSettings?.random_task_mode && (
                      <NeonButton
                        variant="green"
                        size="lg"
                        className="w-full"
                        onClick={() => {
                          setUseRandomMode(true);
                          setState('game_select');
                        }}
                      >
                        <Palette className="w-5 h-5" />
                        <span>Random Challenge</span>
                      </NeonButton>
                    )}

                    <NeonButton
                      variant="outline"
                      size="md"
                      className="w-full"
                      onClick={() => {
                        setTeam(null);
                        localStorage.removeItem('last_access_code');
                        setState('lobby');
                      }}
                    >
                      <Users className="w-5 h-5" />
                      <span>Switch Team</span>
                    </NeonButton>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <NeonButton
                    variant="cyan"
                    size="lg"
                    className="w-full"
                    onClick={() => setState('registration')}
                  >
                    <UserPlus className="w-5 h-5" />
                    <span>Register New Team</span>
                  </NeonButton>

                  <NeonButton
                    variant="outline"
                    size="lg"
                    className="w-full"
                    onClick={() => router.push('/team-access')}
                  >
                    <Lock className="w-5 h-5" />
                    <span>Access with PIN</span>
                  </NeonButton>
                </div>
              )}
            </motion.div>
          )}

          {state === 'registration' && (
            <motion.div
              key="registration"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <NeonCard variant="cyan" className="p-6 md:p-8">
                <RegistrationForm onSubmit={handleRegister} />
              </NeonCard>
            </motion.div>
          )}

          {state === 'game_select' && (
            <motion.div
              key="game_select"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              {useRandomMode ? (
                <RandomGameSelector
                  onSelect={handleRandomTaskSelect}
                  onBack={handleBackToLobby}
                  onHome={handleGoHome}
                />
              ) : settings.random_game_mode ? (
                <SpinWheel onResult={handleSpinResult} />
              ) : (
                <GameSelector onSelect={handleGameSelect} />
              )}
            </motion.div>
          )}

          {state === 'result' && session && (
            <motion.div
              key="result"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <ResultScreen
                session={session}
                task={currentTask || undefined}
                rank={3}
                onPlayAgain={handlePlayAgain}
                onGoHome={handleGoHome}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Access Code Modal */}
      <AccessCodeModal
        isOpen={showAccessCodeModal}
        accessCode={newAccessCode}
        teamName={team?.name || ''}
        onClose={() => {
          setShowAccessCodeModal(false);
          setState('game_select');
        }}
      />
    </main>
  );
}
