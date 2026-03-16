import React, { createContext, useContext, useState, useRef, useEffect, useCallback } from 'react';
import { useUser } from '@clerk/clerk-react';
import { format } from 'date-fns';
import { createSession, fetchSessionsByDate, fetchDayState, upsertDayState } from '@/lib/apis/forestApi';
import type { FocusSessionDTO, DayStateDTO } from '@/lib/apis/forestApi';
import { toast } from 'sonner';

type Mode = 'timer' | 'stopwatch';
type TimerState = 'idle' | 'running' | 'paused';
type DayMode = 'normal' | 'merk';

function getToday() {
  return format(new Date(), 'yyyy-MM-dd');
}

function formatTime(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  if (h > 0) return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

interface ForestTimerContextType {
  mode: Mode;
  setMode: (m: Mode) => void;
  timerState: TimerState;
  selectedMinutes: number;
  setSelectedMinutes: (m: number) => void;
  elapsed: number;
  treeType: 'pine' | 'sakura';
  setTreeType: (t: 'pine' | 'sakura') => void;
  tag: string;
  setTag: (t: string) => void;
  dayMode: DayMode;
  setDayModeAndPersist: (m: DayMode) => void;
  currentDateLabel: string;
  todaySessions: FocusSessionDTO[];
  todayTotal: number;
  handleStart: () => void;
  handlePause: () => void;
  handleResume: () => void;
  handleStop: () => void;
  handleEndDay: () => Promise<void>;
  refreshSessions: () => Promise<void>;
}

const ForestTimerContext = createContext<ForestTimerContextType | null>(null);

// Celebration sound using Web Audio API
function playCelebrationSound() {
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.3, ctx.currentTime + i * 0.15);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.15 + 0.4);
      osc.start(ctx.currentTime + i * 0.15);
      osc.stop(ctx.currentTime + i * 0.15 + 0.4);
    });
  } catch {}
}

