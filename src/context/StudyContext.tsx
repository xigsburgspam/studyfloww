import React, { createContext, useContext, useEffect, useState } from 'react';
import { format, isSameDay, subDays } from 'date-fns';
import { db } from '../firebase';
import { collection, doc, onSnapshot, setDoc, updateDoc, deleteDoc, writeBatch, getDoc } from 'firebase/firestore';

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  // Since we removed Firebase Auth, authInfo is mostly empty
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: undefined,
      email: undefined,
      emailVerified: undefined,
      isAnonymous: undefined,
      tenantId: undefined,
      providerInfo: []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export type ChapterStatus = 'upcoming' | 'current' | 'completed';

export interface Chapter {
  id: string;
  title: string;
  durationMinutes: number;
  videoUrl: string;
  status: ChapterStatus;
  order: number;
}

export interface Stats {
  streak: number;
  lastStudyDate: string | null;
  completedToday: number;
}

export interface ActiveSession {
  chapterId: string | null;
  isRunning: boolean;
  endTime: number | null;
  pausedRemainingTime: number | null;
}

interface StudyContextType {
  chapters: Chapter[];
  activeSession: ActiveSession;
  stats: Stats;
  isAdmin: boolean;
  
  // Actions
  loginAdmin: (password: string) => boolean;
  logoutAdmin: () => void;
  addChapter: (chapter: Omit<Chapter, 'id' | 'status' | 'order'>) => void;
  updateChapter: (id: string, chapter: Partial<Chapter>) => void;
  deleteChapter: (id: string) => void;
  reorderChapters: (startIndex: number, endIndex: number) => void;
  markChapterCompleted: (id: string) => void;
  
  startSession: (chapterId: string) => void;
  pauseSession: () => void;
  resumeSession: () => void;
  stopSession: () => void;
  completeSession: () => void;
  
  resetProgress: () => void;
}

const defaultStats: Stats = {
  streak: 0,
  lastStudyDate: null,
  completedToday: 0,
};

const defaultSession: ActiveSession = {
  chapterId: null,
  isRunning: false,
  endTime: null,
  pausedRemainingTime: null,
};

const StudyContext = createContext<StudyContextType | undefined>(undefined);

