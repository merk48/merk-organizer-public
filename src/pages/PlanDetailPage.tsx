import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useUser } from '@clerk/clerk-react';
import { useApp } from '@/context/AppContext';
import { ArrowLeft, Plus, Trash2, Edit2, Check, X, GripVertical, Link2, ExternalLink, Youtube } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger
} from '@/components/ui/alert-dialog';
import {
  DndContext, PointerSensor, useSensor, useSensors, DragEndEvent,
  DragOverlay, DragStartEvent, UniqueIdentifier,
} from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy, arrayMove, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useDroppable } from '@dnd-kit/core';
import * as plansApi from '@/lib/apis/plansApi';
import type { PlanDTO, MilestoneDTO, MilestoneItemDTO } from '@/lib/apis/plansApi';
import { Item } from '@/types';

// ─── Sortable milestone item row ─────────────────────────────────────────────
function SortableMilestoneItem({
  item, onDelete, onUpdate,
}: {
  item: MilestoneItemDTO;
  onDelete: (id: string) => void;
  onUpdate: (id: string, changes: Partial<MilestoneItemDTO>) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id });
  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.4 : 1 };
  const [editing, setEditing] = useState(false);
  const [titleDraft, setTitleDraft] = useState(item.title);
  const [urlDraft, setUrlDraft] = useState(item.url ?? '');

  const isYoutube = item.itemType === 'youtube' || (item.url && item.url.includes('youtube.com'));
  const isLink = item.itemType === 'link' || (item.url && !isYoutube);
  const isExistingItem = !!item.itemId;

  const typeLabel = item.itemType === 'course' ? '📘' : item.itemType === 'project' ? '📁' : item.itemType === 'other' ? '📋' : '';

  const handleSave = () => {
    onUpdate(item.id, { title: titleDraft.trim(), url: urlDraft.trim() || undefined });
    setEditing(false);
  };

  return (
    <div ref={setNodeRef} style={style} className="group flex items-center gap-2 py-1.5 px-2 rounded-md hover:bg-muted/50 transition-colors">
      <button {...attributes} {...listeners} className="cursor-grab text-muted-foreground/40 hover:text-muted-foreground">
        <GripVertical className="w-3.5 h-3.5" />
      </button>

      {editing ? (
        <div className="flex-1 flex items-center gap-2">
          <Input value={titleDraft} onChange={e => setTitleDraft(e.target.value)} className="h-7 text-sm flex-1" autoFocus
            onKeyDown={e => { if (e.key === 'Enter') handleSave(); if (e.key === 'Escape') setEditing(false); }} />
          <Input value={urlDraft} onChange={e => setUrlDraft(e.target.value)} placeholder="URL (optional)" className="h-7 text-sm w-48" />
          <button onClick={handleSave} className="p-1 text-accent"><Check className="w-3.5 h-3.5" /></button>
          <button onClick={() => setEditing(false)} className="p-1 text-muted-foreground"><X className="w-3.5 h-3.5" /></button>
        </div>
      ) : (
        <>
          <span className="text-sm mr-1">{typeLabel}</span>
          <span className="text-sm flex-1 truncate">{item.title}</span>
          {item.url && (
            <a href={item.url} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()}>
              {isYoutube ? <Youtube className="w-3.5 h-3.5 text-destructive" /> : <ExternalLink className="w-3.5 h-3.5 text-primary" />}
            </a>
          )}
          {isExistingItem && (
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-primary/10 text-primary font-medium">linked</span>
          )}
          <button onClick={() => { setTitleDraft(item.title); setUrlDraft(item.url ?? ''); setEditing(true); }} className="p-1 text-muted-foreground hover:text-foreground opacity-0 group-hover:opacity-100">
            <Edit2 className="w-3 h-3" />
          </button>
          <button onClick={() => onDelete(item.id)} className="p-1 text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100">
            <Trash2 className="w-3 h-3" />
          </button>
        </>
      )}
    </div>
  );
}

