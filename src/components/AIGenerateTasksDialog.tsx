import { useState } from 'react';
import { useApp } from '@/context/AppContext';
import { useAuth } from '@clerk/clerk-react';
import { Category, Section } from '@/types';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Sparkles, Loader2, Youtube, Link, FileText, ExternalLink } from 'lucide-react';

interface AIGenerateTasksDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  itemId: string;
  category: Category;
  sections: Section[];
  existingTasks: string[];
  existingCount: number;
  useSections: boolean;
}

type TaskType = 'text' | 'youtube' | 'link';

interface GeneratedTask {
  title: string;
  sectionId?: string;
  taskType: TaskType;
  url?: string;
  selected: boolean;
}

const taskTypeIcon: Record<TaskType, typeof FileText> = {
  text: FileText,
  youtube: Youtube,
  link: Link,
};

const taskTypeColor: Record<TaskType, string> = {
  text: 'text-muted-foreground',
  youtube: 'text-red-500',
  link: 'text-blue-500',
};

export function AIGenerateTasksDialog({
  open, onOpenChange, itemId, category, sections, existingTasks, existingCount, useSections,
}: AIGenerateTasksDialogProps) {
  const { createChecklistItems } = useApp();
  const { getToken } = useAuth();
  const { toast } = useToast();
  const [description, setDescription] = useState('');
  const [sectionId, setSectionId] = useState<string>(sections[0]?.id || '');
  const [loading, setLoading] = useState(false);
  const [tasks, setTasks] = useState<GeneratedTask[]>([]);
  const [error, setError] = useState('');

  const handleGenerate = async () => {
    if (!description.trim()) return;
    setLoading(true);
    setError('');
    setTasks([]);

    try {
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const anonKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
      const token = await getToken();
      const res = await fetch(`${supabaseUrl}/functions/v1/generate-tasks`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': anonKey,
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          description: description.trim(),
          category,
          existingTasks,
          sections: useSections ? sections.map(s => ({ id: s.id, title: s.title })) : [],
        }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setTasks((data.tasks || []).map((t: any) => ({
        ...t,
        taskType: t.taskType || 'text',
        selected: true,
      })));
    } catch (err: any) {
      setError(err.message || 'Failed to generate tasks');
    } finally {
      setLoading(false);
    }
  };

  const toggleTask = (i: number) => setTasks(prev => prev.map((t, idx) => idx === i ? { ...t, selected: !t.selected } : t));
  const toggleAll = (sel: boolean) => setTasks(prev => prev.map(t => ({ ...t, selected: sel })));

  const handleAdd = () => {
    const selected = tasks.filter(t => t.selected);
    if (selected.length === 0) return;

    createChecklistItems(selected.map((t, i) => {
      const metadata: Record<string, string> = {};
      if (t.taskType === 'youtube' && t.url) {
        metadata.videoUrl = t.url;
        try {
          const u = new URL(t.url);
          const vid = u.searchParams.get('v');
          if (vid) metadata.videoId = vid;
          const ts = u.searchParams.get('t');
          if (ts) metadata.timestamp = ts.replace('s', '');
        } catch {}
      } else if (t.taskType === 'link' && t.url) {
        metadata.videoUrl = t.url;
      }

      return {
        parentItemId: itemId,
        parentSectionId: useSections ? (t.sectionId || sectionId || undefined) : undefined,
        title: t.title,
        order: existingCount + i,
        isDone: false,
        status: 'todo' as const,
        metadata: Object.keys(metadata).length > 0 ? metadata : undefined,
      };
    }));

    toast({ title: 'Tasks created', description: `Added ${selected.length} AI-generated tasks` });
    setDescription('');
    setTasks([]);
    onOpenChange(false);
  };

  const selectedCount = tasks.filter(t => t.selected).length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5" />
            AI Task Generator
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2 overflow-y-auto flex-1">
          <div className="space-y-1.5">
            <Label>Describe what you want to accomplish</Label>
            <Textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder={
                category === 'course'
                  ? 'e.g. "Learn React from scratch including hooks, routing, state management, and testing"'
                  : category === 'project'
                  ? 'e.g. "Build a todo app with auth, database, drag & drop, and dark mode"'
                  : 'e.g. "Plan a marketing campaign for product launch"'
              }
              rows={3}
            />
          </div>

          {useSections && sections.length > 0 && tasks.length === 0 && (
            <div className="space-y-1.5">
              <Label>Default section (AI may assign tasks to specific sections)</Label>
              <Select value={sectionId} onValueChange={setSectionId}>
                <SelectTrigger><SelectValue placeholder="Select section" /></SelectTrigger>
                <SelectContent>
                  {sections.map(s => (
                    <SelectItem key={s.id} value={s.id}>{s.title}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <Button onClick={handleGenerate} disabled={loading || !description.trim()} className="w-full">
            {loading ? <><Loader2 className="w-4 h-4 animate-spin mr-2" />Generating...</> : <><Sparkles className="w-4 h-4 mr-2" />Generate Tasks</>}
          </Button>

          {error && (
            <div className="text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-md px-3 py-2">{error}</div>
          )}

          {tasks.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-sm">{selectedCount}/{tasks.length} tasks selected</Label>
                <div className="flex gap-1">
                  <button onClick={() => toggleAll(true)} className="text-xs text-muted-foreground hover:text-foreground px-1.5 py-0.5">All</button>
                  <button onClick={() => toggleAll(false)} className="text-xs text-muted-foreground hover:text-foreground px-1.5 py-0.5">None</button>
                </div>
              </div>
              {/* Legend */}
              <div className="flex items-center gap-3 text-[10px] text-muted-foreground">
                <span className="flex items-center gap-1"><FileText className="w-3 h-3" /> Text</span>
                <span className="flex items-center gap-1 text-red-500"><Youtube className="w-3 h-3" /> YouTube</span>
                <span className="flex items-center gap-1 text-blue-500"><Link className="w-3 h-3" /> Link</span>
              </div>
              <div className="max-h-52 overflow-y-auto border border-border rounded-md divide-y divide-border">
                {tasks.map((t, i) => {
                  const sec = sections.find(s => s.id === t.sectionId);
                  const TypeIcon = taskTypeIcon[t.taskType || 'text'];
                  const typeColor = taskTypeColor[t.taskType || 'text'];
                  return (
                    <label key={i} className="flex items-center gap-2 px-3 py-2 hover:bg-muted/50 cursor-pointer text-sm transition-colors">
                      <input type="checkbox" checked={t.selected} onChange={() => toggleTask(i)} className="rounded border-border shrink-0" />
                      <TypeIcon className={`w-3.5 h-3.5 shrink-0 ${typeColor}`} />
                      <span className={`flex-1 truncate ${!t.selected ? 'text-muted-foreground' : ''}`}>{t.title}</span>
                      {t.url && (
                        <a
                          href={t.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={e => e.stopPropagation()}
                          className="shrink-0 text-muted-foreground hover:text-primary"
                          title={t.url}
                        >
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                      {sec && <span className="text-xs text-muted-foreground shrink-0">{sec.title}</span>}
                    </label>
                  );
                })}
              </div>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => { setTasks([]); setDescription(''); onOpenChange(false); }}>Cancel</Button>
          <Button onClick={handleAdd} disabled={selectedCount === 0}>
            Add {selectedCount} task{selectedCount !== 1 ? 's' : ''}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
