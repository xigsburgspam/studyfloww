import React, { useEffect, useState } from 'react';
import { useStudy } from '../context/StudyContext';
import { CheckCircle2, Clock, ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import confetti from 'canvas-confetti';

export const ActiveSession: React.FC = () => {
  const { chapters, activeSession, completeSession, isAdmin } = useStudy();
  const [timeLeft, setTimeLeft] = useState<number | null>(null);

  const currentChapter = chapters.find(c => c.status === 'current');
  const nextChapter = chapters.find(c => c.status === 'upcoming');

  useEffect(() => {
    let interval: NodeJS.Timeout;

    if (activeSession.isRunning && activeSession.endTime) {
      interval = setInterval(() => {
        const remaining = activeSession.endTime! - Date.now();
        if (remaining <= 0) {
          clearInterval(interval);
          setTimeLeft(0);
          
          // Trigger confetti
          confetti({
            particleCount: 150,
            spread: 70,
            origin: { y: 0.6 },
            colors: ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6']
          });

          if (isAdmin) {
            completeSession();
          }
          toast.success('Chapter completed! Great job!');
        } else {
          setTimeLeft(remaining);
        }
      }, 1000);
    } else if (activeSession.pausedRemainingTime !== null) {
      setTimeLeft(activeSession.pausedRemainingTime);
    } else {
      setTimeLeft(null);
    }

    return () => clearInterval(interval);
  }, [activeSession.isRunning, activeSession.endTime, activeSession.pausedRemainingTime, completeSession, isAdmin]);

  if (!currentChapter) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-gray-300 bg-gray-50 p-12 text-center dark:border-gray-800 dark:bg-gray-900/50">
        <CheckCircle2 size={48} className="mb-4 text-green-500 opacity-50" />
        <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100">All caught up!</h3>
        <p className="mt-2 text-gray-500 dark:text-gray-400">You have completed all your chapters. Add more to keep studying.</p>
      </div>
    );
  }

  const formatTime = (ms: number) => {
    const totalSeconds = Math.floor(ms / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  const displayTime = timeLeft !== null 
    ? formatTime(timeLeft) 
    : formatTime(currentChapter.durationMinutes * 60 * 1000);

  const progress = timeLeft !== null 
    ? 100 - (timeLeft / (currentChapter.durationMinutes * 60 * 1000)) * 100 
    : 0;

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="overflow-hidden rounded-3xl bg-white shadow-xl shadow-blue-900/5 ring-1 ring-gray-200 dark:bg-gray-950 dark:shadow-none dark:ring-gray-800"
    >
      <div className="relative p-8 sm:p-10">
        {/* Progress bar background */}
        <div 
          className="absolute bottom-0 left-0 h-1.5 bg-blue-600 transition-all duration-1000 ease-linear dark:bg-blue-500"
          style={{ width: `${progress}%` }}
        />
        
        <div className="flex flex-col items-center text-center">
          <span className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
            <span className="relative flex h-2 w-2">
              {activeSession.isRunning && (
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-blue-400 opacity-75"></span>
              )}
              <span className="relative inline-flex h-2 w-2 rounded-full bg-blue-500"></span>
            </span>
            Current Focus
          </span>
          
          <h2 className="mb-6 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl dark:text-gray-50">
            {currentChapter.title}
          </h2>

          <div className="mb-8 font-mono text-6xl font-light tracking-tighter text-gray-900 sm:text-7xl dark:text-gray-100">
            {displayTime}
          </div>
          
          {!activeSession.isRunning && timeLeft === null && (
            <p className="text-gray-500 dark:text-gray-400">Waiting for admin to start the session...</p>
          )}
          {!activeSession.isRunning && timeLeft !== null && (
            <p className="text-amber-600 dark:text-amber-500 font-medium">Session Paused</p>
          )}
        </div>
      </div>

      {nextChapter && (
        <div className="flex items-center justify-between border-t border-gray-100 bg-gray-50 px-8 py-4 dark:border-gray-800 dark:bg-gray-900/50">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-200 text-gray-500 dark:bg-gray-800 dark:text-gray-400">
              <ArrowRight size={16} />
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">Up Next</p>
              <p className="text-sm font-medium text-gray-900 dark:text-gray-200">{nextChapter.title}</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 text-sm font-medium text-gray-500 dark:text-gray-400">
            <Clock size={16} />
            <span>{nextChapter.durationMinutes}m</span>
          </div>
        </div>
      )}
    </motion.div>
  );
};
