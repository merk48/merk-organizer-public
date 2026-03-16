import { useState } from 'react';
import { Timer, Clock, Pause, Play, Square, TreePine, Flower2, ChevronDown, BarChart3, Sun, Moon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { motion, AnimatePresence } from 'framer-motion';
import TreeSVG from '@/components/forest/TreeSVG';
import { useNavigate } from 'react-router-dom';
import { useForestTimer, formatTime } from '@/context/ForestTimerContext';
import { format } from 'date-fns';

const PRESET_MINUTES = [15, 30, 45, 60, 120];
const TAGS = ['Study', 'Work', 'Sport', 'Other'];
const TAG_COLORS: Record<string, string> = {
  Study: 'hsl(40, 90%, 55%)',
  Work: 'hsl(210, 70%, 55%)',
  Sport: 'hsl(280, 60%, 55%)',
  Other: 'hsl(140, 50%, 50%)',
};

function getStage(elapsed: number, total: number): 'seed' | 'sprout' | 'growing' | 'full' {
  if (total === 0) {
    if (elapsed < 60) return 'seed';
    if (elapsed < 300) return 'sprout';
    if (elapsed < 900) return 'growing';
    return 'full';
  }
  const pct = elapsed / total;
  if (pct < 0.1) return 'seed';
  if (pct < 0.4) return 'sprout';
  if (pct < 0.85) return 'growing';
  return 'full';
}

export default function ForestPage() {
  const navigate = useNavigate();
  const {
    mode, setMode, timerState, selectedMinutes, setSelectedMinutes,
    elapsed, treeType, setTreeType, tag, setTag,
    dayMode, setDayModeAndPersist, currentDateLabel,
    todaySessions, todayTotal,
    handleStart, handlePause, handleResume, handleStop, handleEndDay,
  } = useForestTimer();

  const [customMinutes, setCustomMinutes] = useState('');
  const [showSettings, setShowSettings] = useState(false);

  const totalSeconds = mode === 'timer' ? selectedMinutes * 60 : 0;
  const remaining = mode === 'timer' ? Math.max(0, totalSeconds - elapsed) : elapsed;
  const stage = getStage(elapsed, totalSeconds);

  const motivationalTexts = ['Start planting today!', 'Go back to your work!', 'Stay focused!', 'Keep growing!'];
  const motivationalText = timerState === 'idle' ? motivationalTexts[0] : motivationalTexts[Math.floor(elapsed / 30) % motivationalTexts.length];

  return (
    <div className="min-h-[80vh] flex flex-col items-center">
      {/* Header */}
      <div className="w-full flex items-center justify-between mb-2">
        <h1 className="text-2xl font-bold">Forest</h1>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="gap-1">
            🌳 {todaySessions.filter(s => s.completed).length}
          </Badge>
          <Button variant="ghost" size="icon" onClick={() => navigate('/forest/overview')}>
            <BarChart3 className="w-5 h-5" />
          </Button>
        </div>
      </div>

      {/* Day mode + date */}
      <div className="flex items-center gap-2 mb-4">
        <Button variant={dayMode === 'normal' ? 'default' : 'outline'} size="sm"
          onClick={() => setDayModeAndPersist('normal')}>
          <Sun className="w-4 h-4 mr-1" /> Normal
        </Button>
        <Button variant={dayMode === 'merk' ? 'default' : 'outline'} size="sm"
          onClick={() => setDayModeAndPersist('merk')}>
          <Moon className="w-4 h-4 mr-1" /> Merk
        </Button>
        <span className="text-sm text-muted-foreground ml-2">{format(new Date(currentDateLabel + 'T12:00:00'), 'MMM d, yyyy')}</span>
      </div>

      {/* Today total */}
      <div className="text-center mb-4">
        <p className="text-sm text-muted-foreground">Today: <span className="font-semibold text-foreground">{formatTime(todayTotal)}</span></p>
      </div>

      {/* Motivational text */}
      <AnimatePresence mode="wait">
        <motion.p key={motivationalText} initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }}
          className="text-lg font-medium text-center mb-6">
          {motivationalText}
        </motion.p>
      </AnimatePresence>

      {/* Tree circle */}
      <div className="relative mb-6">
        <div className="rounded-full flex items-center justify-center"
          style={{ width: 240, height: 240, background: 'hsl(50, 60%, 88%)', boxShadow: '0 0 0 8px hsl(45, 45%, 78%)' }}>
          <TreeSVG type={treeType} stage={stage} size={180} />
        </div>
      </div>

      {/* Tag badge */}
      <div className="flex items-center gap-2 mb-4">
        <div className="w-3 h-3 rounded-full" style={{ background: TAG_COLORS[tag] || TAG_COLORS.Other }} />
        <span className="text-sm font-medium">{tag}</span>
      </div>

      {/* Time display */}
      <div className="text-center mb-6">
        <p className="text-6xl md:text-7xl font-bold tracking-tight tabular-nums" style={{ fontVariantNumeric: 'tabular-nums' }}>
          {mode === 'timer' ? formatTime(remaining) : formatTime(elapsed)}
        </p>
      </div>

      {/* Controls */}
      <div className="flex items-center gap-3 mb-6">
        {timerState === 'idle' && (
          <Button size="lg" className="px-10 py-6 text-lg rounded-xl" style={{ background: 'hsl(160, 40%, 50%)', color: 'white' }} onClick={handleStart}>
            Plant
          </Button>
        )}
        {timerState === 'running' && (
          <>
            {mode === 'stopwatch' && (
              <Button size="lg" variant="outline" className="rounded-xl" onClick={handlePause}>
                <Pause className="w-5 h-5 mr-1" /> Pause
              </Button>
            )}
            <Button size="lg" variant="destructive" className="rounded-xl" onClick={handleStop}>
              <Square className="w-5 h-5 mr-1" /> Stop
            </Button>
          </>
        )}
        {timerState === 'paused' && (
          <>
            <Button size="lg" className="rounded-xl" onClick={handleResume}>
              <Play className="w-5 h-5 mr-1" /> Resume
            </Button>
            <Button size="lg" variant="destructive" className="rounded-xl" onClick={handleStop}>
              <Square className="w-5 h-5 mr-1" /> Stop
            </Button>
          </>
        )}
      </div>

      {/* Settings panel (only when idle) */}
      {timerState === 'idle' && (
        <div className="w-full max-w-md">
          <Button variant="ghost" className="w-full mb-2 justify-between" onClick={() => setShowSettings(!showSettings)}>
            <span>Planting Settings</span>
            <ChevronDown className={`w-4 h-4 transition-transform ${showSettings ? 'rotate-180' : ''}`} />
          </Button>

          <AnimatePresence>
            {showSettings && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                <div className="rounded-xl border bg-card p-4 space-y-4">
                  {/* Mode toggle */}
                  <div>
                    <p className="text-sm font-medium mb-2">Mode</p>
                    <div className="flex rounded-lg overflow-hidden border">
                      <button className={`flex-1 py-2 px-4 text-sm font-medium flex items-center justify-center gap-1 transition-colors ${mode === 'timer' ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'}`} onClick={() => setMode('timer')}>
                        <Timer className="w-4 h-4" /> Timer
                      </button>
                      <button className={`flex-1 py-2 px-4 text-sm font-medium flex items-center justify-center gap-1 transition-colors ${mode === 'stopwatch' ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'}`} onClick={() => setMode('stopwatch')}>
                        <Clock className="w-4 h-4" /> Stopwatch
                      </button>
                    </div>
                  </div>

                  {/* Timer presets */}
                  {mode === 'timer' && (
                    <div>
                      <p className="text-sm font-medium mb-2">Duration</p>
                      <div className="flex flex-wrap gap-2">
                        {PRESET_MINUTES.map((m) => (
                          <button key={m} onClick={() => setSelectedMinutes(m)}
                            className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${selectedMinutes === m ? 'bg-primary text-primary-foreground border-primary' : 'hover:bg-muted'}`}>
                            {m >= 60 ? `${m / 60}h` : `${m}m`}
                          </button>
                        ))}
                        <input type="number" placeholder="Custom" value={customMinutes}
                          onChange={(e) => { setCustomMinutes(e.target.value); const val = parseInt(e.target.value); if (val > 0) setSelectedMinutes(val); }}
                          className="w-20 px-2 py-1.5 rounded-lg text-sm border bg-background text-center" />
                      </div>
                    </div>
                  )}

                  {/* Tree type */}
                  <div>
                    <p className="text-sm font-medium mb-2">Tree</p>
                    <div className="flex gap-3">
                      <button onClick={() => setTreeType('pine')}
                        className={`flex flex-col items-center gap-1 p-2 rounded-lg border-2 transition-colors ${treeType === 'pine' ? 'border-primary bg-primary/5' : 'border-transparent hover:bg-muted'}`}>
                        <TreePine className="w-8 h-8" style={{ color: 'hsl(140, 50%, 40%)' }} />
                        <span className="text-xs">Pine</span>
                      </button>
                      <button onClick={() => setTreeType('sakura')}
                        className={`flex flex-col items-center gap-1 p-2 rounded-lg border-2 transition-colors ${treeType === 'sakura' ? 'border-primary bg-primary/5' : 'border-transparent hover:bg-muted'}`}>
                        <Flower2 className="w-8 h-8" style={{ color: 'hsl(330, 60%, 65%)' }} />
                        <span className="text-xs">Sakura</span>
                      </button>
                    </div>
                  </div>

                  {/* Tags */}
                  <div>
                    <p className="text-sm font-medium mb-2">Tag</p>
                    <div className="flex flex-wrap gap-2">
                      {TAGS.map((t) => (
                        <button key={t} onClick={() => setTag(t)}
                          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm border transition-colors ${tag === t ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'}`}>
                          <div className="w-2.5 h-2.5 rounded-full" style={{ background: TAG_COLORS[t] }} />
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* End day button (Merk mode) */}
      {dayMode === 'merk' && timerState === 'idle' && (
        <Button variant="outline" className="mt-6" onClick={handleEndDay}>
          End Day ({format(new Date(currentDateLabel + 'T12:00:00'), 'MMM d')})
        </Button>
      )}

      {/* Today's sessions mini-list */}
      {todaySessions.length > 0 && (
        <div className="w-full max-w-md mt-8">
          <h3 className="text-sm font-semibold mb-2">Today's Sessions</h3>
          <div className="space-y-1.5">
            {todaySessions.map((s) => (
              <div key={s.id} className="flex items-center justify-between p-2 rounded-lg bg-card border text-sm">
                <div className="flex items-center gap-2">
                  {s.treeType === 'pine' ? <TreePine className="w-4 h-4" style={{ color: 'hsl(140, 50%, 40%)' }} /> : <Flower2 className="w-4 h-4" style={{ color: 'hsl(330, 60%, 65%)' }} />}
                  <span>{s.tag}</span>
                  <Badge variant="secondary" className="text-xs">{s.sessionType}</Badge>
                </div>
                <span className="font-medium tabular-nums">{formatTime(s.durationSeconds)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
