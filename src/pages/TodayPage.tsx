import { useState, useMemo, useEffect } from 'react';
import { useApp } from '@/context/AppContext';
import { useUserProfile } from '@/context/UserProfileContext';
import { DailyTask, ChecklistItem, TaskStatus, TemplateTask } from '@/types';
import { format, addDays, subDays, isToday, isYesterday, isTomorrow } from 'date-fns';
import { ChevronLeft, ChevronRight, Plus, Trash2, Circle, Clock, CheckCircle2, GripVertical, Search, CalendarDays, ExternalLink, Hand, Repeat, Settings2, ArrowRight, ArrowLeft } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import TimePicker from '@/components/TimePicker';
import { useIsMobile } from '@/hooks/use-mobile';
import { DndContext, closestCenter, PointerSensor, TouchSensor, useSensor, useSensors, DragEndEvent } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy, arrayMove, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function formatDateKey(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}

function getDateLabel(date: Date): string {
  if (isToday(date)) return 'Today';
  if (isYesterday(date)) return 'Yesterday';
  if (isTomorrow(date)) return 'Tomorrow';
  return format(date, 'EEEE');
}

const statusConfig: Record<TaskStatus, { icon: typeof Circle; label: string; className: string; next: TaskStatus }> = {
  'todo': { icon: Circle, label: 'To-Do', className: 'text-muted-foreground hover:text-foreground', next: 'in-progress' },
  'in-progress': { icon: Clock, label: 'In Progress', className: 'text-warning', next: 'done' },
  'done': { icon: CheckCircle2, label: 'Done', className: 'text-accent', next: 'todo' },
};

