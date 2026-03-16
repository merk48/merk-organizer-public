import { useParams, useNavigate } from 'react-router-dom';
import { useApp } from '@/context/AppContext';
import { useAuth } from '@clerk/clerk-react';
import { useState, useRef } from 'react';
import { ChecklistItemRow, AddChecklistItem } from '@/components/ChecklistItem';
import { ProgressBar, CategoryBadge } from '@/components/ProgressBar';
import { ArrowLeft, Trash2, Edit2, Check, X, Plus, RefreshCw, Loader2, GripVertical, Link2, ListPlus, Sparkles, ArrowRightLeft, Copy, CheckSquare, FileDown, Tag, BookOpen, ClipboardPaste, Scissors } from 'lucide-react';
import { BulkAddTasksDialog } from '@/components/BulkAddTasksDialog';
import { AIGenerateTasksDialog } from '@/components/AIGenerateTasksDialog';
import { ImportTemplateDialog } from '@/components/ImportTemplateDialog';
import { ConvertSectionToCourseDialog } from '@/components/ConvertSectionToCourseDialog';
import { EditTagsDialog } from '@/components/EditTagsDialog';
import { TaskContextMenu, PasteTasksDialog, useTaskClipboard } from '@/components/TaskClipboard';
import { Category, Section, SourceType, ChecklistItem as ChecklistItemType, TaskStatus } from '@/types';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { AnimatePresence } from 'framer-motion';
import { useToast } from '@/hooks/use-toast';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger
} from '@/components/ui/alert-dialog';
import {
  DndContext, PointerSensor, useSensor, useSensors, DragEndEvent,
  DragOverlay, DragStartEvent, UniqueIdentifier,
  pointerWithin,
} from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy, arrayMove, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useDroppable } from '@dnd-kit/core';
import { Skeleton } from '@/components/ui/skeleton';

interface ItemDetailPageProps {
  category: Category;
}

// A droppable container for a section (or the "unsectioned" area)
function DroppableSection({ id, children }: { id: string; children: React.ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <div
      ref={setNodeRef}
      className={`min-h-[40px] transition-colors rounded-md ${isOver ? 'bg-primary/5 ring-1 ring-primary/20' : ''}`}
    >
      {children}
    </div>
  );
}

