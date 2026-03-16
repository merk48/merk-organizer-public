import { useApp } from '@/context/AppContext';
import { TaskStatus, ChecklistItem, Category } from '@/types';
import { Circle, Clock, CheckCircle2, ExternalLink, CalendarDays, Zap, GripVertical } from 'lucide-react';
import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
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

type FilterCategory = 'all' | Category;
type ViewFilter = 'all' | 'today' | 'sprint';

export default function BoardPage() {
  const { data, setChecklistItemStatus } = useApp();
  const [filterCategory, setFilterCategory] = useState<FilterCategory>('all');
  const [viewFilter, setViewFilter] = useState<ViewFilter>('all');
  const [selectedSprintId, setSelectedSprintId] = useState<string>('');
  const [activeId, setActiveId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );

  const todayStr = format(new Date(), 'yyyy-MM-dd');
  const activeSprints = data.sprints.filter(s => s.status === 'active' || s.status === 'planning');

  const parentItems = data.items.filter(i =>
    filterCategory === 'all' || i.category === filterCategory
  );
  const parentIds = new Set(parentItems.map(i => i.id));

  const allChecklist = useMemo(() => {
    let items = data.checklistItems
      .filter(c => parentIds.has(c.parentItemId))
      .map(c => ({ ...c, status: c.status || 'todo' as TaskStatus }));

    if (viewFilter === 'today') {
      items = items.filter(c => c.todayDate === todayStr);
    } else if (viewFilter === 'sprint' && selectedSprintId) {
      items = items.filter(c => c.sprintId === selectedSprintId);
    }

    return items;
  }, [data.checklistItems, parentIds, viewFilter, todayStr, selectedSprintId]);

  const grouped: Record<TaskStatus, ChecklistItem[]> = {
    'todo': allChecklist.filter(c => c.status === 'todo'),
    'in-progress': allChecklist.filter(c => c.status === 'in-progress'),
    'done': allChecklist.filter(c => c.status === 'done'),
  };

  const getParent = (itemId: string) => data.items.find(i => i.id === itemId);
  const getSection = (sectionId?: string) => sectionId ? data.sections.find(s => s.id === sectionId) : undefined;
  const getCategoryPath = (category: Category) =>
    category === 'course' ? '/courses' : category === 'project' ? '/projects' : '/other';

  const activeItem = activeId ? allChecklist.find(c => c.id === activeId) : null;
  const activeParent = activeItem ? getParent(activeItem.parentItemId) : null;

  const handleDragStart = (event: DragStartEvent) => setActiveId(event.active.id as string);
  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveId(null);
    if (!over) return;
    const targetStatus = columns.find(c => c.status === over.id)?.status;
    if (targetStatus) {
      const item = allChecklist.find(c => c.id === active.id);
      if (item && item.status !== targetStatus) setChecklistItemStatus(item.id, targetStatus);
    }
  };

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold">Board</h1>
        <div className="flex gap-1 text-xs">
          {(['all', 'course', 'project', 'other'] as const).map(f => (
            <button
              key={f}
              onClick={() => setFilterCategory(f)}
              className={`px-2.5 py-1 rounded-md transition-colors ${
                filterCategory === f ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'
              }`}
            >
              {f === 'all' ? 'All' : f.charAt(0).toUpperCase() + f.slice(1) + 's'}
            </button>
          ))}
        </div>
      </div>

      {/* View filter bar */}
      <div className="flex items-center gap-2 mb-4 flex-wrap">
        <div className="flex gap-1 text-xs">
          {([
            { key: 'all', label: 'All Tasks', icon: null },
            { key: 'today', label: 'Today Only', icon: CalendarDays },
            { key: 'sprint', label: 'Sprint', icon: Zap },
          ] as const).map(f => (
            <button
              key={f.key}
              onClick={() => {
                setViewFilter(f.key);
                if (f.key === 'sprint' && activeSprints.length > 0 && !selectedSprintId) {
                  setSelectedSprintId(activeSprints[0].id);
                }
              }}
              className={`px-2.5 py-1 rounded-md transition-colors inline-flex items-center gap-1 ${
                viewFilter === f.key ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'
              }`}
            >
              {f.icon && <f.icon className="w-3 h-3" />}
              {f.label}
            </button>
          ))}
        </div>
        {viewFilter === 'sprint' && (
          <select
            value={selectedSprintId}
            onChange={e => setSelectedSprintId(e.target.value)}
            className="text-xs border border-border rounded-md px-2 py-1 bg-background"
          >
            <option value="">Select sprint...</option>
            {activeSprints.map(s => (
              <option key={s.id} value={s.id}>{s.title}</option>
            ))}
          </select>
        )}
      </div>

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {columns.map(col => (
            <DroppableColumn key={col.status} col={col} items={grouped[col.status]} getParent={getParent} getSection={getSection} getCategoryPath={getCategoryPath} onStatusChange={setChecklistItemStatus} />
          ))}
        </div>

        <DragOverlay>
          {activeItem && activeParent ? (
            <div className="p-3 rounded-md bg-background border-2 border-primary/30 shadow-lg max-w-xs">
              <p className="text-sm font-medium">{activeItem.title}</p>
              <span className={`text-xs px-1.5 py-0.5 rounded category-badge-${activeParent.category} mt-1 inline-block`}>
                {activeParent.title}
              </span>
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      {/* Summary */}
      <div className="mt-6 flex items-center gap-4 text-xs text-muted-foreground">
        <span>Total: {allChecklist.length}</span>
        <span>To-Do: {grouped.todo.length}</span>
        <span>In Progress: {grouped['in-progress'].length}</span>
        <span>Done: {grouped.done.length}</span>
        {allChecklist.length > 0 && (
          <span className="ml-auto font-mono">
            {Math.round((grouped.done.length / allChecklist.length) * 100)}% complete
          </span>
        )}
      </div>
    </div>
  );
}

