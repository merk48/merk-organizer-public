import { useApp } from '@/context/AppContext';
import { ChecklistItem, TaskStatus, Category, Sprint } from '@/types';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useState, useMemo } from 'react';
import { Circle, Clock, CheckCircle2, ArrowLeft, Plus, X, Zap, Settings2, Play, Check, Trash2, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  DndContext, DragOverlay, closestCenter, PointerSensor, useSensor, useSensors,
  DragStartEvent, DragEndEvent, useDroppable,
} from '@dnd-kit/core';
import { useDraggable } from '@dnd-kit/core';

const columns: { status: TaskStatus; label: string; icon: typeof Circle; colorClass: string }[] = [
  { status: 'todo', label: 'To-Do', icon: Circle, colorClass: 'border-muted-foreground/30' },
  { status: 'in-progress', label: 'In Progress', icon: Clock, colorClass: 'border-warning/50' },
  { status: 'done', label: 'Done', icon: CheckCircle2, colorClass: 'border-accent/50' },
];

export default function SprintDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data, updateSprint, deleteSprint, setChecklistItemStatus, assignTasksToSprint } = useApp();

  const sprint = data.sprints.find(s => s.id === id);
  const [showBacklog, setShowBacklog] = useState(false);
  const [backlogSearch, setBacklogSearch] = useState('');
  const [selectedBacklog, setSelectedBacklog] = useState<string[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editGoal, setEditGoal] = useState('');
  const [editStart, setEditStart] = useState('');
  const [editEnd, setEditEnd] = useState('');

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  const sprintTasks = useMemo(() =>
    data.checklistItems.filter(c => c.sprintId === id),
    [data.checklistItems, id]
  );

  const grouped: Record<TaskStatus, ChecklistItem[]> = {
    'todo': sprintTasks.filter(c => c.status === 'todo'),
    'in-progress': sprintTasks.filter(c => c.status === 'in-progress'),
    'done': sprintTasks.filter(c => c.status === 'done'),
  };

  // Backlog = tasks not assigned to any sprint
  const backlogTasks = useMemo(() => {
    const search = backlogSearch.toLowerCase();
    return data.checklistItems
      .filter(c => !c.sprintId)
      .filter(c => !search || c.title.toLowerCase().includes(search));
  }, [data.checklistItems, backlogSearch]);

  const getParent = (itemId: string) => data.items.find(i => i.id === itemId);
  const getCategoryPath = (cat: Category) =>
    cat === 'course' ? '/courses' : cat === 'project' ? '/projects' : '/other';

  if (!sprint) {
    return (
      <div className="animate-fade-in text-center py-16">
        <p className="text-muted-foreground">Sprint not found</p>
        <Button variant="ghost" onClick={() => navigate('/sprints')} className="mt-4">Back to Sprints</Button>
      </div>
    );
  }

  const handleAddToSprint = () => {
    if (selectedBacklog.length === 0) return;
    assignTasksToSprint(selectedBacklog, sprint.id);
    setSelectedBacklog([]);
    setShowBacklog(false);
  };

  const handleRemoveFromSprint = (taskId: string) => {
    assignTasksToSprint([taskId], null);
  };

  const handleStartSprint = () => updateSprint(sprint.id, { status: 'active' });
  const handleCompleteSprint = () => updateSprint(sprint.id, { status: 'completed' });
  const handleDelete = () => { deleteSprint(sprint.id); navigate('/sprints'); };

  const handleEditOpen = () => {
    setEditTitle(sprint.title);
    setEditGoal(sprint.goal);
    setEditStart(sprint.startDate || '');
    setEditEnd(sprint.endDate || '');
    setShowEdit(true);
  };

  const handleEditSave = () => {
    updateSprint(sprint.id, {
      title: editTitle,
      goal: editGoal,
      startDate: editStart || undefined,
      endDate: editEnd || undefined,
    });
    setShowEdit(false);
  };

  const handleDragStart = (e: DragStartEvent) => setActiveId(e.active.id as string);
  const handleDragEnd = (e: DragEndEvent) => {
    setActiveId(null);
    if (!e.over) return;
    const targetStatus = columns.find(c => c.status === e.over!.id)?.status;
    if (targetStatus) {
      const item = sprintTasks.find(c => c.id === e.active.id);
      if (item && item.status !== targetStatus) setChecklistItemStatus(item.id, targetStatus);
    }
  };

  const activeItem = activeId ? sprintTasks.find(c => c.id === activeId) : null;

  const statusCfg = sprint.status === 'active'
    ? { className: 'bg-primary/15 text-primary', label: 'Active' }
    : sprint.status === 'completed'
    ? { className: 'bg-accent/15 text-accent-foreground', label: 'Completed' }
    : { className: 'bg-muted text-muted-foreground', label: 'Planning' };

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="flex items-center gap-2 mb-1">
        <Button variant="ghost" size="icon" onClick={() => navigate('/sprints')}><ArrowLeft className="w-4 h-4" /></Button>
        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusCfg.className}`}>{statusCfg.label}</span>
        <h1 className="text-2xl font-bold flex-1">{sprint.title}</h1>
        <div className="flex gap-1">
          {sprint.status === 'planning' && (
            <Button size="sm" onClick={handleStartSprint}><Play className="w-3 h-3 mr-1" />Start</Button>
          )}
          {sprint.status === 'active' && (
            <Button size="sm" variant="outline" onClick={handleCompleteSprint}><Check className="w-3 h-3 mr-1" />Complete</Button>
          )}
          <Button size="sm" variant="ghost" onClick={handleEditOpen}><Settings2 className="w-3 h-3" /></Button>
          <Button size="sm" variant="ghost" onClick={handleDelete}><Trash2 className="w-3 h-3 text-destructive" /></Button>
        </div>
      </div>

      {sprint.goal && <p className="text-sm text-muted-foreground mb-2 ml-10">{sprint.goal}</p>}
      {(sprint.startDate || sprint.endDate) && (
        <p className="text-xs text-muted-foreground/70 mb-4 ml-10">{sprint.startDate} → {sprint.endDate || '...'}</p>
      )}

      {/* Add tasks button */}
      <div className="flex items-center gap-3 mb-4">
        <Button size="sm" variant="outline" onClick={() => setShowBacklog(true)}>
          <Plus className="w-3 h-3 mr-1" /> Add from Backlog
        </Button>
        <span className="text-xs text-muted-foreground font-mono">
          {grouped.done.length}/{sprintTasks.length} done
          {sprintTasks.length > 0 && ` (${Math.round((grouped.done.length / sprintTasks.length) * 100)}%)`}
        </span>
      </div>

      {/* Sprint progress bar */}
      {sprintTasks.length > 0 && (
        <div className="h-2 bg-muted rounded-full overflow-hidden mb-4">
          <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${Math.round((grouped.done.length / sprintTasks.length) * 100)}%` }} />
        </div>
      )}

      {/* Kanban board */}
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {columns.map(col => (
            <SprintColumn key={col.status} col={col} items={grouped[col.status]} getParent={getParent} getCategoryPath={getCategoryPath} onStatusChange={setChecklistItemStatus} onRemove={handleRemoveFromSprint} />
          ))}
        </div>
        <DragOverlay>
          {activeItem ? (
            <div className="p-3 rounded-md bg-background border-2 border-primary/30 shadow-lg max-w-xs">
              <p className="text-sm font-medium">{activeItem.title}</p>
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      {/* Backlog dialog */}
      <Dialog open={showBacklog} onOpenChange={setShowBacklog}>
        <DialogContent className="max-w-lg max-h-[70vh] flex flex-col">
          <DialogHeader><DialogTitle>Add Tasks from Backlog</DialogTitle></DialogHeader>
          <Input placeholder="Search tasks..." value={backlogSearch} onChange={e => setBacklogSearch(e.target.value)} />
          <div className="flex-1 overflow-y-auto space-y-1 mt-2">
            {backlogTasks.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No unassigned tasks</p>}
            {backlogTasks.slice(0, 100).map(task => {
              const parent = getParent(task.parentItemId);
              const selected = selectedBacklog.includes(task.id);
              return (
                <button
                  key={task.id}
                  onClick={() => setSelectedBacklog(prev => selected ? prev.filter(id => id !== task.id) : [...prev, task.id])}
                  className={`w-full text-left p-2 rounded-md border transition-colors ${selected ? 'border-primary bg-primary/5' : 'border-transparent hover:bg-muted'}`}
                >
                  <p className="text-sm font-medium">{task.title}</p>
                  {parent && <span className="text-xs text-muted-foreground">{parent.title}</span>}
                </button>
              );
            })}
          </div>
          <DialogFooter>
            <span className="text-xs text-muted-foreground mr-auto">{selectedBacklog.length} selected</span>
            <Button onClick={handleAddToSprint} disabled={selectedBacklog.length === 0}>Add to Sprint</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit dialog */}
      <Dialog open={showEdit} onOpenChange={setShowEdit}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit Sprint</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <Input value={editTitle} onChange={e => setEditTitle(e.target.value)} />
            <Textarea value={editGoal} onChange={e => setEditGoal(e.target.value)} rows={2} placeholder="Goal" />
            <div className="grid grid-cols-2 gap-3">
              <div><label className="text-xs text-muted-foreground">Start</label><Input type="date" value={editStart} onChange={e => setEditStart(e.target.value)} /></div>
              <div><label className="text-xs text-muted-foreground">End</label><Input type="date" value={editEnd} onChange={e => setEditEnd(e.target.value)} /></div>
            </div>
          </div>
          <DialogFooter><Button onClick={handleEditSave}>Save</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ── Sprint Column ─────────────────────────────────────────────────────────────

function SprintColumn({ col, items, getParent, getCategoryPath, onStatusChange, onRemove }: {
  col: typeof columns[0];
  items: ChecklistItem[];
  getParent: (id: string) => any;
  getCategoryPath: (cat: Category) => string;
  onStatusChange: (id: string, status: TaskStatus) => void;
  onRemove: (id: string) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: col.status });

  return (
    <div
      ref={setNodeRef}
      className={`rounded-lg border-2 ${col.colorClass} ${isOver ? 'bg-primary/5 border-primary/40' : 'bg-card/50'} min-h-[250px] flex flex-col transition-colors`}
    >
      <div className="flex items-center gap-2 px-3 py-3 border-b border-border">
        <col.icon className="w-4 h-4" />
        <span className="text-sm font-semibold">{col.label}</span>
        <span className="ml-auto text-xs text-muted-foreground font-mono">{items.length}</span>
      </div>
      <div className="flex-1 p-2 space-y-2 overflow-y-auto max-h-[55vh]">
        {items.map(item => {
          const parent = getParent(item.parentItemId);
          if (!parent) return null;
          return <SprintCard key={item.id} item={item} parent={parent} getCategoryPath={getCategoryPath} onStatusChange={onStatusChange} currentStatus={col.status} onRemove={onRemove} />;
        })}
        {items.length === 0 && <p className="text-xs text-muted-foreground text-center py-8">No items</p>}
      </div>
    </div>
  );
}

