import { useState, useEffect, useMemo } from 'react';
import { useUser } from '@clerk/clerk-react';
import { useNavigate } from 'react-router-dom';
import { format, startOfWeek, endOfWeek, startOfMonth, endOfMonth, startOfYear, endOfYear, addDays, addWeeks, addMonths, addYears, subDays, subWeeks, subMonths, subYears, eachDayOfInterval, eachMonthOfInterval } from 'date-fns';
import { ArrowLeft, ChevronLeft, ChevronRight, TreePine, Flower2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { fetchSessionsInRange } from '@/lib/apis/forestApi';
import type { FocusSessionDTO } from '@/lib/apis/forestApi';

type ViewTab = 'day' | 'week' | 'month' | 'year';

export default function ForestOverviewPage() {
  const { user } = useUser();
  const navigate = useNavigate();
  const userId = user?.id || 'anon';

  const [viewTab, setViewTab] = useState<ViewTab>('day');
  const [refDate, setRefDate] = useState(new Date());
  const [sessions, setSessions] = useState<FocusSessionDTO[]>([]);
  const [loading, setLoading] = useState(false);

  const range = useMemo(() => {
    const d = refDate;
    switch (viewTab) {
      case 'day': return { start: format(d, 'yyyy-MM-dd'), end: format(d, 'yyyy-MM-dd') };
      case 'week': return { start: format(startOfWeek(d, { weekStartsOn: 1 }), 'yyyy-MM-dd'), end: format(endOfWeek(d, { weekStartsOn: 1 }), 'yyyy-MM-dd') };
      case 'month': return { start: format(startOfMonth(d), 'yyyy-MM-dd'), end: format(endOfMonth(d), 'yyyy-MM-dd') };
      case 'year': return { start: format(startOfYear(d), 'yyyy-MM-dd'), end: format(endOfYear(d), 'yyyy-MM-dd') };
    }
  }, [viewTab, refDate]);

  useEffect(() => {
    if (!userId) return;
    setLoading(true);
    fetchSessionsInRange(userId, range.start, range.end)
      .then(setSessions)
      .finally(() => setLoading(false));
  }, [userId, range]);

  const totalSeconds = sessions.reduce((s, x) => s + x.durationSeconds, 0);
  const totalTrees = sessions.filter(s => s.completed).length;
  const deadTrees = sessions.filter(s => !s.completed).length;

  const chartData = useMemo(() => {
    if (viewTab === 'day') {
      // Group by hour
      const hours: Record<number, number> = {};
      sessions.forEach(s => {
        const h = new Date(s.createdAt).getHours();
        hours[h] = (hours[h] || 0) + s.durationSeconds;
      });
      return Array.from({ length: 24 }, (_, i) => ({
        label: `${i}`,
        minutes: Math.round((hours[i] || 0) / 60),
      }));
    }
    if (viewTab === 'week') {
      const days = eachDayOfInterval({ start: new Date(range.start + 'T12:00:00'), end: new Date(range.end + 'T12:00:00') });
      return days.map(d => {
        const key = format(d, 'yyyy-MM-dd');
        const mins = sessions.filter(s => s.sessionDate === key).reduce((sum, s) => sum + s.durationSeconds, 0);
        return { label: format(d, 'EEE'), minutes: Math.round(mins / 60) };
      });
    }
    if (viewTab === 'month') {
      const days = eachDayOfInterval({ start: new Date(range.start + 'T12:00:00'), end: new Date(range.end + 'T12:00:00') });
      return days.map(d => {
        const key = format(d, 'yyyy-MM-dd');
        const mins = sessions.filter(s => s.sessionDate === key).reduce((sum, s) => sum + s.durationSeconds, 0);
        return { label: format(d, 'd'), minutes: Math.round(mins / 60) };
      });
    }
    // year
    const months = eachMonthOfInterval({ start: new Date(range.start + 'T12:00:00'), end: new Date(range.end + 'T12:00:00') });
    return months.map(m => {
      const mStart = format(m, 'yyyy-MM-dd');
      const mEnd = format(endOfMonth(m), 'yyyy-MM-dd');
      const mins = sessions.filter(s => s.sessionDate >= mStart && s.sessionDate <= mEnd).reduce((sum, s) => sum + s.durationSeconds, 0);
      return { label: format(m, 'MMM'), minutes: Math.round(mins / 60) };
    });
  }, [sessions, viewTab, range]);

  const navigate_ = (dir: 1 | -1) => {
    const fns = { day: [subDays, addDays], week: [subWeeks, addWeeks], month: [subMonths, addMonths], year: [subYears, addYears] };
    const [back, fwd] = fns[viewTab];
    setRefDate(dir === -1 ? back(refDate, 1) : fwd(refDate, 1));
  };

  const periodLabel = () => {
    switch (viewTab) {
      case 'day': return format(refDate, 'MMM d, yyyy');
      case 'week': return `${format(startOfWeek(refDate, { weekStartsOn: 1 }), 'MMM d')} - ${format(endOfWeek(refDate, { weekStartsOn: 1 }), 'MMM d, yyyy')}`;
      case 'month': return format(refDate, 'MMMM yyyy');
      case 'year': return format(refDate, 'yyyy');
    }
  };

  const formatTotal = (s: number) => {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    if (h > 0) return `${h}h ${m}m`;
    return `${m} mins`;
  };

  return (
    <div className="min-h-[80vh]">
      {/* Header */}
      <div className="flex items-center gap-3 mb-4">
        <Button variant="ghost" size="icon" onClick={() => navigate('/forest')}>
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <h1 className="text-2xl font-bold">Overview</h1>
      </div>

      {/* Tabs */}
      <div className="flex rounded-lg overflow-hidden border mb-4">
        {(['day', 'week', 'month', 'year'] as ViewTab[]).map(t => (
          <button
            key={t}
            className={`flex-1 py-2 px-3 text-sm font-medium capitalize transition-colors ${viewTab === t ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'}`}
            onClick={() => setViewTab(t)}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Period nav */}
      <div className="flex items-center justify-between mb-6">
        <Button variant="ghost" size="icon" onClick={() => navigate_(-1)}>
          <ChevronLeft className="w-5 h-5" />
        </Button>
        <span className="text-sm font-medium">{periodLabel()}</span>
        <Button variant="ghost" size="icon" onClick={() => navigate_(1)}>
          <ChevronRight className="w-5 h-5" />
        </Button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <div className="rounded-xl border bg-card p-3 text-center">
          <p className="text-xs text-muted-foreground">Total Time</p>
          <p className="text-lg font-bold">{formatTotal(totalSeconds)}</p>
        </div>
        <div className="rounded-xl border bg-card p-3 text-center">
          <p className="text-xs text-muted-foreground flex items-center justify-center gap-1"><TreePine className="w-3 h-3" /> Trees</p>
          <p className="text-lg font-bold">{totalTrees}</p>
        </div>
        <div className="rounded-xl border bg-card p-3 text-center">
          <p className="text-xs text-muted-foreground">Sessions</p>
          <p className="text-lg font-bold">{sessions.length}</p>
        </div>
      </div>

      {/* Chart */}
      <div className="rounded-xl border bg-card p-4 mb-6">
        <h3 className="text-sm font-semibold mb-1">Focused Time Distribution</h3>
        <p className="text-xs text-muted-foreground mb-4">Total focused time: <span className="font-semibold text-foreground">{formatTotal(totalSeconds)}</span></p>
        <div className="h-48">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 10 }} interval={viewTab === 'month' ? 4 : viewTab === 'day' ? 3 : 0} />
              <YAxis tick={{ fontSize: 10 }} width={30} />
              <Tooltip formatter={(val: number) => [`${val} min`, 'Focus']} />
              <Bar dataKey="minutes" fill="hsl(160, 45%, 45%)" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Session list for day view */}
      {viewTab === 'day' && sessions.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold mb-2">Sessions</h3>
          <div className="space-y-1.5">
            {sessions.map(s => (
              <div key={s.id} className="flex items-center justify-between p-2 rounded-lg border bg-card text-sm">
                <div className="flex items-center gap-2">
                  {s.treeType === 'pine' ? <TreePine className="w-4 h-4" style={{ color: 'hsl(140, 50%, 40%)' }} /> : <Flower2 className="w-4 h-4" style={{ color: 'hsl(330, 60%, 65%)' }} />}
                  <span>{s.tag}</span>
                  <Badge variant="secondary" className="text-xs">{s.sessionType}</Badge>
                </div>
                <span className="font-medium tabular-nums">{formatTotal(s.durationSeconds)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {loading && <p className="text-center text-muted-foreground mt-4">Loading...</p>}
    </div>
  );
}
