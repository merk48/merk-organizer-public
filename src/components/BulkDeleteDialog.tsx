import { useState, useMemo } from 'react';
import { useApp } from '@/context/AppContext';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Trash2, Download, ChevronDown, ChevronRight } from 'lucide-react';
import { toast } from 'sonner';
import type { Category, ChecklistItem, Item } from '@/types';

type DeleteMode = 'all-statuses-before-date' | 'done-before-date' | 'done-all-dates';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: DeleteMode;
}

export default function BulkDeleteDialog({ open, onOpenChange, mode }: Props) {
  const { data, deleteChecklistItem } = useApp();
  const [beforeDate, setBeforeDate] = useState('');
  const [selectedCategories, setSelectedCategories] = useState<Set<Category>>(new Set());
  const [selectedItemIds, setSelectedItemIds] = useState<Set<string>>(new Set());
  const [expandedCat, setExpandedCat] = useState<Category | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const title = mode === 'all-statuses-before-date'
    ? 'Delete All Tasks Before Date'
    : mode === 'done-before-date'
    ? 'Delete Done Tasks Before Date'
    : 'Delete All Done Tasks';

  const needsDate = mode !== 'done-all-dates';

  const categories: Category[] = ['course', 'project', 'other'];

  const itemsByCategory = useMemo(() => {
    const map: Record<Category, Item[]> = { course: [], project: [], other: [] };
    data.items.forEach(item => {
      if (map[item.category]) map[item.category].push(item);
    });
    return map;
  }, [data.items]);

  const toggleCategory = (cat: Category) => {
    const next = new Set(selectedCategories);
    if (next.has(cat)) {
      next.delete(cat);
      // Also remove specific items of this category
      itemsByCategory[cat].forEach(item => selectedItemIds.delete(item.id));
      setSelectedItemIds(new Set(selectedItemIds));
    } else {
      next.add(cat);
    }
    setSelectedCategories(next);
  };

  const toggleItem = (id: string) => {
    const next = new Set(selectedItemIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedItemIds(next);
  };

  const isItemIncluded = (itemId: string, cat: Category) => {
    return selectedCategories.has(cat) || selectedItemIds.has(itemId);
  };

  // Compute affected checklist items
  const affectedItems = useMemo(() => {
    return data.checklistItems.filter(c => {
      const parentItem = data.items.find(i => i.id === c.parentItemId);
      if (!parentItem) return false;
      if (!isItemIncluded(parentItem.id, parentItem.category)) return false;

      // Status filter
      if (mode === 'done-before-date' || mode === 'done-all-dates') {
        if (c.status !== 'done') return false;
      }

      // Date filter
      if (needsDate && beforeDate) {
        const itemDate = parentItem.updatedAt?.slice(0, 10) || parentItem.createdAt?.slice(0, 10);
        // Use the checklist item's todayDate or parent's date
        const checkDate = c.todayDate || itemDate;
        if (!checkDate || checkDate >= beforeDate) return false;
      }

      return true;
    });
  }, [data, selectedCategories, selectedItemIds, beforeDate, mode, needsDate]);

  const handleDownloadScreenshot = () => {
    if (affectedItems.length === 0) {
      toast.error('No tasks match the criteria');
      return;
    }
    // Generate text summary
    const lines = affectedItems.map(c => {
      const parent = data.items.find(i => i.id === c.parentItemId);
      return `[${c.status}] ${parent?.title || 'Unknown'} > ${c.title}`;
    });
    const text = `Deleted Tasks Backup - ${new Date().toISOString()}\n${'='.repeat(50)}\n\n${lines.join('\n')}`;
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `deleted-tasks-backup-${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Backup downloaded');
  };

  const handleDelete = async () => {
    if (affectedItems.length === 0) {
      toast.error('No tasks match the criteria');
      return;
    }
    setDeleting(true);
    try {
      // Download backup first
      handleDownloadScreenshot();
      // Delete all affected items
      for (const item of affectedItems) {
        deleteChecklistItem(item.id);
      }
      toast.success(`Deleted ${affectedItems.length} tasks`);
      onOpenChange(false);
      setConfirming(false);
    } catch {
      toast.error('Failed to delete some tasks');
    }
    setDeleting(false);
  };

  const catLabel = (cat: Category) => cat === 'course' ? 'Courses' : cat === 'project' ? 'Projects' : 'Others';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Trash2 className="w-5 h-5 text-destructive" />
            {title}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Date picker */}
          {needsDate && (
            <div>
              <Label className="text-sm font-medium">Before date</Label>
              <Input type="date" value={beforeDate} onChange={e => setBeforeDate(e.target.value)} className="mt-1" />
            </div>
          )}

          {/* Category selection */}
          <div>
            <Label className="text-sm font-medium mb-2 block">Select scope</Label>
            <div className="space-y-2">
              {categories.map(cat => (
                <div key={cat} className="border rounded-lg">
                  <div className="flex items-center gap-2 p-2">
                    <Checkbox
                      checked={selectedCategories.has(cat)}
                      onCheckedChange={() => toggleCategory(cat)}
                    />
                    <button
                      className="flex-1 flex items-center justify-between text-sm font-medium text-left"
                      onClick={() => setExpandedCat(expandedCat === cat ? null : cat)}
                    >
                      <span>All {catLabel(cat)}</span>
                      <div className="flex items-center gap-1">
                        <Badge variant="secondary" className="text-xs">{itemsByCategory[cat].length}</Badge>
                        {expandedCat === cat ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                      </div>
                    </button>
                  </div>
                  {expandedCat === cat && (
                    <div className="border-t px-2 pb-2 pt-1 space-y-1 max-h-40 overflow-y-auto">
                      {itemsByCategory[cat].length === 0 ? (
                        <p className="text-xs text-muted-foreground py-1">No items</p>
                      ) : (
                        itemsByCategory[cat].map(item => (
                          <label key={item.id} className="flex items-center gap-2 text-sm cursor-pointer hover:bg-muted/50 rounded px-1 py-0.5">
                            <Checkbox
                              checked={selectedCategories.has(cat) || selectedItemIds.has(item.id)}
                              disabled={selectedCategories.has(cat)}
                              onCheckedChange={() => toggleItem(item.id)}
                            />
                            <span className="truncate">{item.title}</span>
                          </label>
                        ))
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Preview */}
          <div className="p-3 rounded-lg bg-muted/30 border">
            <p className="text-sm font-medium">
              {affectedItems.length} task{affectedItems.length !== 1 ? 's' : ''} will be deleted
            </p>
            {affectedItems.length > 0 && affectedItems.length <= 20 && (
              <div className="mt-2 space-y-0.5 max-h-32 overflow-y-auto">
                {affectedItems.map(c => {
                  const parent = data.items.find(i => i.id === c.parentItemId);
                  return (
                    <p key={c.id} className="text-xs text-muted-foreground truncate">
                      <Badge variant="outline" className="text-[10px] mr-1">{c.status}</Badge>
                      {parent?.title} › {c.title}
                    </p>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <DialogFooter className="flex-col sm:flex-row gap-2">
          <Button variant="outline" size="sm" onClick={handleDownloadScreenshot} disabled={affectedItems.length === 0}>
            <Download className="w-4 h-4 mr-1" /> Backup First
          </Button>
          {!confirming ? (
            <Button variant="destructive" size="sm" onClick={() => setConfirming(true)} disabled={affectedItems.length === 0}>
              <Trash2 className="w-4 h-4 mr-1" /> Delete {affectedItems.length} Tasks
            </Button>
          ) : (
            <Button variant="destructive" size="sm" onClick={handleDelete} disabled={deleting}>
              {deleting ? 'Deleting...' : 'Confirm Delete (backup will download)'}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
