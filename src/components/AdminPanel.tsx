import React, { useState } from 'react';
import { useStudy, Chapter } from '../context/StudyContext';
import { DragDropContext, Droppable, Draggable, DropResult } from '@hello-pangea/dnd';
import { GripVertical, Plus, Trash2, Edit2, X, Save, Play, Pause, Square } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

export const AdminPanel: React.FC = () => {
  const { 
    chapters, 
    addChapter, 
    updateChapter, 
    deleteChapter, 
    reorderChapters, 
    isAdmin,
    activeSession,
    startSession,
    pauseSession,
    resumeSession,
    stopSession
  } = useStudy();
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  if (!isAdmin) return null;

  const onDragEnd = (result: DropResult) => {
    if (!result.destination) return;
    reorderChapters(result.source.index, result.destination.index);
  };

  const currentChapter = chapters.find(c => c.status === 'current');

  return (
    <motion.div 
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      className="mt-12 overflow-hidden rounded-3xl border border-purple-200 bg-purple-50/50 p-6 dark:border-purple-900/30 dark:bg-purple-900/10"
    >
      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-2xl font-bold tracking-tight text-purple-900 dark:text-purple-100">Admin Panel</h2>
        <button
          onClick={() => setIsAdding(true)}
          className="flex items-center gap-2 rounded-full bg-purple-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-purple-700"
        >
          <Plus size={16} />
          Add Chapter
        </button>
      </div>

      {currentChapter && (
        <div className="mb-8 rounded-2xl border border-blue-200 bg-blue-50 p-6 dark:border-blue-900/30 dark:bg-blue-900/10">
          <h3 className="mb-4 text-lg font-semibold text-blue-900 dark:text-blue-100">Timer Controls</h3>
          <div className="flex items-center gap-4">
            {!activeSession.isRunning && activeSession.pausedRemainingTime === null ? (
              <button
                onClick={() => startSession(currentChapter.id)}
                className="flex items-center gap-2 rounded-full bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-md transition-all hover:bg-blue-700 active:scale-95"
              >
                <Play size={20} fill="currentColor" />
                Start Session
              </button>
            ) : (
              <>
                {activeSession.isRunning ? (
                  <button
                    onClick={pauseSession}
                    className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-700 transition-all hover:bg-amber-200 active:scale-95 dark:bg-amber-900/30 dark:text-amber-500"
                    aria-label="Pause"
                  >
                    <Pause size={20} fill="currentColor" />
                  </button>
                ) : (
                  <button
                    onClick={resumeSession}
                    className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-100 text-blue-700 transition-all hover:bg-blue-200 active:scale-95 dark:bg-blue-900/30 dark:text-blue-500"
                    aria-label="Resume"
                  >
                    <Play size={20} fill="currentColor" />
                  </button>
                )}
                <button
                  onClick={stopSession}
                  className="flex h-12 w-12 items-center justify-center rounded-full bg-gray-200 text-gray-600 transition-all hover:bg-gray-300 active:scale-95 dark:bg-gray-800 dark:text-gray-400"
                  aria-label="Stop"
                >
                  <Square size={18} fill="currentColor" />
                </button>
              </>
            )}
          </div>
        </div>
      )}

      <AnimatePresence>
        {isAdding && (
          <ChapterForm 
            onSubmit={(data) => {
              addChapter(data);
              setIsAdding(false);
            }}
            onCancel={() => setIsAdding(false)}
          />
        )}
      </AnimatePresence>

      <DragDropContext onDragEnd={onDragEnd}>
        <Droppable droppableId="chapters">
          {(provided) => (
            <div 
              {...provided.droppableProps} 
              ref={provided.innerRef}
              className="mt-6 space-y-3"
            >
              {chapters.map((chapter, index) => (
                // @ts-ignore - key is a valid React prop
                <Draggable key={chapter.id} draggableId={chapter.id} index={index}>
                  {(provided, snapshot) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.draggableProps}
                      className={cn(
                        "flex items-center gap-4 rounded-xl border border-gray-200 bg-white p-4 shadow-sm transition-shadow dark:border-gray-800 dark:bg-gray-950",
                        snapshot.isDragging && "shadow-lg ring-2 ring-purple-500"
                      )}
                    >
                      <div 
                        {...provided.dragHandleProps}
                        className="cursor-grab text-gray-400 hover:text-gray-600 active:cursor-grabbing dark:text-gray-600 dark:hover:text-gray-400"
                      >
                        <GripVertical size={20} />
                      </div>
                      
                      {editingId === chapter.id ? (
                        <ChapterForm 
                          initialData={chapter}
                          onSubmit={(data) => {
                            updateChapter(chapter.id, data);
                            setEditingId(null);
                          }}
                          onCancel={() => setEditingId(null)}
                          isEditing
                        />
                      ) : (
                        <div className="flex flex-1 items-center justify-between">
                          <div>
                            <h4 className="font-semibold text-gray-900 dark:text-gray-100">{chapter.title}</h4>
                            <div className="flex items-center gap-4 text-sm text-gray-500 dark:text-gray-400">
                              <span>{chapter.durationMinutes} mins</span>
                              {chapter.videoUrl && <span className="truncate text-blue-500">{chapter.videoUrl}</span>}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => setEditingId(chapter.id)}
                              className="rounded-lg p-2 text-gray-400 transition-colors hover:bg-gray-100 hover:text-blue-600 dark:hover:bg-gray-800"
                            >
                              <Edit2 size={18} />
                            </button>
                            <button
                              onClick={() => deleteChapter(chapter.id)}
                              className="rounded-lg p-2 text-gray-400 transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/20"
                            >
                              <Trash2 size={18} />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </Draggable>
              ))}
              {provided.placeholder}
            </div>
          )}
        </Droppable>
      </DragDropContext>
    </motion.div>
  );
};

interface ChapterFormProps {
  initialData?: Partial<Chapter>;
  onSubmit: (data: Omit<Chapter, 'id' | 'status' | 'order'>) => void;
  onCancel: () => void;
  isEditing?: boolean;
}

const ChapterForm: React.FC<ChapterFormProps> = ({ initialData, onSubmit, onCancel, isEditing }) => {
  const [title, setTitle] = useState(initialData?.title || '');
  const [durationMinutes, setDurationMinutes] = useState(initialData?.durationMinutes?.toString() || '30');
  const [videoUrl, setVideoUrl] = useState(initialData?.videoUrl || '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !durationMinutes) return;
    
    onSubmit({
      title,
      durationMinutes: parseInt(durationMinutes, 10),
      videoUrl
    });
  };

  return (
    <motion.form 
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      onSubmit={handleSubmit}
      className={cn(
        "flex w-full flex-col gap-4",
        !isEditing && "mb-6 rounded-xl border border-purple-200 bg-white p-5 shadow-sm dark:border-purple-900/50 dark:bg-gray-950"
      )}
    >
      <div className="grid gap-4 sm:grid-cols-12">
        <div className="sm:col-span-6">
          <label className="mb-1 block text-xs font-medium text-gray-500 dark:text-gray-400">Chapter Title</label>
          <input
            type="text"
            value={title}
            onChange={e => setTitle(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-purple-500 focus:outline-none focus:ring-1 focus:ring-purple-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
            placeholder="e.g., React Basics"
            required
            autoFocus
          />
        </div>
        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-medium text-gray-500 dark:text-gray-400">Duration (min)</label>
          <input
            type="number"
            value={durationMinutes}
            onChange={e => setDurationMinutes(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-purple-500 focus:outline-none focus:ring-1 focus:ring-purple-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
            min="1"
            required
          />
        </div>
        <div className="sm:col-span-4">
          <label className="mb-1 block text-xs font-medium text-gray-500 dark:text-gray-400">Video URL (Optional)</label>
          <input
            type="url"
            value={videoUrl}
            onChange={e => setVideoUrl(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-purple-500 focus:outline-none focus:ring-1 focus:ring-purple-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
            placeholder="https://..."
          />
        </div>
      </div>
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"
        >
          <X size={16} />
          Cancel
        </button>
        <button
          type="submit"
          className="flex items-center gap-1.5 rounded-lg bg-purple-600 px-4 py-2 text-sm font-medium text-white hover:bg-purple-700"
        >
          <Save size={16} />
          Save
        </button>
      </div>
    </motion.form>
  );
};
