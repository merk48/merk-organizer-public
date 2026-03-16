import { useApp } from '@/context/AppContext';
import { Sprint } from '@/types';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Zap, CheckCircle2, Settings2, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

const statusConfig: Record<string, { label: string; icon: typeof Zap; className: string }> = {
  planning: { label: 'Planning', icon: Settings2, className: 'bg-muted text-muted-foreground' },
  active: { label: 'Active', icon: Zap, className: 'bg-primary/15 text-primary' },
  completed: { label: 'Completed', icon: CheckCircle2, className: 'bg-accent/15 text-accent-foreground' },
};

export default function SprintsPage() {
  const { data, createSprint, updateSprint, deleteSprint } = useApp();
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState('');
  const [goal, setGoal] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const handleCreate = () => {
    if (!title.trim()) return;
    createSprint({ title: title.trim(), goal, startDate: startDate || undefined, endDate: endDate || undefined, status: 'planning' });
    setTitle(''); setGoal(''); setStartDate(''); setEndDate('');
    setShowCreate(false);
  };

  const getSprintStats = (sprint: Sprint) => {
    const tasks = data.checklistItems.filter(c => c.sprintId === sprint.id);
    const done = tasks.filter(c => c.status === 'done').length;
    return { total: tasks.length, done, percent: tasks.length ? Math.round((done / tasks.length) * 100) : 0 };
  };

  const activeSprints = data.sprints.filter(s => s.status === 'active');
  const planningSprints = data.sprints.filter(s => s.status === 'planning');
  const completedSprints = data.sprints.filter(s => s.status === 'completed');

  const renderGroup = (title: string, sprints: Sprint[]) => {
    if (sprints.length === 0) return null;
    return (
      <div className="mb-6">
        <h2 className="text-sm font-semibold text-muted-foreground mb-3 uppercase tracking-wide">{title}</h2>
        <div className="space-y-2">
          {sprints.map(sprint => {
            const stats = getSprintStats(sprint);
            const cfg = statusConfig[sprint.status];
            const Icon = cfg.icon;
            return (
              <Link
                key={sprint.id}
                to={`/sprints/${sprint.id}`}
                className="block p-4 rounded-lg border border-border bg-card hover:border-primary/30 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium inline-flex items-center gap-1 ${cfg.className}`}>
                    <Icon className="w-3 h-3" />
                    {cfg.label}
                  </span>
                  <h3 className="font-semibold flex-1">{sprint.title}</h3>
                  <span className="text-xs text-muted-foreground font-mono">
                    {stats.done}/{stats.total} ({stats.percent}%)
                  </span>
                </div>
                {sprint.goal && (
                  <p className="text-sm text-muted-foreground mt-1 line-clamp-1">{sprint.goal}</p>
                )}
                {(sprint.startDate || sprint.endDate) && (
                  <p className="text-xs text-muted-foreground/70 mt-1">
                    {sprint.startDate} → {sprint.endDate || '...'}
                  </p>
                )}
                {stats.total > 0 && (
                  <div className="mt-2 h-1.5 bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${stats.percent}%` }} />
                  </div>
                )}
              </Link>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Sprints</h1>
        <Button size="sm" onClick={() => setShowCreate(true)}>
          <Plus className="w-4 h-4 mr-1" /> New Sprint
        </Button>
      </div>

      {data.sprints.length === 0 && (
        <div className="text-center py-16 text-muted-foreground">
          <Zap className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p className="text-sm">No sprints yet. Create one to focus on a set of tasks.</p>
        </div>
      )}

      {renderGroup('Active', activeSprints)}
      {renderGroup('Planning', planningSprints)}
      {renderGroup('Completed', completedSprints)}

      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent>
          <DialogHeader><DialogTitle>Create Sprint</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <Input placeholder="Sprint title" value={title} onChange={e => setTitle(e.target.value)} />
            <Textarea placeholder="Sprint goal (optional)" value={goal} onChange={e => setGoal(e.target.value)} rows={2} />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-muted-foreground">Start Date</label>
                <Input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} />
              </div>
              <div>
                <label className="text-xs text-muted-foreground">End Date</label>
                <Input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button onClick={handleCreate} disabled={!title.trim()}>Create</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
