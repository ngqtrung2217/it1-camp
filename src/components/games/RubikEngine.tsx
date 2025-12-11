'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Play,
  Pause,
  RotateCcw,
  Trophy,
  Clock,
  Target,
  Zap,
  Flame,
  Puzzle,
  Eye,
} from 'lucide-react';
import { NeonButton, NeonCard, BigTimer } from '@/components/ui';
import { cn, playSound } from '@/lib/utils';

// ================
// Types
// ================
interface RubikEngineProps {
  taskId: string;
  timeLimit: number; // in seconds
  targetTime?: number; // bonus time to beat
  onSubmit: (time: number, moves: number) => void;
  onTimeUp?: () => void;
}

interface PatternStep {
  color: string;
  position: number;
}

// ================
// Constants
// ================
const COLORS = [
  '#FF073A', // Red
  '#39FF14', // Green  
  '#00E5FF', // Cyan
  '#FFD700', // Yellow
  '#FF6B00', // Orange
  '#BF00FF', // Purple
];

const PATTERN_SIZE = 9; // 3x3 grid
const SEQUENCE_LENGTH = 5; // Start with 5 patterns

// ================
// Pattern Memory Game
// ================
export function RubikEngine({
  taskId,
  timeLimit,
  targetTime = 30,
  onSubmit,
  onTimeUp,
}: RubikEngineProps) {
  // Game state
  const [gameState, setGameState] = useState<'ready' | 'showing' | 'input' | 'complete'>('ready');
  const [pattern, setPattern] = useState<PatternStep[]>([]);
  const [userPattern, setUserPattern] = useState<number[]>([]);
  const [currentShowIndex, setCurrentShowIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [round, setRound] = useState(1);
  const [moves, setMoves] = useState(0);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [timeRemaining, setTimeRemaining] = useState(timeLimit);
  const [highlightedCell, setHighlightedCell] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null);
  const [streak, setStreak] = useState(0);

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const showTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Generate random pattern
  const generatePattern = useCallback((length: number) => {
    const newPattern: PatternStep[] = [];
    for (let i = 0; i < length; i++) {
      newPattern.push({
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        position: Math.floor(Math.random() * PATTERN_SIZE),
      });
    }
    return newPattern;
  }, []);

  // Start new round
  const startRound = useCallback(() => {
    const patternLength = SEQUENCE_LENGTH + Math.floor(round / 2);
    const newPattern = generatePattern(patternLength);
    setPattern(newPattern);
    setUserPattern([]);
    setCurrentShowIndex(0);
    setGameState('showing');
  }, [round, generatePattern]);

  // Show pattern animation
  useEffect(() => {
    if (gameState !== 'showing') return;

    if (currentShowIndex < pattern.length) {
      const step = pattern[currentShowIndex];
      setHighlightedCell(step.position);
      
      showTimeoutRef.current = setTimeout(() => {
        setHighlightedCell(null);
        setTimeout(() => {
          setCurrentShowIndex(prev => prev + 1);
        }, 200);
      }, 600);
    } else {
      // Done showing, switch to input mode
      setGameState('input');
    }

    return () => {
      if (showTimeoutRef.current) {
        clearTimeout(showTimeoutRef.current);
      }
    };
  }, [gameState, currentShowIndex, pattern]);

  // Start timer when game begins
  useEffect(() => {
    if (gameState === 'input' || gameState === 'showing') {
      timerRef.current = setInterval(() => {
        setElapsedTime(prev => prev + 0.1);
      }, 100);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    }

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [gameState]);

  // Handle time up
  useEffect(() => {
    if (timeRemaining <= 0 && onTimeUp) {
      setGameState('complete');
      onTimeUp();
    }
  }, [timeRemaining, onTimeUp]);

  // Handle cell click
  const handleCellClick = (position: number) => {
    if (gameState !== 'input') return;

    setMoves(prev => prev + 1);
    const newUserPattern = [...userPattern, position];
    setUserPattern(newUserPattern);
    
    // Flash the cell
    setHighlightedCell(position);
    setTimeout(() => setHighlightedCell(null), 150);

    // Check if correct
    const currentIndex = newUserPattern.length - 1;
    const isCorrect = pattern[currentIndex]?.position === position;

    if (!isCorrect) {
      // Wrong!
      setFeedback('wrong');
      playSound('error');
      setTimeout(() => {
        setFeedback(null);
        setStreak(0);
        // Reset round
        setUserPattern([]);
        startRound();
      }, 500);
      return;
    }

    // Correct!
    setFeedback('correct');
    playSound('success');
    setTimeout(() => setFeedback(null), 200);

    // Check if completed pattern
    if (newUserPattern.length === pattern.length) {
      // Calculate score
      const timeBonus = Math.max(0, Math.floor((targetTime - elapsedTime) * 10));
      const roundScore = pattern.length * 10 + timeBonus;
      const streakBonus = streak * 5;
      
      setScore(prev => prev + roundScore + streakBonus);
      setStreak(prev => prev + 1);
      setRound(prev => prev + 1);

      // Small delay then start next round
      setTimeout(() => {
        if (round < 10) {
          startRound();
        } else {
          // Game complete!
          setGameState('complete');
          onSubmit(elapsedTime, moves);
        }
      }, 1000);
    }
  };

  // Start game
  const handleStart = () => {
    setScore(0);
    setRound(1);
    setMoves(0);
    setElapsedTime(0);
    setStreak(0);
    startRound();
  };

  // Reset game
  const handleReset = () => {
    setGameState('ready');
    setScore(0);
    setRound(1);
    setMoves(0);
    setElapsedTime(0);
    setStreak(0);
    setPattern([]);
    setUserPattern([]);
  };

  // Submit final score
  const handleSubmit = () => {
    onSubmit(elapsedTime, moves);
  };

  return (
    <div className="h-full flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-neon-yellow font-[family-name:var(--font-orbitron)]">
            Pattern Memory
          </h2>
          <p className="text-sm text-foreground/60 mt-1">
            Remember and repeat the pattern!
          </p>
        </div>
        
        <BigTimer
          initialTime={timeLimit}
          onTimeChange={setTimeRemaining}
          autoStart={gameState !== 'ready'}
          className="scale-75"
        />
      </div>

      {/* Stats bar */}
      <div className="grid grid-cols-4 gap-4">
        <NeonCard className="p-3 text-center">
          <div className="text-xs text-foreground/50 mb-1">Round</div>
          <div className="text-2xl font-bold text-neon-cyan">{round}/10</div>
        </NeonCard>
        <NeonCard className="p-3 text-center">
          <div className="text-xs text-foreground/50 mb-1">Score</div>
          <div className="text-2xl font-bold text-neon-green">{score}</div>
        </NeonCard>
        <NeonCard className="p-3 text-center">
          <div className="text-xs text-foreground/50 mb-1">Streak</div>
          <div className="text-2xl font-bold text-neon-yellow flex items-center gap-1">
            {streak}
            <Flame className="w-6 h-6" />
          </div>
        </NeonCard>
        <NeonCard className="p-3 text-center">
          <div className="text-xs text-foreground/50 mb-1">Time</div>
          <div className="text-2xl font-bold text-neon-purple">{elapsedTime.toFixed(1)}s</div>
        </NeonCard>
      </div>

      {/* Game area */}
      <div className="flex-1 flex items-center justify-center">
        {gameState === 'ready' && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center"
          >
            <Puzzle className="w-16 h-16 text-neon-purple mb-6" />
            <h3 className="text-2xl font-bold text-neon-yellow mb-4">
              Pattern Memory Challenge
            </h3>
            <p className="text-foreground/60 mb-8 max-w-md">
              Watch the pattern carefully, then repeat it by clicking the cells in the same order.
              Complete 10 rounds to win!
            </p>
            <NeonButton variant="primary" size="lg" onClick={handleStart}>
              <Play className="w-5 h-5 mr-2" />
              Start Game
            </NeonButton>
          </motion.div>
        )}

        {gameState === 'complete' && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center"
          >
            <Trophy className="w-16 h-16 text-neon-yellow mb-6" />
            <h3 className="text-2xl font-bold text-neon-green mb-4">
              Challenge Complete!
            </h3>
            <div className="grid grid-cols-2 gap-4 mb-8 max-w-sm mx-auto">
              <NeonCard variant="green" className="p-4">
                <Trophy className="w-8 h-8 text-neon-green mx-auto mb-2" />
                <div className="text-3xl font-bold">{score}</div>
                <div className="text-xs text-foreground/50">Final Score</div>
              </NeonCard>
              <NeonCard variant="cyan" className="p-4">
                <Clock className="w-8 h-8 text-neon-cyan mx-auto mb-2" />
                <div className="text-3xl font-bold">{elapsedTime.toFixed(1)}s</div>
                <div className="text-xs text-foreground/50">Total Time</div>
              </NeonCard>
            </div>
            <div className="flex gap-4 justify-center">
              <NeonButton variant="secondary" onClick={handleReset}>
                <RotateCcw className="w-4 h-4 mr-2" />
                Play Again
              </NeonButton>
              <NeonButton variant="primary" onClick={handleSubmit}>
                <Trophy className="w-4 h-4 mr-2" />
                Submit Score
              </NeonButton>
            </div>
          </motion.div>
        )}

        {(gameState === 'showing' || gameState === 'input') && (
          <div className="flex flex-col items-center gap-6">
            {/* Status message */}
            <AnimatePresence mode="wait">
              <motion.div
                key={gameState}
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                className={cn(
                  'text-xl font-bold px-6 py-2 rounded-full',
                  gameState === 'showing'
                    ? 'bg-neon-cyan/20 text-neon-cyan'
                    : 'bg-neon-green/20 text-neon-green'
                )}
              >
                {gameState === 'showing' ? (
                  <span className="flex items-center gap-2">
                    <Eye className="w-5 h-5" />
                    Watch carefully!
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <Target className="w-5 h-5" />
                    Your turn!
                  </span>
                )}
              </motion.div>
            </AnimatePresence>

            {/* Progress indicator */}
            {gameState === 'input' && (
              <div className="flex gap-1">
                {pattern.map((_, i) => (
                  <div
                    key={i}
                    className={cn(
                      'w-3 h-3 rounded-full transition-colors',
                      i < userPattern.length
                        ? 'bg-neon-green'
                        : 'bg-foreground/20'
                    )}
                  />
                ))}
              </div>
            )}

            {/* Grid */}
            <motion.div
              className={cn(
                'grid grid-cols-3 gap-3 p-6 rounded-2xl transition-colors',
                feedback === 'correct' && 'bg-neon-green/10',
                feedback === 'wrong' && 'bg-neon-red/10'
              )}
            >
              {Array.from({ length: PATTERN_SIZE }).map((_, index) => {
                const isHighlighted = highlightedCell === index;
                const patternStep = pattern.find(
                  (p, i) => p.position === index && i === currentShowIndex - 1
                );
                const showColor = isHighlighted && gameState === 'showing' 
                  ? pattern[currentShowIndex]?.color 
                  : undefined;

                return (
                  <motion.button
                    key={index}
                    onClick={() => handleCellClick(index)}
                    disabled={gameState !== 'input'}
                    className={cn(
                      'w-24 h-24 rounded-xl border-2 transition-all',
                      'disabled:cursor-not-allowed',
                      isHighlighted
                        ? 'scale-95 border-white'
                        : 'border-border/50 hover:border-neon-cyan/50'
                    )}
                    style={{
                      backgroundColor: showColor || '#1a1a1a',
                      boxShadow: isHighlighted
                        ? `0 0 30px ${showColor || '#00E5FF'}`
                        : 'none',
                    }}
                    whileHover={gameState === 'input' ? { scale: 1.05 } : {}}
                    whileTap={gameState === 'input' ? { scale: 0.95 } : {}}
                  />
                );
              })}
            </motion.div>

            {/* Feedback indicator */}
            <AnimatePresence>
              {feedback && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.5 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.5 }}
                  className={cn(
                    'text-4xl',
                    feedback === 'correct' ? 'text-neon-green' : 'text-neon-red'
                  )}
                >
                  {feedback === 'correct' ? '✓' : '✗'}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
}

export default RubikEngine;
