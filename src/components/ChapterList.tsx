import React from 'react';
import { useStudy, Chapter } from '../context/StudyContext';
import { CheckCircle2, Circle, PlayCircle, ExternalLink, Clock } from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';
import confetti from 'canvas-confetti';

export const ChapterList: React.FC = () => {
  const { chapters, markChapterCompleted, startSession, isAdmin, activeSession } = useStudy();

  const completedCount = chapters.filter(c => c.status === 'completed').length;
  const totalCount = chapters.length;
  const progressPercentage = totalCount === 0 ? 0 : Math.round((completedCount / totalCount) * 100);

  const handleComplete = (id: string, isCompleted: boolean) => {
    if (isCompleted) return;
    markChapterCompleted(id);
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6']
    });
  };

  return (
    <div className="mt-12">
      <div className="mb-6">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xl font-bold tracking-tight text-gray-900 dark:text-gray-50">Course Content</h3>
          <span className="text-sm font-medium text-gray-500 dark:text-gray-400">
            {completedCount} of {totalCount} completed ({progressPercentage}%)
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
          <motion.div 
            className="h-full bg-blue-500"
            initial={{ width: 0 }}
            animate={{ width: `${progressPercentage}%` }}
            transition={{ duration: 0.5, ease: "easeOut" }}
          />
        </div>
      </div>

      <div className="space-y-3">
        {chapters.map((chapter, index) => (
          <ChapterItem 
            key={chapter.id} 
            chapter={chapter} 
            index={index}
            onComplete={() => handleComplete(chapter.id, chapter.status === 'completed')}
            onStart={() => startSession(chapter.id)}
            isAdmin={isAdmin}
            activeSession={activeSession}
          />
        ))}
      </div>
    </div>
  );
};

interface ChapterItemProps {
  chapter: Chapter;
  index: number;
  onComplete: () => void;
  onStart: () => void;
  isAdmin: boolean;
  activeSession: any;
}

const ChapterItem: React.FC<ChapterItemProps> = ({ chapter, index, onComplete, onStart, isAdmin, activeSession }) => {
  const isCompleted = chapter.status === 'completed';
  const isCurrent = chapter.status === 'current';
  const isUpcoming = chapter.status === 'upcoming';

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      className={cn(
        "group relative flex items-center justify-between overflow-hidden rounded-2xl border p-4 transition-all hover:shadow-md",
        isCompleted && "border-green-200 bg-green-50/50 dark:border-green-900/30 dark:bg-green-900/10",
        isCurrent && "border-blue-200 bg-white shadow-sm ring-1 ring-blue-100 dark:border-blue-800 dark:bg-gray-900 dark:ring-blue-900/50",
        isUpcoming && "border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-950"
      )}
    >
      <div className="flex items-center gap-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full">
          {isCompleted ? (
            <CheckCircle2 size={28} className="text-green-500" />
          ) : isCurrent ? (
            <div className="flex h-full w-full items-center justify-center rounded-full border-2 border-blue-500 bg-blue-50 text-blue-600 dark:bg-blue-900/20">
              <span className="text-sm font-bold">{index + 1}</span>
            </div>
          ) : (
            <div className="flex h-full w-full items-center justify-center rounded-full border-2 border-gray-200 bg-gray-50 text-gray-400 dark:border-gray-800 dark:bg-gray-900">
              <span className="text-sm font-medium">{index + 1}</span>
            </div>
          )}
        </div>

        <div>
          <h4 className={cn(
            "text-base font-semibold transition-colors",
            isCompleted ? "text-green-800 dark:text-green-400" : "text-gray-900 dark:text-gray-100"
          )}>
            {index + 1}. {chapter.title}
          </h4>
          <div className="mt-1 flex items-center gap-3 text-sm">
            <span className={cn(
              "flex items-center gap-1 font-medium",
              isCompleted ? "text-green-600 dark:text-green-500" : "text-gray-500 dark:text-gray-400"
            )}>
              <Clock size={14} />
              {chapter.durationMinutes} min
            </span>
            
            {chapter.videoUrl && (
              <a 
                href={chapter.videoUrl} 
                target="_blank" 
                rel="noopener noreferrer"
                className="flex items-center gap-1 font-medium text-blue-600 hover:text-blue-700 hover:underline dark:text-blue-400"
                onClick={e => e.stopPropagation()}
              >
                <ExternalLink size={14} />
                Watch Video
              </a>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 opacity-0 transition-opacity group-hover:opacity-100">
        {isAdmin && !isCompleted && (
          <>
            <button
              onClick={onStart}
              disabled={activeSession.isRunning}
              className={cn(
                "flex items-center gap-1 rounded-full px-4 py-2 text-sm font-semibold transition-colors",
                activeSession.isRunning 
                  ? "bg-gray-100 text-gray-400 cursor-not-allowed dark:bg-gray-800 dark:text-gray-500"
                  : "bg-blue-50 text-blue-700 hover:bg-blue-100 active:scale-95 dark:bg-blue-900/30 dark:text-blue-400"
              )}
            >
              <PlayCircle size={16} />
              Run
            </button>
            <button
              onClick={onComplete}
              className="rounded-full bg-green-50 px-4 py-2 text-sm font-semibold text-green-700 transition-colors hover:bg-green-100 active:scale-95 dark:bg-green-900/30 dark:text-green-400"
            >
              Complete
            </button>
          </>
        )}
      </div>
    </motion.div>
  );
};