function SprintCard({ item, parent, getCategoryPath, onStatusChange, currentStatus, onRemove }: {
  item: ChecklistItem;
  parent: any;
  getCategoryPath: (cat: Category) => string;
  onStatusChange: (id: string, status: TaskStatus) => void;
  currentStatus: TaskStatus;
  onRemove: (id: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: item.id });
  const style = { transform: transform ? `translate(${transform.x}px, ${transform.y}px)` : undefined, opacity: isDragging ? 0.3 : 1 };

  const targets = columns.filter(c => c.status !== currentStatus).map(c => c.status);

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners} className="touch-none">
      <div className="p-3 rounded-md bg-background border border-border hover:border-primary/20 transition-all shadow-sm">
        <div className="flex items-start gap-2">
          <p className={`text-sm font-medium flex-1 ${currentStatus === 'done' ? 'line-through text-muted-foreground/60' : ''}`}>
            {item.title}
          </p>
          <button onClick={e => { e.stopPropagation(); onRemove(item.id); }} className="text-muted-foreground hover:text-destructive p-0.5" title="Remove from sprint">
            <X className="w-3 h-3" />
          </button>
        </div>
        <Link
          to={`${getCategoryPath(parent.category)}/${parent.id}`}
          onClick={e => e.stopPropagation()}
          className={`text-xs px-1.5 py-0.5 rounded category-badge-${parent.category} hover:opacity-80 mt-1 inline-block`}
        >
          {parent.title}
        </Link>
        <div className="flex gap-1 mt-2">
          {targets.map(target => {
            const col = columns.find(c => c.status === target)!;
            return (
              <button
                key={target}
                onClick={e => { e.stopPropagation(); onStatusChange(item.id, target); }}
                className="text-xs px-2 py-1 rounded bg-muted hover:bg-muted-foreground/15 text-muted-foreground hover:text-foreground transition-colors"
              >
                → {col.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