export default function TodayPage() {
  const { data, getDailyTasks, createDailyTask, updateDailyTask, deleteDailyTask, reorderDailyTasks, updateChecklistItem, setChecklistItemStatus, applyTemplatesForDate } = useApp();
  const { profile } = useUserProfile();
  const isMobile = useIsMobile();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showTemplateDialog, setShowTemplateDialog] = useState(false);
  const [slideDirection, setSlideDirection] = useState<'left' | 'right'>('right');
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [scrollMode, setScrollMode] = useState(false);

  const dateKey = formatDateKey(currentDate);

  // Auto-apply templates when date changes
  useEffect(() => {
    applyTemplatesForDate(dateKey);
  }, [dateKey]);

  // Linked checklist items flagged for this date
  const linkedItems = useMemo(() =>
    data.checklistItems
      .filter(c => c.todayDate === dateKey)
      .sort((a, b) => {
        // Sort by scheduled time first, then by order
        if (a.scheduledTime && b.scheduledTime) return a.scheduledTime.localeCompare(b.scheduledTime);
        if (a.scheduledTime) return -1;
        if (b.scheduledTime) return 1;
        return a.order - b.order;
      }),
    [data.checklistItems, dateKey]
  );

  // Standalone daily tasks
  const standaloneTasks = useMemo(() => {
    const tasks = getDailyTasks(dateKey);
    return tasks.sort((a, b) => {
      if (a.scheduledTime && b.scheduledTime) return a.scheduledTime.localeCompare(b.scheduledTime);
      if (a.scheduledTime) return -1;
      if (b.scheduledTime) return 1;
      return a.order - b.order;
    });
  }, [getDailyTasks, dateKey, data.dailyTasks]);

  // Unified entries with IDs for DnD
  type TodayEntry = { type: 'linked'; item: ChecklistItem } | { type: 'standalone'; task: DailyTask };
  const allEntries: TodayEntry[] = useMemo(() => [
    ...linkedItems.map(item => ({ type: 'linked' as const, item })),
    ...standaloneTasks.map(task => ({ type: 'standalone' as const, task })),
  ], [linkedItems, standaloneTasks]);

  const allEntryIds = useMemo(() =>
    allEntries.map(e => e.type === 'linked' ? `linked-${e.item.id}` : `standalone-${e.task.id}`),
    [allEntries]
  );

  const doneCount = allEntries.filter(e =>
    e.type === 'linked' ? e.item.status === 'done' : e.task.isDone
  ).length;

  const getSectionName = (item: ChecklistItem) => {
    if (!item.parentSectionId) return undefined;
    return data.sections.find(s => s.id === item.parentSectionId)?.title;
  };

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 5 } })
  );

  const goToPrev = () => { setSlideDirection('left'); setCurrentDate(prev => subDays(prev, 1)); };
  const goToNext = () => { setSlideDirection('right'); setCurrentDate(prev => addDays(prev, 1)); };
  const goToDate = (date: Date | undefined) => {
    if (!date) return;
    setSlideDirection(date > currentDate ? 'right' : 'left');
    setCurrentDate(date);
    setCalendarOpen(false);
  };

  const handleLinkedStatusChange = (itemId: string, newStatus: TaskStatus) => {
    setChecklistItemStatus(itemId, newStatus);
  };

  const handleRemoveFromToday = (itemId: string) => {
    updateChecklistItem(itemId, { todayDate: undefined });
  };

  const handleTransferToTomorrow = (entry: TodayEntry) => {
    const tomorrowKey = formatDateKey(addDays(currentDate, 1));
    if (entry.type === 'linked') {
      updateChecklistItem(entry.item.id, { todayDate: tomorrowKey });
    } else {
      updateDailyTask(entry.task.id, { date: tomorrowKey });
    }
  };

  const handleTransferToYesterday = (entry: TodayEntry) => {
    const yesterdayKey = formatDateKey(subDays(currentDate, 1));
    if (entry.type === 'linked') {
      updateChecklistItem(entry.item.id, { todayDate: yesterdayKey });
    } else {
      updateDailyTask(entry.task.id, { date: yesterdayKey });
    }
  };

  const handleStandaloneToggle = (task: DailyTask) => {
    updateDailyTask(task.id, { isDone: !task.isDone });
  };

  const handleDragEndLinked = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const activeId = (active.id as string).replace('linked-', '');
    const overId = (over.id as string).replace('linked-', '');
    const oldIndex = linkedItems.findIndex(i => i.id === activeId);
    const newIndex = linkedItems.findIndex(i => i.id === overId);
    if (oldIndex === -1 || newIndex === -1) return;
    const reordered = arrayMove(linkedItems, oldIndex, newIndex);
    // Update order for each linked item
    reordered.forEach((item, idx) => {
      updateChecklistItem(item.id, { order: idx });
    });
  };

  const handleDragEndStandalone = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const activeId = (active.id as string).replace('standalone-', '');
    const overId = (over.id as string).replace('standalone-', '');
    const oldIndex = standaloneTasks.findIndex(t => t.id === activeId);
    const newIndex = standaloneTasks.findIndex(t => t.id === overId);
    if (oldIndex === -1 || newIndex === -1) return;
    const reordered = arrayMove(standaloneTasks, oldIndex, newIndex);
    reorderDailyTasks(reordered.map(t => t.id));
  };

  const handleMarkAllDone = () => {
    linkedItems.forEach(item => {
      if (item.status !== 'done') setChecklistItemStatus(item.id, 'done');
    });
    standaloneTasks.forEach(task => {
      if (!task.isDone) updateDailyTask(task.id, { isDone: true });
    });
  };

  const handleClearCompleted = () => {
    linkedItems.forEach(item => {
      if (item.status === 'done') updateChecklistItem(item.id, { todayDate: undefined });
    });
    standaloneTasks.forEach(task => {
      if (task.isDone) deleteDailyTask(task.id);
    });
  };

  const dateLabel = getDateLabel(currentDate);
  const dateFormatted = format(currentDate, 'MMM d, yyyy');

  // Count templates
  const templateCount = (data.templateTasks || []).length;

  const linkedEntryIds = linkedItems.map(i => `linked-${i.id}`);
  const standaloneEntryIds = standaloneTasks.map(t => `standalone-${t.id}`);

  const taskListContent = (
    <>
      {allEntries.length === 0 ? (
        <div className="text-center py-20">
          <div className="text-4xl mb-3">☀️</div>
          <p className="text-muted-foreground text-sm mb-1">No tasks for this day</p>
          <p className="text-muted-foreground/60 text-xs">Add tasks from your projects, courses, or create new ones</p>
        </div>
      ) : (
        <div className="space-y-1">
          {/* Bulk actions */}
          <div className="flex items-center gap-2 mb-2">
            <button
              onClick={handleMarkAllDone}
              className="text-xs px-2 py-1 rounded-md bg-muted text-muted-foreground hover:text-foreground transition-colors"
            >
              ✓ Mark all done
            </button>
            {doneCount > 0 && (
              <button
                onClick={handleClearCompleted}
                className="text-xs px-2 py-1 rounded-md bg-muted text-muted-foreground hover:text-destructive transition-colors"
              >
                Clear completed
              </button>
            )}
          </div>

          {linkedItems.length > 0 && (
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEndLinked}>
              <SortableContext items={linkedEntryIds} strategy={verticalListSortingStrategy}>
                <div className="space-y-0.5">
                  {linkedItems.map(item => {
                    const parent = data.items.find(i => i.id === item.parentItemId);
                    const sectionName = getSectionName(item);
                    return (
                      <SortableLinkedRow
                        key={item.id}
                        item={item}
                        parentTitle={parent?.title}
                        parentCategory={parent?.category}
                        sectionName={sectionName}
                        onStatusChange={(s) => handleLinkedStatusChange(item.id, s)}
                        onRemove={() => handleRemoveFromToday(item.id)}
                        onTransferTomorrow={() => handleTransferToTomorrow({ type: 'linked', item })}
                        onTransferYesterday={() => handleTransferToYesterday({ type: 'linked', item })}
                        onTimeChange={(time) => updateChecklistItem(item.id, { scheduledTime: time })}
                        scrollMode={scrollMode}
                      />
                    );
                  })}
                </div>
              </SortableContext>
            </DndContext>
          )}

          {linkedItems.length > 0 && standaloneTasks.length > 0 && (
            <div className="flex items-center gap-2 py-2">
              <div className="flex-1 h-px bg-border" />
              <span className="text-xs text-muted-foreground/50">standalone</span>
              <div className="flex-1 h-px bg-border" />
            </div>
          )}

          {standaloneTasks.length > 0 && (
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEndStandalone}>
              <SortableContext items={standaloneEntryIds} strategy={verticalListSortingStrategy}>
                {standaloneTasks.map(task => (
                  <SortableDailyTaskRow
                    key={task.id}
                    task={task}
                    isTemplate={!!task.templateId}
                    onToggle={() => handleStandaloneToggle(task)}
                    onDelete={() => deleteDailyTask(task.id)}
                    onTransferTomorrow={() => handleTransferToTomorrow({ type: 'standalone', task })}
                    onTransferYesterday={() => handleTransferToYesterday({ type: 'standalone', task })}
                    onTimeChange={(time) => updateDailyTask(task.id, { scheduledTime: time })}
                    scrollMode={scrollMode}
                  />
                ))}
              </SortableContext>
            </DndContext>
          )}
        </div>
      )}
    </>
  );

  return (
    <div className="animate-fade-in max-w-2xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-1">
          <button onClick={goToPrev} className="p-2 rounded-lg hover:bg-muted transition-colors">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
            <PopoverTrigger asChild>
              <button className="flex flex-col items-center px-4 py-1 rounded-lg hover:bg-muted transition-colors">
                <span className="text-2xl font-bold tracking-tight">{dateLabel}</span>
                <span className="text-xs text-muted-foreground font-mono">{dateFormatted}</span>
              </button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="center">
              <Calendar mode="single" selected={currentDate} onSelect={goToDate} initialFocus className={cn("p-3 pointer-events-auto")} />
            </PopoverContent>
          </Popover>
          <button onClick={goToNext} className="p-2 rounded-lg hover:bg-muted transition-colors">
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
        <div className="flex items-center gap-2">
          {allEntries.length > 0 && (
            <span className="text-xs text-muted-foreground font-mono">{doneCount}/{allEntries.length}</span>
          )}
          {/* Template button */}
          <button
            onClick={() => setShowTemplateDialog(true)}
            className={cn(
              "p-2 rounded-lg transition-colors relative",
              "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
            title="Manage recurring templates"
          >
            <Repeat className="w-4 h-4" />
            {templateCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-primary text-primary-foreground text-[9px] flex items-center justify-center font-bold">
                {templateCount}
              </span>
            )}
          </button>
          {/* Scroll mode toggle for mobile */}
          {isMobile && allEntries.length > 0 && (
            <button
              onClick={() => setScrollMode(!scrollMode)}
              className={cn(
                "p-2 rounded-lg transition-colors",
                scrollMode ? "bg-primary/15 text-primary" : "text-muted-foreground hover:bg-muted"
              )}
              title={scrollMode ? "Scroll mode (tap to switch to drag)" : "Drag mode (tap to switch to scroll)"}
            >
              <Hand className="w-4 h-4" />
            </button>
          )}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-muted/50">
            <Avatar className="w-6 h-6">
              {profile.imageUrl ? <AvatarImage src={profile.imageUrl} alt={profile.name} /> : null}
              <AvatarFallback className="text-xs font-bold bg-primary/20 text-primary">
                {profile.name?.charAt(0)?.toUpperCase() || '?'}
              </AvatarFallback>
            </Avatar>
            <span className="text-sm font-medium">{profile.name}</span>
          </div>
        </div>
      </div>

      {/* Progress bar */}
      {allEntries.length > 0 && (
        <div className="mb-6">
          <div className="progress-bar">
            <div className="progress-bar-fill" style={{ width: `${(doneCount / allEntries.length) * 100}%` }} />
          </div>
        </div>
      )}

      {/* Task list */}
      <AnimatePresence mode="wait">
        <motion.div
          key={dateKey}
          initial={{ opacity: 0, x: slideDirection === 'right' ? 40 : -40 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: slideDirection === 'right' ? -40 : 40 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
        >
          {taskListContent}
        </motion.div>
      </AnimatePresence>

      {/* Add button */}
      <div className="mt-6">
        <button
          onClick={() => setShowAddDialog(true)}
          className="flex items-center gap-2 px-4 py-3 w-full rounded-lg border border-dashed border-border hover:border-primary/30 hover:bg-muted/30 transition-all text-sm text-muted-foreground hover:text-foreground"
        >
          <Plus className="w-4 h-4" />
          Add task
        </button>
      </div>

      <AddDailyTaskDialog open={showAddDialog} onOpenChange={setShowAddDialog} date={dateKey} existingCount={standaloneTasks.length} />
      <TemplateManagerDialog open={showTemplateDialog} onOpenChange={setShowTemplateDialog} />
    </div>
  );
}

// Sortable linked checklist item row
function SortableLinkedRow({ item, parentTitle, parentCategory, sectionName, onStatusChange, onRemove, onTransferTomorrow, onTransferYesterday, onTimeChange, scrollMode }: {
  item: ChecklistItem;
  parentTitle?: string;
  parentCategory?: string;
  sectionName?: string;
  onStatusChange: (status: TaskStatus) => void;
  onRemove: () => void;
  onTransferTomorrow: () => void;
  onTransferYesterday: () => void;
  onTimeChange: (time: string | undefined) => void;
  scrollMode: boolean;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: `linked-${item.id}`,
    disabled: scrollMode,
  });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
    zIndex: isDragging ? 50 : undefined,
  };

  const status = item.status || 'todo';
  const config = statusConfig[status];
  const StatusIcon = config.icon;

  const videoUrl = item.metadata?.videoUrl || (item.metadata?.videoId
    ? `https://www.youtube.com/watch?v=${item.metadata.videoId}${item.metadata.timestamp ? `&t=${item.metadata.timestamp}s` : ''}`
    : undefined);

  const contextParts = [parentTitle, sectionName].filter(Boolean);
  const contextLabel = contextParts.join(' › ');

  return (
    <motion.div
      ref={setNodeRef}
      style={style}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="group flex items-center gap-2 px-3 py-3 rounded-lg hover:bg-muted/40 transition-colors"
    >
      {!scrollMode && (
        <button
          {...attributes}
          {...listeners}
          className="shrink-0 cursor-grab active:cursor-grabbing text-muted-foreground/30 hover:text-muted-foreground transition-colors touch-none"
        >
          <GripVertical className="w-4 h-4" />
        </button>
      )}

      <button
        onClick={() => onStatusChange(config.next)}
        className={`shrink-0 transition-all ${config.className}`}
        title={`${config.label} → ${statusConfig[config.next].label}`}
      >
        <StatusIcon className="w-5 h-5" />
      </button>

      <div className="flex-1 min-w-0">
        <span className={`text-sm ${status === 'done' ? 'line-through text-muted-foreground/50' : ''}`}>
          {item.title}
        </span>
        {contextLabel && (
          <p className="text-xs mt-0.5 truncate">
            <span className={parentCategory ? `category-badge-${parentCategory}` : 'bg-muted text-muted-foreground'} style={{ padding: '1px 6px', borderRadius: '4px', fontSize: '10px' }}>
              {contextLabel}
            </span>
          </p>
        )}
      </div>

      {status === 'in-progress' && (
        <span className="text-xs px-1.5 py-0.5 rounded bg-warning/15 text-warning font-medium shrink-0">IP</span>
      )}

      {item.metadata?.duration && (
        <span className="text-xs text-muted-foreground font-mono shrink-0">{item.metadata.duration}</span>
      )}

      <TimePicker value={item.scheduledTime} onChange={onTimeChange} />

      {videoUrl && (
        <a
          href={videoUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="shrink-0 text-muted-foreground hover:text-primary transition-all"
          title="Open video"
          onClick={e => e.stopPropagation()}
        >
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      )}

      <button
        onClick={onTransferYesterday}
        className="shrink-0 opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-primary transition-all"
        title="Move to yesterday"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
      </button>

      <button
        onClick={onTransferTomorrow}
        className="shrink-0 opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-primary transition-all"
        title="Move to tomorrow"
      >
        <ArrowRight className="w-3.5 h-3.5" />
      </button>

      <button
        onClick={onRemove}
        className="shrink-0 opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-all"
        title="Remove from today"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>
    </motion.div>
  );
}

// Sortable standalone daily task row
function SortableDailyTaskRow({ task, isTemplate, onToggle, onDelete, onTransferTomorrow, onTransferYesterday, onTimeChange, scrollMode }: {
  task: DailyTask;
  isTemplate: boolean;
  onToggle: () => void;
  onDelete: () => void;
  onTransferTomorrow: () => void;
  onTransferYesterday: () => void;
  onTimeChange: (time: string | undefined) => void;
  scrollMode: boolean;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: `standalone-${task.id}`,
    disabled: scrollMode,
  });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
    zIndex: isDragging ? 50 : undefined,
  };

  return (
    <motion.div
      ref={setNodeRef}
      style={style}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="group flex items-center gap-2 px-3 py-3 rounded-lg hover:bg-muted/40 transition-colors"
    >
      {!scrollMode && (
        <button
          {...attributes}
          {...listeners}
          className="shrink-0 cursor-grab active:cursor-grabbing text-muted-foreground/30 hover:text-muted-foreground transition-colors touch-none"
        >
          <GripVertical className="w-4 h-4" />
        </button>
      )}

      <button onClick={onToggle} className="shrink-0 transition-all">
        {task.isDone ? (
          <CheckCircle2 className="w-5 h-5 text-accent" />
        ) : (
          <Circle className="w-5 h-5 text-muted-foreground hover:text-foreground" />
        )}
      </button>

      <div className="flex-1 min-w-0">
        <span className={`text-sm ${task.isDone ? 'line-through text-muted-foreground/50' : ''}`}>
          {task.title}
        </span>
      </div>

      {isTemplate && (
        <span title="From template">
          <Repeat className="w-3 h-3 text-muted-foreground/40 shrink-0" />
        </span>
      )}

      <TimePicker value={task.scheduledTime} onChange={onTimeChange} />

      <button
        onClick={onTransferYesterday}
        className="shrink-0 opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-primary transition-all"
        title="Move to yesterday"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
      </button>

      <button
        onClick={onTransferTomorrow}
        className="shrink-0 opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-primary transition-all"
        title="Move to tomorrow"
      >
        <ArrowRight className="w-3.5 h-3.5" />
      </button>

      <button
        onClick={onDelete}
        className="shrink-0 opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-all"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>
    </motion.div>
  );
}