// ─── Sortable milestone block ────────────────────────────────────────────────
function SortableMilestone({
  milestone, items, allItems, userId,
  onDeleteMilestone, onUpdateMilestone,
  onAddItem, onDeleteItem, onUpdateItem,
}: {
  milestone: MilestoneDTO;
  items: MilestoneItemDTO[];
  allItems: Item[];
  userId: string;
  onDeleteMilestone: (id: string) => void;
  onUpdateMilestone: (id: string, changes: { title?: string; description?: string }) => void;
  onAddItem: (milestoneId: string, item: { title: string; itemType: string; url?: string; itemId?: string }) => void;
  onDeleteItem: (id: string) => void;
  onUpdateItem: (id: string, changes: Partial<MilestoneItemDTO>) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: milestone.id });
  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.4 : 1 };

  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(milestone.title);
  const [showAddItem, setShowAddItem] = useState(false);
  const [addMode, setAddMode] = useState<'new' | 'existing'>('new');
  const [newItemTitle, setNewItemTitle] = useState('');
  const [newItemType, setNewItemType] = useState('text');
  const [newItemUrl, setNewItemUrl] = useState('');
  const [selectedItemId, setSelectedItemId] = useState('');

  const handleSaveTitle = () => {
    if (titleDraft.trim()) onUpdateMilestone(milestone.id, { title: titleDraft.trim() });
    setEditingTitle(false);
  };

  const handleAddItem = () => {
    if (addMode === 'existing' && selectedItemId) {
      const existingItem = allItems.find(i => i.id === selectedItemId);
      if (existingItem) {
        onAddItem(milestone.id, {
          title: existingItem.title,
          itemType: existingItem.category,
          itemId: existingItem.id,
        });
      }
    } else if (addMode === 'new' && newItemTitle.trim()) {
      onAddItem(milestone.id, {
        title: newItemTitle.trim(),
        itemType: newItemType,
        url: newItemUrl.trim() || undefined,
      });
    }
    setNewItemTitle('');
    setNewItemUrl('');
    setSelectedItemId('');
    setShowAddItem(false);
  };

  // Droppable for milestone items DnD
  const { setNodeRef: setDropRef, isOver } = useDroppable({ id: `milestone-drop-${milestone.id}` });

  return (
    <div ref={setNodeRef} style={style} className="bg-card border border-border rounded-lg overflow-hidden">
      {/* Milestone header */}
      <div className="flex items-center gap-2 px-4 py-3 bg-muted/30 border-b border-border">
        <button {...attributes} {...listeners} className="cursor-grab text-muted-foreground/40 hover:text-muted-foreground">
          <GripVertical className="w-4 h-4" />
        </button>

        {editingTitle ? (
          <div className="flex items-center gap-2 flex-1">
            <Input value={titleDraft} onChange={e => setTitleDraft(e.target.value)} className="h-7 text-sm font-semibold" autoFocus
              onKeyDown={e => { if (e.key === 'Enter') handleSaveTitle(); if (e.key === 'Escape') setEditingTitle(false); }} />
            <button onClick={handleSaveTitle} className="p-1 text-accent"><Check className="w-3.5 h-3.5" /></button>
            <button onClick={() => setEditingTitle(false)} className="p-1 text-muted-foreground"><X className="w-3.5 h-3.5" /></button>
          </div>
        ) : (
          <>
            <h3 className="font-semibold text-sm flex-1">{milestone.title}</h3>
            <span className="text-xs text-muted-foreground">{items.length} items</span>
            <button onClick={() => { setTitleDraft(milestone.title); setEditingTitle(true); }} className="p-1 text-muted-foreground hover:text-foreground">
              <Edit2 className="w-3 h-3" />
            </button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <button className="p-1 text-muted-foreground hover:text-destructive"><Trash2 className="w-3 h-3" /></button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete milestone?</AlertDialogTitle>
                  <AlertDialogDescription>This will delete "{milestone.title}" and all its items.</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={() => onDeleteMilestone(milestone.id)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </>
        )}
      </div>

      {/* Milestone items */}
      <div ref={setDropRef} className={`px-2 py-1 min-h-[36px] ${isOver ? 'bg-primary/5' : ''}`}>
        <SortableContext items={items.map(i => i.id)} strategy={verticalListSortingStrategy}>
          {items.map(item => (
            <SortableMilestoneItem key={item.id} item={item} onDelete={onDeleteItem} onUpdate={onUpdateItem} />
          ))}
        </SortableContext>
        {items.length === 0 && !isOver && (
          <p className="text-xs text-muted-foreground text-center py-2">Drop items here or add below</p>
        )}
      </div>

      {/* Add item button */}
      <div className="px-3 py-2 border-t border-border">
        <button onClick={() => setShowAddItem(true)} className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
          <Plus className="w-3 h-3" /> Add item
        </button>
      </div>

      {/* Add item dialog */}
      <Dialog open={showAddItem} onOpenChange={setShowAddItem}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add item to "{milestone.title}"</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="flex gap-2">
              <Button variant={addMode === 'new' ? 'default' : 'outline'} size="sm" onClick={() => setAddMode('new')}>New item</Button>
              <Button variant={addMode === 'existing' ? 'default' : 'outline'} size="sm" onClick={() => setAddMode('existing')}>From existing</Button>
            </div>
            {addMode === 'new' ? (
              <>
                <Input placeholder="Item title" value={newItemTitle} onChange={e => setNewItemTitle(e.target.value)} autoFocus
                  onKeyDown={e => e.key === 'Enter' && handleAddItem()} />
                <Select value={newItemType} onValueChange={setNewItemType}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="text">Text</SelectItem>
                    <SelectItem value="link">Link</SelectItem>
                    <SelectItem value="youtube">YouTube</SelectItem>
                  </SelectContent>
                </Select>
                {(newItemType === 'link' || newItemType === 'youtube') && (
                  <Input placeholder="URL" value={newItemUrl} onChange={e => setNewItemUrl(e.target.value)} />
                )}
              </>
            ) : (
              <Select value={selectedItemId} onValueChange={setSelectedItemId}>
                <SelectTrigger><SelectValue placeholder="Select a course/project/other..." /></SelectTrigger>
                <SelectContent>
                  {allItems.map(item => (
                    <SelectItem key={item.id} value={item.id}>
                      {item.category === 'course' ? '📘' : item.category === 'project' ? '📁' : '📋'} {item.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddItem(false)}>Cancel</Button>
            <Button onClick={handleAddItem} disabled={addMode === 'new' ? !newItemTitle.trim() : !selectedItemId}>Add</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ─── Main page ───────────────────────────────────────────────────────────────
export default function PlanDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useUser();
  const userId = user?.id ?? '';
  const { data: appData } = useApp();

  const [plan, setPlan] = useState<PlanDTO | null>(null);
  const [milestones, setMilestones] = useState<MilestoneDTO[]>([]);
  const [milestoneItems, setMilestoneItems] = useState<MilestoneItemDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState('');
  const [showAddMilestone, setShowAddMilestone] = useState(false);
  const [newMilestoneTitle, setNewMilestoneTitle] = useState('');

  const [activeItemId, setActiveItemId] = useState<UniqueIdentifier | null>(null);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  const loadData = useCallback(async () => {
    if (!id) return;
    const [planRes, msRes] = await Promise.all([
      plansApi.fetchPlans(userId),
      plansApi.fetchMilestones(id),
    ]);
    const foundPlan = (planRes.data ?? []).find(p => p.id === id);
    setPlan(foundPlan ?? null);
    const ms = msRes.data ?? [];
    setMilestones(ms);
    if (ms.length > 0) {
      const itemsRes = await plansApi.fetchMilestoneItems(ms.map(m => m.id));
      setMilestoneItems(itemsRes.data ?? []);
    }
    setLoading(false);
  }, [id, userId]);

  useEffect(() => { if (userId) loadData(); }, [userId, loadData]);

  if (loading) {
    return (
      <div className="animate-fade-in space-y-4">
        <Skeleton className="h-8 w-64" />
        {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-32 w-full rounded-lg" />)}
      </div>
    );
  }

  if (!plan) {
    return (
      <div className="text-center py-16">
        <p className="text-muted-foreground">Roadmap not found</p>
        <button onClick={() => navigate('/planner')} className="text-primary text-sm hover:underline mt-2">Go back</button>
      </div>
    );
  }

  const handleSaveTitle = () => {
    if (titleDraft.trim()) {
      plansApi.updatePlan(plan.id, { title: titleDraft.trim() });
      setPlan(prev => prev ? { ...prev, title: titleDraft.trim() } : prev);
    }
    setEditingTitle(false);
  };

  const handleAddMilestone = async () => {
    if (!newMilestoneTitle.trim()) return;
    const res = await plansApi.createMilestone(plan.id, newMilestoneTitle.trim(), milestones.length, userId);
    if (res.data) setMilestones(prev => [...prev, res.data!]);
    setNewMilestoneTitle('');
    setShowAddMilestone(false);
  };

  const handleDeleteMilestone = async (msId: string) => {
    await plansApi.deleteMilestone(msId);
    setMilestones(prev => prev.filter(m => m.id !== msId));
    setMilestoneItems(prev => prev.filter(i => i.milestoneId !== msId));
  };

  const handleUpdateMilestone = (msId: string, changes: { title?: string; description?: string }) => {
    plansApi.updateMilestone(msId, changes);
    setMilestones(prev => prev.map(m => m.id === msId ? { ...m, ...changes } : m));
  };

  const handleAddItem = async (milestoneId: string, item: { title: string; itemType: string; url?: string; itemId?: string }) => {
    const msItems = milestoneItems.filter(i => i.milestoneId === milestoneId);
    const res = await plansApi.createMilestoneItem(milestoneId, userId, { ...item, order: msItems.length });
    if (res.data) setMilestoneItems(prev => [...prev, res.data!]);
  };

  const handleDeleteItem = async (itemId: string) => {
    await plansApi.deleteMilestoneItem(itemId);
    setMilestoneItems(prev => prev.filter(i => i.id !== itemId));
  };

  const handleUpdateItem = (itemId: string, changes: Partial<MilestoneItemDTO>) => {
    plansApi.updateMilestoneItem(itemId, changes);
    setMilestoneItems(prev => prev.map(i => i.id === itemId ? { ...i, ...changes } : i));
  };

  // ─── DnD ─────────────────────────────────────────────────────────────────
  const handleDragStart = (e: DragStartEvent) => {
    const activeId = e.active.id as string;
    if (milestoneItems.some(i => i.id === activeId)) {
      setActiveItemId(activeId);
    }
  };

  const handleDragEnd = (e: DragEndEvent) => {
    setActiveItemId(null);
    const { active, over } = e;
    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    // Milestone reorder
    const activeMilestone = milestones.some(m => m.id === activeId);
    if (activeMilestone) {
      const oldIdx = milestones.findIndex(m => m.id === activeId);
      const newIdx = milestones.findIndex(m => m.id === overId);
      if (oldIdx !== -1 && newIdx !== -1 && oldIdx !== newIdx) {
        const reordered = arrayMove(milestones, oldIdx, newIdx);
        setMilestones(reordered);
        plansApi.reorderMilestones(reordered.map(m => m.id));
      }
      return;
    }

    // Item cross-milestone drag
    const activeItem = milestoneItems.find(i => i.id === activeId);
    if (!activeItem) return;

    // Determine target milestone
    const overItem = milestoneItems.find(i => i.id === overId);
    const overMilestoneDrop = overId.startsWith('milestone-drop-') ? overId.replace('milestone-drop-', '') : null;

    let targetMilestoneId: string;
    if (overItem) {
      targetMilestoneId = overItem.milestoneId;
    } else if (overMilestoneDrop) {
      targetMilestoneId = overMilestoneDrop;
    } else {
      return;
    }

    if (activeItem.milestoneId === targetMilestoneId) {
      // Same milestone - reorder
      const items = milestoneItems.filter(i => i.milestoneId === targetMilestoneId).sort((a, b) => a.order - b.order);
      const oldIdx = items.findIndex(i => i.id === activeId);
      const newIdx = overItem ? items.findIndex(i => i.id === overId) : items.length - 1;
      if (oldIdx !== -1 && newIdx !== -1 && oldIdx !== newIdx) {
        const reordered = arrayMove(items, oldIdx, newIdx);
        setMilestoneItems(prev => {
          const others = prev.filter(i => i.milestoneId !== targetMilestoneId);
          return [...others, ...reordered.map((item, idx) => ({ ...item, order: idx }))];
        });
        plansApi.reorderMilestoneItems(reordered.map(i => i.id));
      }
    } else {
      // Cross-milestone move
      const targetItems = milestoneItems.filter(i => i.milestoneId === targetMilestoneId);
      const newOrder = overItem ? overItem.order : targetItems.length;
      plansApi.updateMilestoneItem(activeId, { milestoneId: targetMilestoneId, order: newOrder });
      setMilestoneItems(prev => prev.map(i =>
        i.id === activeId ? { ...i, milestoneId: targetMilestoneId, order: newOrder } : i
      ));
    }
  };

  const activeItemData = activeItemId ? milestoneItems.find(i => i.id === activeItemId) : null;

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate('/planner')} className="p-1.5 rounded-md hover:bg-muted transition-colors">
          <ArrowLeft className="w-4 h-4" />
        </button>
        {editingTitle ? (
          <div className="flex items-center gap-2 flex-1">
            <Input value={titleDraft} onChange={e => setTitleDraft(e.target.value)} className="text-xl font-bold" autoFocus
              onKeyDown={e => { if (e.key === 'Enter') handleSaveTitle(); if (e.key === 'Escape') setEditingTitle(false); }} />
            <button onClick={handleSaveTitle} className="p-1 text-accent"><Check className="w-4 h-4" /></button>
            <button onClick={() => setEditingTitle(false)} className="p-1 text-muted-foreground"><X className="w-4 h-4" /></button>
          </div>
        ) : (
          <div className="flex items-center gap-2 flex-1">
            <h1 className="text-xl font-bold">{plan.title}</h1>
            <button onClick={() => { setTitleDraft(plan.title); setEditingTitle(true); }} className="p-1 text-muted-foreground hover:text-foreground">
              <Edit2 className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {plan.description && <p className="text-sm text-muted-foreground mb-4">{plan.description}</p>}

      {/* Milestones */}
      <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        <SortableContext items={milestones.map(m => m.id)} strategy={verticalListSortingStrategy}>
          <div className="space-y-3">
            {milestones.map((ms, idx) => (
              <div key={ms.id} className="relative">
                {/* Connector line */}
                {idx > 0 && (
                  <div className="absolute -top-3 left-6 w-0.5 h-3 bg-border" />
                )}
                <SortableMilestone
                  milestone={ms}
                  items={milestoneItems.filter(i => i.milestoneId === ms.id).sort((a, b) => a.order - b.order)}
                  allItems={appData.items}
                  userId={userId}
                  onDeleteMilestone={handleDeleteMilestone}
                  onUpdateMilestone={handleUpdateMilestone}
                  onAddItem={handleAddItem}
                  onDeleteItem={handleDeleteItem}
                  onUpdateItem={handleUpdateItem}
                />
              </div>
            ))}
          </div>
        </SortableContext>

        <DragOverlay>
          {activeItemData && (
            <div className="bg-card border border-primary/30 rounded-md px-3 py-2 shadow-lg text-sm">
              {activeItemData.title}
            </div>
          )}
        </DragOverlay>
      </DndContext>

      {/* Add milestone */}
      <div className="mt-4">
        {showAddMilestone ? (
          <div className="flex items-center gap-2">
            <Input placeholder="Milestone title" value={newMilestoneTitle} onChange={e => setNewMilestoneTitle(e.target.value)} autoFocus
              onKeyDown={e => { if (e.key === 'Enter') handleAddMilestone(); if (e.key === 'Escape') setShowAddMilestone(false); }} />
            <Button size="sm" onClick={handleAddMilestone} disabled={!newMilestoneTitle.trim()}>Add</Button>
            <Button size="sm" variant="outline" onClick={() => setShowAddMilestone(false)}>Cancel</Button>
          </div>
        ) : (
          <Button variant="outline" onClick={() => setShowAddMilestone(true)}>
            <Plus className="w-4 h-4 mr-1" /> Add Milestone
          </Button>
        )}
      </div>
    </div>
  );
}