export function ForestTimerProvider({ children }: { children: React.ReactNode }) {
  const { user } = useUser();
  const userId = user?.id || 'anon';

  const [mode, setMode] = useState<Mode>('timer');
  const [timerState, setTimerState] = useState<TimerState>('idle');
  const [selectedMinutes, setSelectedMinutes] = useState(30);
  const [elapsed, setElapsed] = useState(0);
  const [treeType, setTreeType] = useState<'pine' | 'sakura'>('pine');
  const [tag, setTag] = useState('Study');

  const [dayMode, setDayMode] = useState<DayMode>('normal');
  const [currentDateLabel, setCurrentDateLabel] = useState(getToday());

  const [todaySessions, setTodaySessions] = useState<FocusSessionDTO[]>([]);
  const [todayTotal, setTodayTotal] = useState(0);

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef<number>(0);
  const pausedElapsedRef = useRef<number>(0);
  const modeRef = useRef(mode);
  const selectedMinutesRef = useRef(selectedMinutes);
  const currentDateLabelRef = useRef(currentDateLabel);
  const treeTypeRef = useRef(treeType);
  const tagRef = useRef(tag);
  const userIdRef = useRef(userId);

  modeRef.current = mode;
  selectedMinutesRef.current = selectedMinutes;
  currentDateLabelRef.current = currentDateLabel;
  treeTypeRef.current = treeType;
  tagRef.current = tag;
  userIdRef.current = userId;

  const totalSeconds = mode === 'timer' ? selectedMinutes * 60 : 0;

  const refreshSessions = useCallback(async () => {
    if (!userId) return;
    const sessions = await fetchSessionsByDate(userId, currentDateLabel);
    setTodaySessions(sessions);
    setTodayTotal(sessions.reduce((sum, s) => sum + s.durationSeconds, 0));
  }, [userId, currentDateLabel]);

  // Load day state
  useEffect(() => {
    if (!userId) return;
    fetchDayState(userId).then((ds) => {
      if (ds) {
        setDayMode(ds.dayMode as DayMode);
        if (ds.dayMode === 'merk' && !ds.dayEnded) {
          setCurrentDateLabel(ds.currentDateLabel);
        } else {
          setCurrentDateLabel(getToday());
        }
      }
    });
  }, [userId]);

  useEffect(() => { refreshSessions(); }, [refreshSessions]);

  const handleComplete = useCallback(async (seconds: number) => {
    if (seconds < 5) return;
    const ts = selectedMinutesRef.current * 60;
    try {
      await createSession({
        userId: userIdRef.current,
        sessionDate: currentDateLabelRef.current,
        durationSeconds: seconds,
        sessionType: modeRef.current,
        treeType: treeTypeRef.current,
        tag: tagRef.current,
        completed: modeRef.current === 'timer' ? seconds >= ts : true,
      });
      playCelebrationSound();
      const sessions = await fetchSessionsByDate(userIdRef.current, currentDateLabelRef.current);
      setTodaySessions(sessions);
      setTodayTotal(sessions.reduce((sum, s) => sum + s.durationSeconds, 0));
      toast.success(`🌳 Tree planted! ${formatTime(seconds)} focused`);
    } catch (e) {
      console.error(e);
      toast.error('Failed to save session');
    }
  }, []);

  // Timer tick - uses refs so it survives across page navigation
  useEffect(() => {
    if (timerState === 'running') {
      startTimeRef.current = Date.now();
      intervalRef.current = setInterval(() => {
        const now = Date.now();
        const newElapsed = pausedElapsedRef.current + Math.floor((now - startTimeRef.current) / 1000);
        setElapsed(newElapsed);

        const ts = selectedMinutesRef.current * 60;
        if (modeRef.current === 'timer' && newElapsed >= ts) {
          clearInterval(intervalRef.current!);
          setTimerState('idle');
          setElapsed(ts);
          pausedElapsedRef.current = 0;
          handleComplete(ts);
        }
      }, 200);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [timerState, handleComplete]);

  const handleStart = () => {
    if (timerState === 'idle') {
      setElapsed(0);
      pausedElapsedRef.current = 0;
      setTimerState('running');
      if (dayMode === 'merk') {
        upsertDayState({ userId, currentDateLabel, dayMode, dayEnded: false });
      }
    }
  };

  const handlePause = () => {
    if (timerState === 'running') {
      pausedElapsedRef.current = elapsed;
      setTimerState('paused');
    }
  };

  const handleResume = () => {
    if (timerState === 'paused') {
      setTimerState('running');
    }
  };

  const handleStop = () => {
    if (timerState === 'running' || timerState === 'paused') {
      if (intervalRef.current) clearInterval(intervalRef.current);
      handleComplete(elapsed);
      setTimerState('idle');
      setElapsed(0);
      pausedElapsedRef.current = 0;
    }
  };

  const setDayModeAndPersist = (m: DayMode) => {
    setDayMode(m);
    if (m === 'normal') {
      setCurrentDateLabel(getToday());
      upsertDayState({ userId, currentDateLabel: getToday(), dayMode: 'normal', dayEnded: false });
    } else {
      upsertDayState({ userId, currentDateLabel, dayMode: 'merk', dayEnded: false });
    }
  };

  const handleEndDay = async () => {
    await upsertDayState({ userId, currentDateLabel, dayMode, dayEnded: true });
    const nextDate = getToday() > currentDateLabel ? getToday() : format(new Date(new Date().getTime() + 86400000), 'yyyy-MM-dd');
    setCurrentDateLabel(nextDate);
    await upsertDayState({ userId, currentDateLabel: nextDate, dayMode, dayEnded: false });
    toast.success('Day ended! Starting new day.');
  };

  return (
    <ForestTimerContext.Provider value={{
      mode, setMode, timerState, selectedMinutes, setSelectedMinutes,
      elapsed, treeType, setTreeType, tag, setTag,
      dayMode, setDayModeAndPersist, currentDateLabel,
      todaySessions, todayTotal,
      handleStart, handlePause, handleResume, handleStop, handleEndDay,
      refreshSessions,
    }}>
      {children}
    </ForestTimerContext.Provider>
  );
}

export function useForestTimer() {
  const ctx = useContext(ForestTimerContext);
  if (!ctx) throw new Error('useForestTimer must be used within ForestTimerProvider');
  return ctx;
}

export { formatTime, getToday };
export type { Mode, TimerState, DayMode };