// ── Droppable Column ──────────────────────────────────────────────────────────

function DroppableColumn({ col, items, getParent, getSection, getCategoryPath, onStatusChange }: {
  col: typeof columns[0];
  items: ChecklistItem[];
  getParent: (id: string) => any;
  getSection: (id?: string) => any;
  getCategoryPath: (cat: Category) => string;
  onStatusChange: (id: string, status: TaskStatus) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: col.status });

  return (
    <div
      ref={setNodeRef}
      className={`rounded-lg border-2 ${col.colorClass} ${isOver ? 'bg-primary/5 border-primary/40' : 'bg-card/50'} min-h-[300px] flex flex-col transition-colors`}
    >
      <div className="flex items-center gap-2 px-3 py-3 border-b border-border">
        <col.icon className="w-4 h-4" />
        <span className="text-sm font-semibold">{col.label}</span>
        <span className="ml-auto text-xs text-muted-foreground font-mono">{items.length}</span>
      </div>

      <div className="flex-1 p-2 space-y-2 overflow-y-auto max-h-[60vh]">
        {items.map(item => {
          const parent = getParent(item.parentItemId);
          if (!parent) return null;
          return (
            <DraggableBoardCard
              key={item.id}
              item={item}
              parentTitle={parent.title}
              parentCategory={parent.category}
              parentPath={`${getCategoryPath(parent.category)}/${parent.id}`}
              sectionName={getSection(item.parentSectionId)?.title}
              onStatusChange={(status) => onStatusChange(item.id, status)}
              currentStatus={col.status}
            />
          );
        })}
        {items.length === 0 && (
          <p className="text-xs text-muted-foreground text-center py-8">No items</p>
        )}
      </div>
    </div>
  );
}

// ── Draggable Card ────────────────────────────────────────────────────────────

interface BoardCardProps {
  item: ChecklistItem;
  parentTitle: string;
  parentCategory: Category;
  parentPath: string;
  sectionName?: string;
  onStatusChange: (status: TaskStatus) => void;
  currentStatus: TaskStatus;
}

function DraggableBoardCard(props: BoardCardProps) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: props.item.id });
  const style = {
    transform: transform ? `translate(${transform.x}px, ${transform.y}px)` : undefined,
    opacity: isDragging ? 0.3 : 1,
  };

  return (
    <div ref={setNodeRef} style={style}>
      <BoardCard {...props} dragHandleProps={{ ...attributes, ...listeners }} />
    </div>
  );
}

function BoardCard({ item, parentTitle, parentCategory, parentPath, sectionName, onStatusChange, currentStatus, dragHandleProps }: BoardCardProps & { dragHandleProps?: any }) {
  const statusActions: Record<TaskStatus, { targets: TaskStatus[] }> = {
    'todo': { targets: ['in-progress', 'done'] },
    'in-progress': { targets: ['todo', 'done'] },
    'done': { targets: ['todo', 'in-progress'] },
  };

  const actions = statusActions[currentStatus];

  const videoUrl = item.metadata?.videoId
    ? `https://youtube.com/watch?v=${item.metadata.videoId}${item.metadata.timestamp ? `&t=${item.metadata.timestamp}` : ''}`
    : item.metadata?.videoUrl;

  return (
    <div className="p-3 rounded-md bg-background border border-border hover:border-primary/20 transition-all shadow-sm">
      <div className="flex items-start gap-1.5">
        <button
          {...dragHandleProps}
          className="mt-0.5 p-0.5 text-muted-foreground/40 hover:text-muted-foreground cursor-grab active:cursor-grabbing touch-none shrink-0"
        >
          <GripVertical className="w-3.5 h-3.5" />
        </button>
        <p className={`flex-1 text-sm font-medium ${currentStatus === 'done' ? 'line-through text-muted-foreground/60' : ''}`}>
          {item.title}
        </p>
      </div>
      <div className="flex items-center gap-1 mt-1 flex-wrap">
        {item.todayDate && (
          <span className="text-xs px-1.5 py-0.5 rounded bg-primary/10 text-primary font-medium inline-flex items-center gap-0.5">
            <CalendarDays className="w-3 h-3" /> Today
          </span>
        )}
        {item.sprintId && (
          <span className="text-xs px-1.5 py-0.5 rounded bg-accent/10 text-accent-foreground font-medium inline-flex items-center gap-0.5">
            <Zap className="w-3 h-3" /> Sprint
          </span>
        )}
      </div>

      <div className="flex items-center gap-2 mt-2">
        <Link
          to={parentPath}
          onClick={e => e.stopPropagation()}
          className={`text-xs px-1.5 py-0.5 rounded category-badge-${parentCategory} hover:opacity-80 transition-opacity`}
        >
          {[parentTitle, sectionName].filter(Boolean).join(' › ')}
        </Link>
        {item.metadata?.duration && (
          <span className="text-xs text-muted-foreground font-mono">{item.metadata.duration}</span>
        )}
        {videoUrl && (
          <a href={videoUrl} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-primary ml-auto" onClick={e => e.stopPropagation()}>
            <ExternalLink className="w-3 h-3" />
          </a>
        )}
      </div>

      <div className="flex gap-1 mt-2">
        {actions.targets.map(target => {
          const col = columns.find(c => c.status === target)!;
          return (
            <button
              key={target}
              onClick={(e) => { e.stopPropagation(); onStatusChange(target); }}
              className="text-xs px-2 py-1 rounded bg-muted hover:bg-muted-foreground/15 text-muted-foreground hover:text-foreground transition-colors"
            >
              → {col.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
