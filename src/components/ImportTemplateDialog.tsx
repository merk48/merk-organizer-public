import { useState, useEffect } from 'react';
import { useUser } from '@clerk/clerk-react';
import { useApp } from '@/context/AppContext';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Skeleton } from '@/components/ui/skeleton';
import { FileText, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import * as templatesApi from '@/lib/apis/projectTemplatesApi';
import type { TemplateDTO, FullTemplate } from '@/lib/apis/projectTemplatesApi';

interface ImportTemplateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  itemId: string;
  category: string;
  existingSections: { id: string; title: string }[];
  existingTaskCount: number;
}

export function ImportTemplateDialog({ open, onOpenChange, itemId, category, existingSections, existingTaskCount }: ImportTemplateDialogProps) {
  const { user } = useUser();
  const userId = user?.id ?? '';
  const { createSection, createChecklistItems } = useApp();
  const { toast } = useToast();

  const [templates, setTemplates] = useState<TemplateDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [importing, setImporting] = useState(false);

  useEffect(() => {
    if (!open || !userId) return;
    setLoading(true);
    templatesApi.fetchTemplates(userId, category).then(res => {
      setTemplates(res.data ?? []);
      setLoading(false);
    });
  }, [open, userId, category]);

  const toggleTemplate = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const handleImport = async () => {
    if (selectedIds.size === 0) return;
    setImporting(true);

    let totalTasks = 0;
    let totalSections = 0;

    for (const templateId of selectedIds) {
      const res = await templatesApi.fetchFullTemplate(templateId);
      if (!res.data) continue;
      const { sections: tSections, tasks: tTasks } = res.data;

      // Map template section ids to real section ids
      const sectionMap = new Map<string, string>();

      for (const ts of tSections) {
        // Check if section with same name already exists
        const existing = existingSections.find(es => es.title === ts.title);
        if (existing) {
          sectionMap.set(ts.id, existing.id);
        } else {
          const newSection = createSection({ itemId, title: ts.title, order: existingSections.length + totalSections });
          sectionMap.set(ts.id, newSection.id);
          totalSections++;
        }
      }

      // Create tasks
      const checklistItems = tTasks.map((tt, i) => ({
        parentItemId: itemId,
        parentSectionId: tt.sectionId ? sectionMap.get(tt.sectionId) : undefined,
        title: tt.title,
        order: existingTaskCount + totalTasks + i,
        isDone: false,
        status: 'todo' as const,
        metadata: tt.url ? {
          videoUrl: tt.taskType === 'youtube' ? tt.url : undefined,
          videoId: tt.taskType === 'youtube' ? extractVideoId(tt.url) : undefined,
        } : undefined,
      }));

      if (checklistItems.length > 0) {
        createChecklistItems(checklistItems);
        totalTasks += checklistItems.length;
      }
    }

    toast({ title: 'Templates imported', description: `Added ${totalSections} sections and ${totalTasks} tasks` });
    setSelectedIds(new Set());
    setImporting(false);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md max-h-[70vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Import Templates</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">Select templates to import their sections and tasks into this {category}. You can select multiple.</p>
        <div className="flex-1 overflow-y-auto space-y-1 py-2">
          {loading ? (
            Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-12 w-full rounded-md" />)
          ) : templates.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <FileText className="w-8 h-8 mx-auto mb-2 opacity-40" />
              <p className="text-sm">No templates yet.</p>
              <p className="text-xs mt-1">Create templates from the Templates page first.</p>
            </div>
          ) : (
            templates.map(t => (
              <label
                key={t.id}
                className="flex items-center gap-3 p-3 rounded-md hover:bg-muted/30 cursor-pointer transition-colors"
              >
                <Checkbox checked={selectedIds.has(t.id)} onCheckedChange={() => toggleTemplate(t.id)} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{t.name}</p>
                  {t.description && <p className="text-xs text-muted-foreground truncate">{t.description}</p>}
                </div>
              </label>
            ))
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleImport} disabled={selectedIds.size === 0 || importing}>
            {importing ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : null}
            Import {selectedIds.size > 0 ? `(${selectedIds.size})` : ''}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function extractVideoId(url?: string): string | undefined {
  if (!url) return undefined;
  const match = url.match(/(?:v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  return match?.[1];
}