export const StudyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [activeSession, setActiveSession] = useState<ActiveSession>(defaultSession);
  const [stats, setStats] = useState<Stats>(defaultStats);
  const [isAdmin, setIsAdmin] = useState(() => {
    return localStorage.getItem('study_admin') === 'true';
  });

  const loginAdmin = (password: string) => {
    if (password === 'admin@stan00') {
      setIsAdmin(true);
      localStorage.setItem('study_admin', 'true');
      return true;
    }
    return false;
  };

  const logoutAdmin = () => {
    setIsAdmin(false);
    localStorage.removeItem('study_admin');
  };

  // Listen to Firestore
  useEffect(() => {
    const unsubChapters = onSnapshot(collection(db, 'chapters'), (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Chapter));
      data.sort((a, b) => a.order - b.order);
      setChapters(data);
    }, (error) => handleFirestoreError(error, OperationType.GET, 'chapters'));

    const unsubSession = onSnapshot(doc(db, 'state', 'session'), (docSnap) => {
      if (docSnap.exists()) {
        setActiveSession(docSnap.data() as ActiveSession);
      }
    }, (error) => handleFirestoreError(error, OperationType.GET, 'state/session'));

    const unsubStats = onSnapshot(doc(db, 'state', 'stats'), (docSnap) => {
      if (docSnap.exists()) {
        const s = docSnap.data() as Stats;
        setStats(s);
        
        // Check streak on load
        const todayStr = format(new Date(), 'yyyy-MM-dd');
        if (s.lastStudyDate) {
          const lastDate = new Date(s.lastStudyDate);
          if (!isSameDay(lastDate, new Date())) {
            const yesterday = subDays(new Date(), 1);
            if (!isSameDay(lastDate, yesterday)) {
              updateDoc(doc(db, 'state', 'stats'), { streak: 0, completedToday: 0 }).catch(e => handleFirestoreError(e, OperationType.UPDATE, 'state/stats'));
            } else {
              updateDoc(doc(db, 'state', 'stats'), { completedToday: 0 }).catch(e => handleFirestoreError(e, OperationType.UPDATE, 'state/stats'));
            }
          }
        }
      } else {
        // Initialize stats if not exists
        if (isAdmin) {
          setDoc(doc(db, 'state', 'stats'), defaultStats).catch(e => handleFirestoreError(e, OperationType.CREATE, 'state/stats'));
        }
      }
    }, (error) => handleFirestoreError(error, OperationType.GET, 'state/stats'));

    // Initialize session if not exists
    if (isAdmin) {
      getDoc(doc(db, 'state', 'session')).then(snap => {
        if (!snap.exists()) {
          setDoc(doc(db, 'state', 'session'), defaultSession).catch(e => handleFirestoreError(e, OperationType.CREATE, 'state/session'));
        }
      }).catch(e => handleFirestoreError(e, OperationType.GET, 'state/session'));
    }

    return () => {
      unsubChapters();
      unsubSession();
      unsubStats();
    };
  }, [isAdmin]);

  // Handle background session completion
  useEffect(() => {
    if (isAdmin && activeSession.isRunning) {
      if (activeSession.endTime) {
        const now = Date.now();
        if (now >= activeSession.endTime) {
          completeSession();
          return;
        }
      }
      
      if (activeSession.chapterId) {
        const chapter = chapters.find(c => c.id === activeSession.chapterId);
        if (chapter && chapter.status === 'completed') {
          stopSession();
        }
      }
    }
  }, [activeSession.isRunning, activeSession.endTime, activeSession.chapterId, chapters, isAdmin]);

  const addChapter = async (chapter: Omit<Chapter, 'id' | 'status' | 'order'>) => {
    if (!isAdmin) return;
    const newDoc = doc(collection(db, 'chapters'));
    try {
      await setDoc(newDoc, {
        ...chapter,
        status: chapters.length === 0 ? 'current' : 'upcoming',
        order: chapters.length,
      });
    } catch (e) {
      handleFirestoreError(e, OperationType.CREATE, 'chapters');
    }
  };

  const updateChapter = async (id: string, updates: Partial<Chapter>) => {
    if (!isAdmin) return;
    try {
      await updateDoc(doc(db, 'chapters', id), updates);
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `chapters/${id}`);
    }
  };

  const deleteChapter = async (id: string) => {
    if (!isAdmin) return;
    const batch = writeBatch(db);
    batch.delete(doc(db, 'chapters', id));
    
    const filtered = chapters.filter(c => c.id !== id);
    let hasCurrent = false;
    filtered.forEach((c, i) => {
      let status = c.status;
      if (status === 'current') hasCurrent = true;
      if (!hasCurrent && status === 'upcoming') {
        status = 'current';
        hasCurrent = true;
      }
      batch.update(doc(db, 'chapters', c.id), { order: i, status });
    });
    
    try {
      await batch.commit();
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, 'chapters');
    }
    if (activeSession.chapterId === id) {
      stopSession();
    }
  };

  const reorderChapters = async (startIndex: number, endIndex: number) => {
    if (!isAdmin) return;
    const result = [...chapters];
    const [removed] = result.splice(startIndex, 1);
    if (removed) {
      result.splice(endIndex, 0, removed);
    }
    
    const batch = writeBatch(db);
    result.forEach((c, i) => {
      if (c) {
        batch.update(doc(db, 'chapters', c.id), { order: i });
      }
    });
    try {
      await batch.commit();
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, 'chapters');
    }
  };

  const updateStatsOnCompletion = async () => {
    const todayStr = format(new Date(), 'yyyy-MM-dd');
    const isNewDay = stats.lastStudyDate !== todayStr;
    try {
      await updateDoc(doc(db, 'state', 'stats'), {
        streak: isNewDay ? stats.streak + 1 : stats.streak,
        lastStudyDate: todayStr,
        completedToday: (isNewDay ? 0 : stats.completedToday) + 1,
      });
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, 'state/stats');
    }
  };

  const markChapterCompleted = async (id: string) => {
    const chapter = chapters.find(c => c.id === id);
    if (!chapter) return;

    const batch = writeBatch(db);
    batch.update(doc(db, 'chapters', id), { status: 'completed' });

    // If it was the current chapter, we need to make the next one current
    // But ONLY the admin can change other chapters' statuses.
    // The prompt says "if he completes an upcoming chapter, it wont come to his auto upcoming current focus bar"
    if (chapter.status === 'current' && isAdmin) {
      const nextUpcoming = chapters.find(c => c.id !== id && c.status === 'upcoming');
      if (nextUpcoming) {
        batch.update(doc(db, 'chapters', nextUpcoming.id), { status: 'current' });
      }
    }

    try {
      await batch.commit();
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, 'chapters');
    }
    await updateStatsOnCompletion();
    
    if (activeSession.chapterId === id && isAdmin) {
      stopSession();
    }
  };

  const startSession = async (chapterId: string) => {
    if (!isAdmin) return;
    const chapter = chapters.find(c => c.id === chapterId);
    if (!chapter) return;
    
    if (chapter.status === 'upcoming') {
      const batch = writeBatch(db);
      // Demote current
      const curr = chapters.find(c => c.status === 'current');
      if (curr) batch.update(doc(db, 'chapters', curr.id), { status: 'upcoming' });
      // Promote new
      batch.update(doc(db, 'chapters', chapterId), { status: 'current' });
      try {
        await batch.commit();
      } catch (e) {
        handleFirestoreError(e, OperationType.WRITE, 'chapters');
      }
    }

    try {
      await setDoc(doc(db, 'state', 'session'), {
        chapterId,
        isRunning: true,
        endTime: Date.now() + chapter.durationMinutes * 60 * 1000,
        pausedRemainingTime: null,
      });
    } catch (e) {
      handleFirestoreError(e, OperationType.CREATE, 'state/session');
    }
  };

  const pauseSession = async () => {
    if (!isAdmin || !activeSession.isRunning || !activeSession.endTime) return;
    const remaining = activeSession.endTime - Date.now();
    try {
      await updateDoc(doc(db, 'state', 'session'), {
        isRunning: false,
        endTime: null,
        pausedRemainingTime: remaining > 0 ? remaining : 0,
      });
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, 'state/session');
    }
  };

  const resumeSession = async () => {
    if (!isAdmin || activeSession.isRunning || activeSession.pausedRemainingTime === null) return;
    try {
      await updateDoc(doc(db, 'state', 'session'), {
        isRunning: true,
        endTime: Date.now() + activeSession.pausedRemainingTime,
        pausedRemainingTime: null,
      });
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, 'state/session');
    }
  };

  const stopSession = async () => {
    if (!isAdmin) return;
    try {
      await setDoc(doc(db, 'state', 'session'), defaultSession);
    } catch (e) {
      handleFirestoreError(e, OperationType.CREATE, 'state/session');
    }
  };

  const completeSession = async () => {
    if (!isAdmin) return;
    if (activeSession.chapterId) {
      await markChapterCompleted(activeSession.chapterId);
    }
    await stopSession();
  };

  const resetProgress = async () => {
    if (!isAdmin) return;
    const batch = writeBatch(db);
    chapters.forEach((c, i) => {
      batch.update(doc(db, 'chapters', c.id), { status: i === 0 ? 'current' : 'upcoming' });
    });
    try {
      await batch.commit();
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, 'chapters');
    }
    try {
      await setDoc(doc(db, 'state', 'stats'), defaultStats);
    } catch (e) {
      handleFirestoreError(e, OperationType.CREATE, 'state/stats');
    }
    await stopSession();
  };

  return (
    <StudyContext.Provider value={{
      chapters, activeSession, stats, isAdmin,
      loginAdmin, logoutAdmin,
      addChapter, updateChapter, deleteChapter, reorderChapters, markChapterCompleted,
      startSession, pauseSession, resumeSession, stopSession, completeSession,
      resetProgress
    }}>
      {children}
    </StudyContext.Provider>
  );
};

export const useStudy = () => {
  const context = useContext(StudyContext);
  if (!context) throw new Error('useStudy must be used within a StudyProvider');
  return context;
};