// Template Manager Dialog
function TemplateManagerDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { data, createTemplateTask, deleteTemplateTask, updateTemplateTask } = useApp();
  const [tab, setTab] = useState<'daily' | 'weekly'>('daily');
  const [newTitle, setNewTitle] = useState('');
  const [selectedDay, setSelectedDay] = useState(1); // Monday by default

  const templates = data.templateTasks || [];
  const dailyTemplates = templates.filter(t => t.type === 'daily').sort((a, b) => a.order - b.order);
  const weeklyTemplates = templates.filter(t => t.type === 'weekly').sort((a, b) => {
    if (a.dayOfWeek !== b.dayOfWeek) return (a.dayOfWeek || 0) - (b.dayOfWeek || 0);
    return a.order - b.order;
  });

  // Group weekly templates by day
  const weeklyByDay: Record<number, TemplateTask[]> = {};
  for (let d = 0; d < 7; d++) weeklyByDay[d] = [];
  weeklyTemplates.forEach(t => {
    const day = t.dayOfWeek ?? 0;
    weeklyByDay[day].push(t);
  });

  const handleAddDaily = () => {
    if (!newTitle.trim()) return;
    createTemplateTask({
      title: newTitle.trim(),
      type: 'daily',
      order: dailyTemplates.length,
    });
    setNewTitle('');
  };

  const handleAddWeekly = () => {
    if (!newTitle.trim()) return;
    createTemplateTask({
      title: newTitle.trim(),
      type: 'weekly',
      dayOfWeek: selectedDay,
      order: (weeklyByDay[selectedDay] || []).length,
    });
    setNewTitle('');
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Repeat className="w-5 h-5" />
            Recurring Templates
          </DialogTitle>
        </DialogHeader>

        <div className="flex gap-1 p-1 bg-muted rounded-lg">
          <button
            onClick={() => setTab('daily')}
            className={`flex-1 text-sm py-1.5 rounded-md transition-colors ${tab === 'daily' ? 'bg-background shadow-sm font-medium' : 'text-muted-foreground hover:text-foreground'}`}
          >
            Every Day
          </button>
          <button
            onClick={() => setTab('weekly')}
            className={`flex-1 text-sm py-1.5 rounded-md transition-colors ${tab === 'weekly' ? 'bg-background shadow-sm font-medium' : 'text-muted-foreground hover:text-foreground'}`}
          >
            Weekly
          </button>
        </div>

        {tab === 'daily' && (
          <div className="flex flex-col gap-3 flex-1 overflow-hidden">
            <p className="text-xs text-muted-foreground">These tasks will appear automatically every day.</p>

            <div className="flex-1 overflow-y-auto space-y-0.5 max-h-[40vh]">
              {dailyTemplates.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">No daily templates yet</p>
              ) : (
                dailyTemplates.map(t => (
                  <TemplateRow key={t.id} template={t} onDelete={() => deleteTemplateTask(t.id)} />
                ))
              )}
            </div>

            <div className="flex gap-2">
              <Input
                value={newTitle}
                onChange={e => setNewTitle(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') handleAddDaily(); }}
                placeholder="New daily task..."
                className="flex-1"
              />
              <Button onClick={handleAddDaily} disabled={!newTitle.trim()} size="sm">
                <Plus className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}

        {tab === 'weekly' && (
          <div className="flex flex-col gap-3 flex-1 overflow-hidden">
            <p className="text-xs text-muted-foreground">These tasks will appear on their assigned day each week.</p>

            {/* Day selector for adding */}
            <div className="flex gap-1">
              {DAY_SHORT.map((name, i) => (
                <button
                  key={i}
                  onClick={() => setSelectedDay(i)}
                  className={cn(
                    "flex-1 text-xs py-1.5 rounded-md transition-colors font-medium",
                    selectedDay === i
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground hover:text-foreground"
                  )}
                >
                  {name}
                </button>
              ))}
            </div>

            <div className="flex gap-2">
              <Input
                value={newTitle}
                onChange={e => setNewTitle(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') handleAddWeekly(); }}
                placeholder={`New task for ${DAY_NAMES[selectedDay]}...`}
                className="flex-1"
              />
              <Button onClick={handleAddWeekly} disabled={!newTitle.trim()} size="sm">
                <Plus className="w-4 h-4" />
              </Button>
            </div>

            <div className="flex-1 overflow-y-auto max-h-[40vh] space-y-3">
              {DAY_NAMES.map((dayName, dayIndex) => {
                const dayTasks = weeklyByDay[dayIndex];
                if (dayTasks.length === 0) return null;
                return (
                  <div key={dayIndex}>
                    <p className="text-xs font-semibold text-muted-foreground mb-1 uppercase tracking-wider">{dayName}</p>
                    <div className="space-y-0.5">
                      {dayTasks.map(t => (
                        <TemplateRow key={t.id} template={t} onDelete={() => deleteTemplateTask(t.id)} />
                      ))}
                    </div>
                  </div>
                );
              })}
              {weeklyTemplates.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-8">No weekly templates yet</p>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function TemplateRow({ template, onDelete }: { template: TemplateTask; onDelete: () => void }) {
  const { updateTemplateTask } = useApp();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(template.title);

  const handleSave = () => {
    if (draft.trim()) updateTemplateTask(template.id, { title: draft.trim() });
    setEditing(false);
  };

  return (
    <div className="group flex items-center gap-2 px-3 py-2 rounded-md hover:bg-muted/40 transition-colors">
      <Repeat className="w-3.5 h-3.5 text-muted-foreground/50 shrink-0" />
      {editing ? (
        <input
          value={draft}
          onChange={e => setDraft(e.target.value)}
          onBlur={handleSave}
          onKeyDown={e => { if (e.key === 'Enter') handleSave(); if (e.key === 'Escape') setEditing(false); }}
          className="flex-1 bg-transparent border-b border-primary/30 outline-none text-sm py-0.5"
          autoFocus
        />
      ) : (
        <span
          className="flex-1 text-sm cursor-default"
          onDoubleClick={() => { setDraft(template.title); setEditing(true); }}
        >
          {template.title}
        </span>
      )}
      <button
        onClick={onDelete}
        className="shrink-0 opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-all"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

// Add daily task dialog
function AddDailyTaskDialog({ open, onOpenChange, date, existingCount }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  date: string;
  existingCount: number;
}) {
  const { data, createDailyTask, updateChecklistItem } = useApp();
  const [tab, setTab] = useState<'pick' | 'new'>('pick');
  const [search, setSearch] = useState('');
  const [newTitle, setNewTitle] = useState('');

  const pickableItems = useMemo(() => {
    const q = search.toLowerCase();
    return data.checklistItems
      .filter(c => c.status === 'todo' && c.todayDate !== date)
      .map(c => {
        const parent = data.items.find(i => i.id === c.parentItemId);
        const section = c.parentSectionId ? data.sections.find(s => s.id === c.parentSectionId) : undefined;
        return { ...c, parentTitle: parent?.title || '', parentCategory: parent?.category, sectionTitle: section?.title };
      })
      .filter(c => !q || c.title.toLowerCase().includes(q) || c.parentTitle.toLowerCase().includes(q))
      .slice(0, 30);
  }, [data.checklistItems, data.items, data.sections, search, date]);

  const handlePickItem = (item: typeof pickableItems[0]) => {
    updateChecklistItem(item.id, { todayDate: date });
  };

  const handleCreateNew = () => {
    if (!newTitle.trim()) return;
    createDailyTask({
      date,
      title: newTitle.trim(),
      isDone: false,
      order: existingCount,
    });
    setNewTitle('');
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Add Task</DialogTitle>
        </DialogHeader>

        <div className="flex gap-1 p-1 bg-muted rounded-lg">
          <button
            onClick={() => setTab('pick')}
            className={`flex-1 text-sm py-1.5 rounded-md transition-colors ${tab === 'pick' ? 'bg-background shadow-sm font-medium' : 'text-muted-foreground hover:text-foreground'}`}
          >
            From Projects & Courses
          </button>
          <button
            onClick={() => setTab('new')}
            className={`flex-1 text-sm py-1.5 rounded-md transition-colors ${tab === 'new' ? 'bg-background shadow-sm font-medium' : 'text-muted-foreground hover:text-foreground'}`}
          >
            New Task
          </button>
        </div>

        {tab === 'pick' && (
          <div className="flex flex-col gap-3 flex-1 overflow-hidden">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search to-do tasks..." className="pl-9" autoFocus />
            </div>
            <div className="flex-1 overflow-y-auto space-y-0.5 max-h-[40vh]">
              {pickableItems.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">No to-do tasks found</p>
              ) : (
                pickableItems.map(item => (
                  <button
                    key={item.id}
                    onClick={() => handlePickItem(item)}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-left transition-colors hover:bg-muted/60"
                  >
                    <Plus className="w-4 h-4 shrink-0 text-muted-foreground" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm truncate">{item.title}</p>
                      {(item.parentTitle || item.sectionTitle) && (
                        <p className={`text-xs mt-0.5 ${item.parentCategory ? `category-badge-${item.parentCategory}` : 'text-muted-foreground'} inline-block px-1.5 py-0.5 rounded`}>
                          {[item.parentTitle, item.sectionTitle].filter(Boolean).join(' › ')}
                        </p>
                      )}
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        )}

        {tab === 'new' && (
          <div className="space-y-3">
            <Input
              value={newTitle}
              onChange={e => setNewTitle(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') handleCreateNew(); }}
              placeholder="What do you need to do?"
              autoFocus
            />
            <Button onClick={handleCreateNew} disabled={!newTitle.trim()} className="w-full">
              Add Task
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