export default function ItemDetailPage({ category }: ItemDetailPageProps) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data, loading, deleteItem, updateItem, createSection, updateSection, deleteSection, createChecklistItem, createChecklistItems, reorderChecklistItems, reorderSections, updateChecklistItem, deleteChecklistItem } = useApp();
  const { getToken } = useAuth();
  const { toast } = useToast();

  const item = data.items.find(i => i.id === id);
  const sections = data.sections.filter(s => s.itemId === id).sort((a, b) => a.order - b.order);
  const checklistItems = data.checklistItems.filter(c => c.parentItemId === id).sort((a, b) => a.order - b.order);

  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState('');
  const [addingSectionName, setAddingSectionName] = useState('');
  const [showAddSection, setShowAddSection] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [showSourceDialog, setShowSourceDialog] = useState(false);
  const [showBulkAdd, setShowBulkAdd] = useState(false);
  const [showAIGenerate, setShowAIGenerate] = useState(false);
  const [showImportTemplate, setShowImportTemplate] = useState(false);
  const [bulkMoveMode, setBulkMoveMode] = useState(false);
  const [bulkDeleteMode, setBulkDeleteMode] = useState(false);
  const [selectedForMove, setSelectedForMove] = useState<Set<string>>(new Set());
  const [selectedForDelete, setSelectedForDelete] = useState<Set<string>>(new Set());
  const [moveTargetSection, setMoveTargetSection] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'all' | TaskStatus>('all');
  const [showEditTags, setShowEditTags] = useState(false);
  const [convertSection, setConvertSection] = useState<Section | null>(null);
  const [showPasteDialog, setShowPasteDialog] = useState(false);
  const { clipboard, copy: copyTasks, cut: cutTasks } = useTaskClipboard();

  // DnD state
  const [activeTaskId, setActiveTaskId] = useState<UniqueIdentifier | null>(null);
  const [activeSectionId, setActiveSectionId] = useState<UniqueIdentifier | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );

  const basePath = category === 'course' ? '/courses' : category === 'project' ? '/projects' : '/other';
  const hasSections = sections.length > 0;

  if (loading) {
    return (
      <div className="animate-fade-in space-y-6">
        <div className="flex items-center gap-3">
          <Skeleton className="h-8 w-8 rounded-md" />
          <Skeleton className="h-7 w-64" />
        </div>
        <Skeleton className="h-3 w-full rounded-full" />
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-9 w-full rounded-md" />
          ))}
        </div>
      </div>
    );
  }

  if (!item) {
    return (
      <div className="animate-fade-in text-center py-16">
        <p className="text-muted-foreground">Item not found</p>
        <button onClick={() => navigate(basePath)} className="text-primary text-sm hover:underline mt-2">Go back</button>
      </div>
    );
  }

  const handleDelete = () => {
    deleteItem(item.id);
    navigate(basePath);
  };

  const handleSaveTitle = () => {
    if (titleDraft.trim()) updateItem(item.id, { title: titleDraft.trim() });
    setEditingTitle(false);
  };

  const handleSync = async () => {
    if (!item.sourceUrl || !item.sourceType || item.sourceType === 'manual') return;
    setSyncing(true);
    try {
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const anonKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
      const token = await getToken();
      const res = await fetch(`${supabaseUrl}/functions/v1/youtube-fetch`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': anonKey,
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ sourceType: item.sourceType, sourceUrl: item.sourceUrl }),
      });
      const resData = await res.json();
      if (resData.error) throw new Error(resData.error);

      const existingKeys = new Set(
        checklistItems.map(c => {
          const vid = c.metadata?.videoId;
          const ts = c.metadata?.timestamp;
          return vid ? (ts ? `${vid}:${ts}` : vid) : null;
        }).filter(Boolean)
      );
      const newItems = (resData.items || []).filter((fi: any) => {
        const vid = fi.videoId;
        if (!vid) return true;
        const key = fi.timestamp ? `${vid}:${fi.timestamp}` : vid;
        return !existingKeys.has(key);
      });

      if (newItems.length > 0) {
        createChecklistItems(newItems.map((fi: any, i: number) => ({
          parentItemId: item.id,
          title: fi.title,
          order: checklistItems.length + i,
          isDone: false,
          status: 'todo' as const,
          metadata: { videoId: fi.videoId, videoUrl: fi.videoUrl, timestamp: fi.timestamp, duration: fi.duration },
        })));
      }
      toast({ title: 'Sync complete', description: newItems.length > 0 ? `Added ${newItems.length} new items` : 'No new items found' });
    } catch (err: any) {
      toast({ title: 'Sync failed', description: err.message, variant: 'destructive' });
    } finally {
      setSyncing(false);
    }
  };

  const handleAddSection = () => {
    if (!addingSectionName.trim()) return;
    createSection({ itemId: item.id, title: addingSectionName.trim(), order: sections.length });
    setAddingSectionName('');
    setShowAddSection(false);
  };


  // ── Cross-section task drag ─────────────────────────────────────────────────
  // Container id "unsectioned" means no section
  const UNSECTIONED = '__unsectioned__';

  const getTaskContainer = (taskId: string): string => {
    const task = checklistItems.find(c => c.id === taskId);
    if (!task) return UNSECTIONED;
    return task.parentSectionId || UNSECTIONED;
  };

  const handleTaskDragStart = (event: DragStartEvent) => {
    // Distinguish task vs section drag by checking if it's in checklistItems
    if (checklistItems.some(c => c.id === event.active.id)) {
      setActiveTaskId(event.active.id);
    } else {
      setActiveSectionId(event.active.id);
    }
  };

  const handleTaskDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveTaskId(null);
    setActiveSectionId(null);

    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    // --- Section reorder ---
    const activeIsSection = sections.some(s => s.id === activeId);
    if (activeIsSection) {
      if (activeId === overId) return;
      const oldIndex = sections.findIndex(s => s.id === activeId);
      const newIndex = sections.findIndex(s => s.id === overId);
      if (oldIndex !== -1 && newIndex !== -1) {
        const reordered = arrayMove(sections, oldIndex, newIndex);
        reorderSections(reordered.map(s => s.id));
      }
      return;
    }

    // --- Task cross-container drag ---
    // "over" can be: a task id, a section droppable id (section.id), or UNSECTIONED
    const overIsTask = checklistItems.some(c => c.id === overId);
    const overIsSection = sections.some(s => s.id === overId);

    let targetContainerId: string;
    if (overIsTask) {
      targetContainerId = getTaskContainer(overId);
    } else if (overId === UNSECTIONED) {
      targetContainerId = UNSECTIONED;
    } else if (overIsSection) {
      targetContainerId = overId;
    } else {
      return;
    }

    const sourceContainerId = getTaskContainer(activeId);

    if (sourceContainerId === targetContainerId) {
      // Same container — reorder
      const containerItems = checklistItems
        .filter(c => (c.parentSectionId || UNSECTIONED) === sourceContainerId)
        .sort((a, b) => a.order - b.order);
      const oldIndex = containerItems.findIndex(c => c.id === activeId);
      const newIndex = overIsTask
        ? containerItems.findIndex(c => c.id === overId)
        : containerItems.length - 1;
      if (oldIndex === -1 || newIndex === -1 || oldIndex === newIndex) return;
      const reordered = arrayMove(containerItems, oldIndex, newIndex);
      reorderChecklistItems(reordered.map(c => c.id));
    } else {
      // Different container — move task between sections
      const targetSectionId = targetContainerId === UNSECTIONED ? undefined : targetContainerId;
      const targetItems = checklistItems
        .filter(c => (c.parentSectionId || UNSECTIONED) === targetContainerId)
        .sort((a, b) => a.order - b.order);

      let insertAtOrder = targetItems.length;
      if (overIsTask) {
        const overTask = targetItems.find(c => c.id === overId);
        if (overTask) insertAtOrder = overTask.order;
      }

      updateChecklistItem(activeId, {
        parentSectionId: targetSectionId,
        order: insertAtOrder,
      });
    }
  };

  const toggleMoveSelect = (id: string) => {
    setSelectedForMove(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const handleBulkMove = () => {
    if (!moveTargetSection || selectedForMove.size === 0) return;
    const targetItems = checklistItems.filter(c => c.parentSectionId === moveTargetSection);
    const startOrder = targetItems.length;
    let idx = 0;
    selectedForMove.forEach((taskId) => {
      updateChecklistItem(taskId, { parentSectionId: moveTargetSection, order: startOrder + idx });
      idx++;
    });
    toast({ title: 'Tasks moved', description: `Moved ${selectedForMove.size} tasks` });
    setSelectedForMove(new Set());
    setBulkMoveMode(false);
    setMoveTargetSection('');
  };

  const toggleDeleteSelect = (id: string) => {
    setSelectedForDelete(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const handleBulkDelete = () => {
    if (selectedForDelete.size === 0) return;
    selectedForDelete.forEach((taskId) => {
      deleteChecklistItem(taskId);
    });
    toast({ title: 'Tasks deleted', description: `Deleted ${selectedForDelete.size} tasks` });
    setSelectedForDelete(new Set());
    setBulkDeleteMode(false);
  };

  const handleDuplicateTask = (task: ChecklistItemType) => {
    createChecklistItem({
      parentItemId: task.parentItemId,
      parentSectionId: task.parentSectionId,
      title: task.title + ' (copy)',
      order: checklistItems.length,
      isDone: false,
      status: 'todo',
      description: task.description,
      metadata: task.metadata,
    });
    toast({ title: 'Task duplicated' });
  };

  const handleDuplicateSection = (section: Section) => {
    const newSection = createSection({ itemId: section.itemId, title: section.title + ' (copy)', order: sections.length });
    const sectionItems = checklistItems.filter(c => c.parentSectionId === section.id);
    if (sectionItems.length > 0) {
      createChecklistItems(sectionItems.map((ci, i) => ({
        parentItemId: ci.parentItemId,
        parentSectionId: newSection.id,
        title: ci.title,
        order: i,
        isDone: false,
        status: 'todo' as const,
        description: ci.description,
        metadata: ci.metadata,
      })));
    }
    toast({ title: 'Section duplicated' });
  };

  const unsectionedItems = checklistItems.filter(c => !c.parentSectionId).sort((a, b) => a.order - b.order);
  const filteredUnsectioned = statusFilter === 'all' ? unsectionedItems : unsectionedItems.filter(c => (c.status || 'todo') === statusFilter);

  const activeTask = activeTaskId ? checklistItems.find(c => c.id === activeTaskId) : null;

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate(basePath)} className="p-1.5 rounded-md hover:bg-muted transition-colors">
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div className="flex-1 min-w-0">
          {editingTitle ? (
            <div className="flex items-center gap-2">
              <input
                value={titleDraft}
                onChange={e => setTitleDraft(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') handleSaveTitle(); if (e.key === 'Escape') setEditingTitle(false); }}
                className="text-xl font-bold bg-transparent border-b-2 border-primary outline-none flex-1"
                autoFocus
              />
              <button onClick={handleSaveTitle} className="p-1 text-accent"><Check className="w-4 h-4" /></button>
              <button onClick={() => setEditingTitle(false)} className="p-1 text-muted-foreground"><X className="w-4 h-4" /></button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold truncate">{item.title}</h1>
              <button onClick={() => { setTitleDraft(item.title); setEditingTitle(true); }} className="p-1 text-muted-foreground hover:text-foreground">
                <Edit2 className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          {item.description && <p className="text-sm text-muted-foreground mt-0.5">{item.description}</p>}
        </div>

        <AlertDialog>
          <AlertDialogTrigger asChild>
            <button className="p-2 text-muted-foreground hover:text-destructive rounded-md hover:bg-muted transition-colors">
              <Trash2 className="w-4 h-4" />
            </button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete {item.title}?</AlertDialogTitle>
              <AlertDialogDescription>This will permanently delete this item and all its checklist items.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>

      {/* Meta */}
      <div className="flex items-center gap-3 mb-4 flex-wrap">
        <CategoryBadge category={category} />
        {item.sourceType && <span className="text-xs text-muted-foreground">Source: {item.sourceType}</span>}
        {item.projectType && <span className="text-xs text-muted-foreground">{item.projectType}</span>}
        {item.tags.map(tag => (
          <span key={tag} className="text-xs px-1.5 py-0.5 rounded bg-muted text-muted-foreground">{tag}</span>
        ))}
        <button
          onClick={() => setShowEditTags(true)}
          className="inline-flex items-center gap-0.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
          title="Edit tags"
        >
          <Tag className="w-3 h-3" />
        </button>
        <div className="flex items-center gap-2 ml-auto flex-wrap">
          {clipboard && clipboard.tasks.length > 0 && (
            <button
              onClick={() => setShowPasteDialog(true)}
              className="inline-flex items-center gap-1 text-xs text-primary hover:text-primary/80 transition-colors"
              title="Paste tasks"
            >
              <ClipboardPaste className="w-3.5 h-3.5" />
              Paste ({clipboard.tasks.length})
            </button>
          )}
          <button
            onClick={() => setShowAIGenerate(true)}
            className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
            title="AI generate tasks"
          >
            <Sparkles className="w-3.5 h-3.5" />
            AI Generate
          </button>
          <button
            onClick={() => setShowBulkAdd(true)}
            className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
            title="Bulk add tasks"
          >
            <ListPlus className="w-3.5 h-3.5" />
            Bulk Add
          </button>
          {category === 'project' && (
            <button
              onClick={() => setShowImportTemplate(true)}
              className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
              title="Import from template"
            >
              <FileDown className="w-3.5 h-3.5" />
              Templates
            </button>
          )}
          <button
            onClick={() => setShowSourceDialog(true)}
            className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
            title="Add or change source URL"
          >
            <Link2 className="w-3.5 h-3.5" />
            {item.sourceUrl ? 'Source' : 'Add Source'}
          </button>
          {item.sourceType && item.sourceType !== 'manual' && item.sourceUrl && (
            <button
              onClick={handleSync}
              disabled={syncing}
              className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              {syncing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
              Sync
            </button>
          )}
          {sections.length > 0 && (
            <button
              onClick={() => { setBulkMoveMode(!bulkMoveMode); setSelectedForMove(new Set()); setBulkDeleteMode(false); }}
              className={`inline-flex items-center gap-1 text-xs transition-colors ${bulkMoveMode ? 'text-primary' : 'text-muted-foreground hover:text-foreground'}`}
              title="Bulk move tasks between sections"
            >
              <ArrowRightLeft className="w-3.5 h-3.5" />
              {bulkMoveMode ? 'Cancel Move' : 'Move Tasks'}
            </button>
          )}
          <button
            onClick={() => { setBulkDeleteMode(!bulkDeleteMode); setSelectedForDelete(new Set()); setBulkMoveMode(false); }}
            className={`inline-flex items-center gap-1 text-xs transition-colors ${bulkDeleteMode ? 'text-destructive' : 'text-muted-foreground hover:text-foreground'}`}
            title="Select and delete multiple tasks"
          >
            <CheckSquare className="w-3.5 h-3.5" />
            {bulkDeleteMode ? 'Cancel Delete' : 'Multi-Delete'}
          </button>
        </div>
      </div>

      {/* Bulk Move Bar */}
      {bulkMoveMode && (
        <div className="flex items-center gap-3 mb-4 p-3 bg-muted/50 border border-border rounded-lg">
          <span className="text-sm text-muted-foreground">{selectedForMove.size} selected</span>
          <Select value={moveTargetSection} onValueChange={setMoveTargetSection}>
            <SelectTrigger className="w-48 h-8 text-xs"><SelectValue placeholder="Move to section..." /></SelectTrigger>
            <SelectContent>
              {sections.map(s => (
                <SelectItem key={s.id} value={s.id}>{s.title}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button size="sm" onClick={handleBulkMove} disabled={selectedForMove.size === 0 || !moveTargetSection}>
            Move
          </Button>
        </div>
      )}

      {/* Bulk Delete Bar */}
      {bulkDeleteMode && (
        <div className="flex items-center gap-3 mb-4 p-3 bg-destructive/5 border border-destructive/20 rounded-lg">
          <span className="text-sm text-muted-foreground">{selectedForDelete.size} selected</span>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button size="sm" variant="destructive" disabled={selectedForDelete.size === 0}>
                Delete Selected
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete {selectedForDelete.size} tasks?</AlertDialogTitle>
                <AlertDialogDescription>This action cannot be undone.</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={handleBulkDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      )}

      {/* Progress */}
      <div className="mb-6">
        <ProgressBar itemId={item.id} size="md" showLabel />
      </div>

      {/* Status Filter */}
      <div className="flex items-center gap-1 mb-4">
        <span className="text-xs text-muted-foreground mr-1">Filter:</span>
        {(['all', 'todo', 'in-progress', 'done'] as const).map(f => (
          <button
            key={f}
            onClick={() => setStatusFilter(f)}
            className={`text-[10px] px-2 py-0.5 rounded-full transition-colors ${statusFilter === f ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}`}
          >
            {f === 'all' ? 'All' : f === 'todo' ? 'To-Do' : f === 'in-progress' ? 'In Progress' : 'Done'}
          </button>
        ))}
      </div>

      {/* ── Single DndContext for BOTH sections and tasks (cross-section DnD) ── */}
      <DndContext
        sensors={sensors}
        collisionDetection={pointerWithin}
        onDragStart={handleTaskDragStart}
        onDragEnd={handleTaskDragEnd}
      >
        {/* Sections */}
        {hasSections && (
          <>
            <SortableContext items={sections.map(s => s.id)} strategy={verticalListSortingStrategy}>
              <div className="space-y-4 mb-4">
                {sections.map(section => {
                  const sItems = checklistItems.filter(c => c.parentSectionId === section.id).sort((a, b) => a.order - b.order);
                  const filteredItems = statusFilter === 'all' ? sItems : sItems.filter(c => (c.status || 'todo') === statusFilter);
                  return (
                    <SortableSectionBlock
                      key={section.id}
                      section={section}
                      itemId={item.id}
                      items={sItems}
                      filteredItems={filteredItems}
                      bulkMoveMode={bulkMoveMode}
                      bulkDeleteMode={bulkDeleteMode}
                      selectedForMove={selectedForMove}
                      selectedForDelete={selectedForDelete}
                      onToggleMoveSelect={toggleMoveSelect}
                      onToggleDeleteSelect={toggleDeleteSelect}
                      onDuplicateSection={handleDuplicateSection}
                      onConvertToCourse={(s) => setConvertSection(s)}
                      onDuplicateTask={handleDuplicateTask}
                    />
                  );
                })}
              </div>
            </SortableContext>
            <div className="mt-2 mb-4">
              {showAddSection ? (
                <div className="flex items-center gap-2">
                  <input
                    value={addingSectionName}
                    onChange={e => setAddingSectionName(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') handleAddSection(); if (e.key === 'Escape') setShowAddSection(false); }}
                    placeholder="Section name..."
                    className="flex-1 px-3 py-2 bg-muted/50 border border-border rounded-md text-sm outline-none"
                    autoFocus
                  />
                  <button onClick={handleAddSection} className="p-2 text-accent"><Check className="w-4 h-4" /></button>
                  <button onClick={() => setShowAddSection(false)} className="p-2 text-muted-foreground"><X className="w-4 h-4" /></button>
                </div>
              ) : (
                <button
                  onClick={() => setShowAddSection(true)}
                  className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground py-2 transition-colors"
                >
                  <Plus className="w-4 h-4" /> Add section
                </button>
              )}
            </div>
          </>
        )}

        {/* Unsectioned tasks */}
        <DroppableSection id={UNSECTIONED}>
          {hasSections && unsectionedItems.length > 0 && (
            <p className="text-xs text-muted-foreground mb-1 px-1">No section</p>
          )}
          <SortableContext items={unsectionedItems.map(i => i.id)} strategy={verticalListSortingStrategy}>
            <div className="space-y-0.5">
              <AnimatePresence>
                {filteredUnsectioned.map(ci => (
                  <div key={ci.id} className="flex items-center gap-1">
                    {bulkDeleteMode && (
                      <Checkbox
                        checked={selectedForDelete.has(ci.id)}
                        onCheckedChange={() => toggleDeleteSelect(ci.id)}
                        className="ml-2"
                      />
                    )}
                    <TaskContextMenu task={ci} onDuplicate={handleDuplicateTask}>
                      <div className="flex-1">
                        <ChecklistItemRow item={ci} sortable={!bulkDeleteMode} />
                      </div>
                    </TaskContextMenu>
                  </div>
                ))}
              </AnimatePresence>
            </div>
          </SortableContext>
          {!bulkMoveMode && !bulkDeleteMode && (
            <AddChecklistItem parentItemId={item.id} existingCount={unsectionedItems.length} />
          )}
        </DroppableSection>

        {/* Add section button (no sections yet) */}
        {!hasSections && (
          <div className="mt-4">
            {showAddSection ? (
              <div className="flex items-center gap-2">
                <input
                  value={addingSectionName}
                  onChange={e => setAddingSectionName(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') handleAddSection(); if (e.key === 'Escape') setShowAddSection(false); }}
                  placeholder="Section name..."
                  className="flex-1 px-3 py-2 bg-muted/50 border border-border rounded-md text-sm outline-none"
                  autoFocus
                />
                <button onClick={handleAddSection} className="p-2 text-accent"><Check className="w-4 h-4" /></button>
                <button onClick={() => setShowAddSection(false)} className="p-2 text-muted-foreground"><X className="w-4 h-4" /></button>
              </div>
            ) : (
              <button
                onClick={() => setShowAddSection(true)}
                className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground py-2 transition-colors"
              >
                <Plus className="w-4 h-4" /> Add section
              </button>
            )}
          </div>
        )}

        {/* Drag overlay — shows a ghost of the dragged task */}
        <DragOverlay>
          {activeTask ? (
            <div className="flex items-center gap-2 py-1.5 px-2 rounded-md bg-background border border-primary/30 shadow-lg text-sm opacity-95">
              <GripVertical className="w-4 h-4 text-muted-foreground" />
              <span className="flex-1 truncate">{activeTask.title}</span>
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      {/* Dialogs */}
      <BulkAddTasksDialog
        open={showBulkAdd}
        onOpenChange={setShowBulkAdd}
        itemId={item.id}
        sections={sections}
        existingCount={checklistItems.length}
        useSections={hasSections}
      />

      <AIGenerateTasksDialog
        open={showAIGenerate}
        onOpenChange={setShowAIGenerate}
        itemId={item.id}
        category={category}
        sections={sections}
        existingTasks={checklistItems.map(c => c.title)}
        existingCount={checklistItems.length}
        useSections={hasSections}
      />

      <AddSourceDialog
        open={showSourceDialog}
        onOpenChange={setShowSourceDialog}
        item={item}
        category={category}
        sections={sections}
        existingChecklistItems={checklistItems}
      />

      {category === 'project' && (
        <ImportTemplateDialog
          open={showImportTemplate}
          onOpenChange={setShowImportTemplate}
          itemId={item.id}
          category="project"
          existingSections={sections.map(s => ({ id: s.id, title: s.title }))}
          existingTaskCount={checklistItems.length}
        />
      )}

      <EditTagsDialog
        open={showEditTags}
        onOpenChange={setShowEditTags}
        itemId={item.id}
        currentTags={item.tags}
      />

      {convertSection && (
        <ConvertSectionToCourseDialog
          open={!!convertSection}
          onOpenChange={(open) => { if (!open) setConvertSection(null); }}
          section={convertSection}
          tasks={checklistItems.filter(c => c.parentSectionId === convertSection.id)}
        />
      )}

      <PasteTasksDialog
        open={showPasteDialog}
        onOpenChange={setShowPasteDialog}
        targetItemId={item.id}
        sections={sections}
        existingCount={checklistItems.length}
      />
    </div>
  );
}

interface SortableSectionBlockProps {
  section: Section;
  itemId: string;
  items: ChecklistItemType[];
  filteredItems: ChecklistItemType[];
  bulkMoveMode: boolean;
  bulkDeleteMode: boolean;
  selectedForMove: Set<string>;
  selectedForDelete: Set<string>;
  onToggleMoveSelect: (id: string) => void;
  onToggleDeleteSelect: (id: string) => void;
  onDuplicateSection: (section: Section) => void;
  onConvertToCourse: (section: Section) => void;
  onDuplicateTask: (task: ChecklistItemType) => void;
}

function SortableSectionBlock({ section, itemId, items, filteredItems, bulkMoveMode, bulkDeleteMode, selectedForMove, selectedForDelete, onToggleMoveSelect, onToggleDeleteSelect, onDuplicateSection, onConvertToCourse, onDuplicateTask }: SortableSectionBlockProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: section.id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
    zIndex: isDragging ? 50 : undefined,
  };

  return (
    <div ref={setNodeRef} style={style}>
      <SectionBlock
        section={section}
        itemId={itemId}
        dragHandleProps={{ ...attributes, ...listeners }}
        items={items}
        filteredItems={filteredItems}
        bulkMoveMode={bulkMoveMode}
        bulkDeleteMode={bulkDeleteMode}
        selectedForMove={selectedForMove}
        selectedForDelete={selectedForDelete}
        onToggleMoveSelect={onToggleMoveSelect}
        onToggleDeleteSelect={onToggleDeleteSelect}
        onDuplicateSection={onDuplicateSection}
        onConvertToCourse={onConvertToCourse}
        onDuplicateTask={onDuplicateTask}
      />
    </div>
  );
}

function SectionBlock({ section, itemId, dragHandleProps, items, filteredItems, bulkMoveMode, bulkDeleteMode, selectedForMove, selectedForDelete, onToggleMoveSelect, onToggleDeleteSelect, onDuplicateSection, onConvertToCourse, onDuplicateTask }: {
  section: Section; itemId: string;
  dragHandleProps?: Record<string, any>;
  items: ChecklistItemType[];
  filteredItems: ChecklistItemType[];
  bulkMoveMode: boolean;
  bulkDeleteMode: boolean;
  selectedForMove: Set<string>;
  selectedForDelete: Set<string>;
  onToggleMoveSelect: (id: string) => void;
  onToggleDeleteSelect: (id: string) => void;
  onDuplicateSection: (section: Section) => void;
  onConvertToCourse: (section: Section) => void;
  onDuplicateTask: (task: ChecklistItemType) => void;
}) {
  const { deleteSection, updateSection } = useApp();
  const { setNodeRef: setDropRef, isOver } = useDroppable({ id: section.id });
  const [collapsed, setCollapsed] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(section.title);

  const doneCount = items.filter(i => i.status === 'done').length;

  return (
    <div className="border border-border rounded-lg overflow-hidden">
      <div
        className="flex items-center gap-2 px-3 py-2.5 bg-muted/30 cursor-pointer group"
        onClick={() => !editing && setCollapsed(!collapsed)}
      >
        {dragHandleProps && (
          <button
            {...dragHandleProps}
            onClick={e => e.stopPropagation()}
            className="shrink-0 cursor-grab active:cursor-grabbing text-muted-foreground/40 hover:text-muted-foreground transition-colors touch-none"
          >
            <GripVertical className="w-4 h-4" />
          </button>
        )}
        <span className="text-xs text-muted-foreground">{collapsed ? '▸' : '▾'}</span>
        {editing ? (
          <input
            value={draft}
            onChange={e => setDraft(e.target.value)}
            onBlur={() => { updateSection(section.id, { title: draft }); setEditing(false); }}
            onKeyDown={e => { if (e.key === 'Enter') { updateSection(section.id, { title: draft }); setEditing(false); } }}
            onClick={e => e.stopPropagation()}
            className="flex-1 bg-transparent border-b border-primary/30 outline-none text-sm font-medium"
            autoFocus
          />
        ) : (
          <span
            className="flex-1 text-sm font-medium"
            onDoubleClick={(e) => { e.stopPropagation(); setDraft(section.title); setEditing(true); }}
          >
            {section.title}
          </span>
        )}
        <span className="text-xs text-muted-foreground font-mono">{doneCount}/{items.length}</span>
        <button
          onClick={(e) => { e.stopPropagation(); onConvertToCourse(section); }}
          className="p-1 text-muted-foreground hover:text-accent opacity-0 group-hover:opacity-100 transition-all"
          title="Convert to course"
        >
          <BookOpen className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); onDuplicateSection(section); }}
          className="p-1 text-muted-foreground hover:text-primary opacity-0 group-hover:opacity-100 transition-all"
          title="Duplicate section"
        >
          <Copy className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); deleteSection(section.id); }}
          className="p-1 text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-all"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
      {!collapsed && (
        <div ref={setDropRef} className={`px-1 py-1 min-h-[40px] transition-colors ${isOver ? 'bg-primary/5' : ''}`}>
          <SortableContext items={items.map(i => i.id)} strategy={verticalListSortingStrategy}>
            <AnimatePresence>
              {filteredItems.map(ci => (
                <div key={ci.id} className="flex items-center gap-1">
                  {bulkMoveMode && (
                    <Checkbox
                      checked={selectedForMove.has(ci.id)}
                      onCheckedChange={() => onToggleMoveSelect(ci.id)}
                      className="ml-2"
                    />
                  )}
                  {bulkDeleteMode && (
                    <Checkbox
                      checked={selectedForDelete.has(ci.id)}
                      onCheckedChange={() => onToggleDeleteSelect(ci.id)}
                      className="ml-2"
                    />
                  )}
                  <TaskContextMenu task={ci} onDuplicate={onDuplicateTask}>
                    <div className="flex-1">
                      <ChecklistItemRow item={ci} sortable={!bulkMoveMode && !bulkDeleteMode} />
                    </div>
                  </TaskContextMenu>
                </div>
              ))}
            </AnimatePresence>
          </SortableContext>
          {!bulkMoveMode && !bulkDeleteMode && (
            <AddChecklistItem parentItemId={itemId} parentSectionId={section.id} existingCount={items.length} />
          )}
        </div>
      )}
    </div>
  );
}

// Add Source Dialog — allows adding/changing source URL and fetching items for all categories
function AddSourceDialog({ open, onOpenChange, item, category, sections, existingChecklistItems }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: import('@/types').Item;
  category: Category;
  sections: Section[];
  existingChecklistItems: import('@/types').ChecklistItem[];
}) {
  const { updateItem, createChecklistItems } = useApp();
  const { getToken } = useAuth();
  const { toast } = useToast();
  const [sourceType, setSourceType] = useState<SourceType>(item.sourceType || 'playlist');
  const [sourceUrl, setSourceUrl] = useState(item.sourceUrl || '');
  const [fetching, setFetching] = useState(false);
  const [fetchError, setFetchError] = useState('');
  const [targetSectionId, setTargetSectionId] = useState<string>(sections[0]?.id || '');
  const [addMode, setAddMode] = useState<'tasks' | 'section'>('tasks');
  const [fetchedItems, setFetchedItems] = useState<{ title: string; videoId?: string; videoUrl?: string; timestamp?: string; duration?: string; order: number; selected: boolean }[]>([]);

  const hasSections = sections.length > 0;

  const handleFetch = async () => {
    if (!sourceUrl.trim()) return;
    setFetching(true);
    setFetchError('');
    setFetchedItems([]);
    try {
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const anonKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
      const token = await getToken();
      const res = await fetch(`${supabaseUrl}/functions/v1/youtube-fetch`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': anonKey,
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ sourceType, sourceUrl: sourceUrl.trim() }),
      });
      const resData = await res.json();
      if (resData.error) throw new Error(resData.error);

      const existingKeys = new Set(
        existingChecklistItems.map(c => {
          const vid = c.metadata?.videoId;
          const ts = c.metadata?.timestamp;
          return vid ? (ts ? `${vid}:${ts}` : vid) : null;
        }).filter(Boolean)
      );

      const items = (resData.items || [])
        .map((fi: any) => {
          const key = fi.videoId ? (fi.timestamp ? `${fi.videoId}:${fi.timestamp}` : fi.videoId) : null;
          const alreadyExists = key ? existingKeys.has(key) : false;
          return { title: fi.title, videoId: fi.videoId, videoUrl: fi.videoUrl, timestamp: fi.timestamp, duration: fi.duration, order: fi.order, selected: !alreadyExists };
        });
      setFetchedItems(items);
    } catch (err: any) {
      setFetchError(err.message || 'Failed to fetch');
    } finally {
      setFetching(false);
    }
  };

  const toggleItem = (i: number) => setFetchedItems(prev => prev.map((fi, idx) => idx === i ? { ...fi, selected: !fi.selected } : fi));
  const toggleAll = (sel: boolean) => setFetchedItems(prev => prev.map(fi => ({ ...fi, selected: sel })));

  const handleSave = () => {
    updateItem(item.id, {
      sourceType: sourceType,
      sourceUrl: sourceUrl.trim() || undefined,
    });

    const selected = fetchedItems.filter(fi => fi.selected);
    if (selected.length > 0) {
      if (hasSections && !targetSectionId && sections.length > 0) {
        toast({ title: 'Select a section', description: 'Please choose a section to add tasks to', variant: 'destructive' });
        return;
      }
      if (hasSections && sections.length === 0) {
        toast({ title: 'No sections', description: 'Please create a section first before adding source items', variant: 'destructive' });
        return;
      }

      const sectionItems = hasSections ? existingChecklistItems.filter(c => c.parentSectionId === targetSectionId) : existingChecklistItems;
      const startOrder = sectionItems.length;

      createChecklistItems(selected.map((fi, i) => ({
        parentItemId: item.id,
        parentSectionId: hasSections ? targetSectionId : undefined,
        title: fi.title,
        order: startOrder + i,
        isDone: false,
        status: 'todo' as const,
        metadata: { videoId: fi.videoId, videoUrl: fi.videoUrl, timestamp: fi.timestamp, duration: fi.duration },
      })));
      toast({ title: 'Items added', description: `Added ${selected.length} new items` });
    } else {
      toast({ title: 'Source updated' });
    }

    onOpenChange(false);
  };

  const selectedCount = fetchedItems.filter(fi => fi.selected).length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Link2 className="w-5 h-5" />
            {item.sourceUrl ? 'Manage Source' : 'Add Source'}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2 overflow-y-auto flex-1">
          <div className="space-y-1.5">
            <Label>Source Type</Label>
            <Select value={sourceType} onValueChange={v => setSourceType(v as SourceType)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="playlist">YouTube Playlist</SelectItem>
                <SelectItem value="longVideo">YouTube Video (Chapters)</SelectItem>
                <SelectItem value="manual">Manual</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {sourceType !== 'manual' && (
            <div className="space-y-1.5">
              <Label>Source URL</Label>
              <div className="flex gap-2">
                <Input
                  value={sourceUrl}
                  onChange={e => setSourceUrl(e.target.value)}
                  placeholder="https://youtube.com/..."
                  className="flex-1"
                />
                <Button onClick={handleFetch} disabled={fetching || !sourceUrl.trim()} size="sm">
                  {fetching ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Fetch'}
                </Button>
              </div>
            </div>
          )}

          {fetchError && (
            <div className="text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-md px-3 py-2">{fetchError}</div>
          )}

          {fetchedItems.length > 0 && (
            <div className="space-y-2">
              {hasSections && sections.length > 0 && (
                <div className="space-y-1.5">
                  <Label className="text-sm">Add to section</Label>
                  <Select value={targetSectionId} onValueChange={setTargetSectionId}>
                    <SelectTrigger className="h-8"><SelectValue placeholder="Select section" /></SelectTrigger>
                    <SelectContent>
                      {sections.map(s => <SelectItem key={s.id} value={s.id}>{s.title}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              )}
              <div className="flex items-center justify-between">
                <Label className="text-sm">{selectedCount}/{fetchedItems.length} items selected</Label>
                <div className="flex gap-1">
                  <button onClick={() => toggleAll(true)} className="text-xs text-muted-foreground hover:text-foreground px-1.5 py-0.5">All</button>
                  <button onClick={() => toggleAll(false)} className="text-xs text-muted-foreground hover:text-foreground px-1.5 py-0.5">None</button>
                </div>
              </div>
              <div className="max-h-48 overflow-y-auto border border-border rounded-md divide-y divide-border">
                {fetchedItems.map((fi, i) => (
                  <label key={i} className={`flex items-center gap-2 px-3 py-1.5 cursor-pointer text-xs transition-colors ${fi.selected ? '' : 'opacity-50'} hover:bg-muted/50`}>
                    <input type="checkbox" checked={fi.selected} onChange={() => toggleItem(i)} className="rounded border-border" />
                    <span className="flex-1 truncate">{fi.title}</span>
                    {fi.duration && <span className="text-muted-foreground font-mono shrink-0">{fi.duration}</span>}
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSave}>
            {fetchedItems.length > 0 ? `Save & Add ${selectedCount} items` : 'Save'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
