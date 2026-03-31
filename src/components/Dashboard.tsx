import React, { useState } from 'react';
import { ActiveSession } from './ActiveSession';
import { ChapterList } from './ChapterList';
import { AdminPanel } from './AdminPanel';
import { useStudy } from '../context/StudyContext';
import { motion } from 'motion/react';
import { RotateCcw, Flame, Clock } from 'lucide-react';

export const Dashboard: React.FC = () => {
  const { resetProgress, chapters, isAdmin, stats } = useStudy();
  const [showConfirm, setShowConfirm] = useState(false);

  const handleReset = () => {
    resetProgress();
    setShowConfirm(false);
  };

  const totalStudyMinutes = chapters
    .filter(c => c.status === 'completed')
    .reduce((total, c) => total + c.durationMinutes, 0);

  const formatTotalTime = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) return `${hours}h ${mins}m`;
    return `${mins}m`;
  };

  return (
    <main className="container mx-auto max-w-4xl px-4 py-8 pb-24 sm:py-12">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end"
      >
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl dark:text-gray-50">
            Your Study Journey
          </h1>
          <div className="mt-4 flex items-center gap-4">
            <div className="flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1 text-sm font-medium text-orange-600 dark:bg-orange-900/20 dark:text-orange-400">
              <Flame size={16} className={stats.streak > 0 ? "fill-orange-500 text-orange-500" : ""} />
              {stats.streak} Day Streak
            </div>
            <div className="flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-sm font-medium text-blue-600 dark:bg-blue-900/20 dark:text-blue-400">
              <Clock size={16} />
              {formatTotalTime(totalStudyMinutes)} Studied
            </div>
          </div>
        </div>
        
        {isAdmin && chapters.some(c => c.status === 'completed') && (
          <div className="relative">
            {showConfirm ? (
              <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-1 dark:border-red-900/30 dark:bg-red-900/20">
                <button
                  onClick={handleReset}
                  className="rounded px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-100 dark:text-red-400 dark:hover:bg-red-900/50"
                >
                  Confirm Reset
                </button>
                <button
                  onClick={() => setShowConfirm(false)}
                  className="rounded px-3 py-1.5 text-sm font-medium text-gray-600 hover:bg-gray-200 dark:text-gray-400 dark:hover:bg-gray-800"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                onClick={() => setShowConfirm(true)}
                className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-600 shadow-sm transition-colors hover:bg-gray-50 hover:text-red-600 active:scale-95 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-400 dark:hover:bg-gray-900 dark:hover:text-red-500"
              >
                <RotateCcw size={16} />
                Reset Progress
              </button>
            )}
          </div>
        )}
      </motion.div>

      <ActiveSession />
      <AdminPanel />
      <ChapterList />
    </main>
  );
};
