import { useState, useEffect, useCallback } from "react";
import { ChecklistItem, Item, Section } from "@/types";
import { useApp } from "@/context/AppContext";
import { useToast } from "@/hooks/use-toast";
import {
  ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuSub,
  ContextMenuSubContent, ContextMenuSubTrigger, ContextMenuTrigger, ContextMenuSeparator,
} from "@/components/ui/context-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Copy, Scissors, ClipboardPaste, Trash2 } from "lucide-react";

export interface ClipboardData {
  tasks: ChecklistItem[];
  action: "copy" | "cut";
  sourceItemId: string;
}

// Global clipboard state
let globalClipboard: ClipboardData | null = null;

export function useTaskClipboard() {
  const [clipboard, setClipboard] = useState<ClipboardData | null>(globalClipboard);

  const copy = useCallback((tasks: ChecklistItem[], sourceItemId: string) => {
    globalClipboard = { tasks, action: "copy", sourceItemId };
    setClipboard(globalClipboard);
  }, []);

  const cut = useCallback((tasks: ChecklistItem[], sourceItemId: string) => {
    globalClipboard = { tasks, action: "cut", sourceItemId };
    setClipboard(globalClipboard);
  }, []);

  const clear = useCallback(() => {
    globalClipboard = null;
    setClipboard(null);
  }, []);

  // Sync with global on mount
  useEffect(() => {
    const interval = setInterval(() => {
      if (globalClipboard !== clipboard) setClipboard(globalClipboard);
    }, 200);
    return () => clearInterval(interval);
  }, [clipboard]);

  return { clipboard, copy, cut, clear };
}

// Context menu wrapper for a single task
export function TaskContextMenu({ children, task, onDuplicate }: {
  children: React.ReactNode;
  task: ChecklistItem;
  onDuplicate: (task: ChecklistItem) => void;
}) {
  const { deleteChecklistItem } = useApp();
  const { toast } = useToast();
  const { copy, cut } = useTaskClipboard();

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>{children}</ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuItem onClick={() => { copy([task], task.parentItemId); toast({ title: "Task copied" }); }}>
          <Copy className="w-3.5 h-3.5 mr-2" />Copy
        </ContextMenuItem>
        <ContextMenuItem onClick={() => { cut([task], task.parentItemId); toast({ title: "Task cut" }); }}>
          <Scissors className="w-3.5 h-3.5 mr-2" />Cut
        </ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem onClick={() => onDuplicate(task)}>
          <Copy className="w-3.5 h-3.5 mr-2" />Duplicate
        </ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem onClick={() => deleteChecklistItem(task.id)} className="text-destructive">
          <Trash2 className="w-3.5 h-3.5 mr-2" />Delete
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
}

// Paste dialog to select destination
export function PasteTasksDialog({ open, onOpenChange, targetItemId, sections, existingCount }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  targetItemId: string;
  sections: Section[];
  existingCount: number;
}) {
  const { createChecklistItems, deleteChecklistItem } = useApp();
  const { toast } = useToast();
  const { clipboard, clear } = useTaskClipboard();
  const [targetSection, setTargetSection] = useState<string>("");

  if (!clipboard || clipboard.tasks.length === 0) return null;

  const handlePaste = () => {
    const tasks = clipboard.tasks;
    createChecklistItems(
      tasks.map((t, i) => ({
        parentItemId: targetItemId,
        parentSectionId: targetSection || undefined,
        title: t.title,
        order: existingCount + i,
        isDone: false,
        status: "todo",
        description: t.description,
        metadata: t.metadata,
      }))
    );

    if (clipboard.action === "cut") {
      tasks.forEach(t => deleteChecklistItem(t.id));
    }

    toast({ title: `${tasks.length} task(s) pasted` });
    clear();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ClipboardPaste className="w-5 h-5" />
            Paste {clipboard.tasks.length} Task(s)
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-3 py-2">
          {sections.length > 0 && (
            <div className="space-y-1.5">
              <Label className="text-sm">Target section (optional)</Label>
              <Select value={targetSection} onValueChange={setTargetSection}>
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue placeholder="No section (unsectioned)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value=" ">No section</SelectItem>
                  {sections.map(s => (
                    <SelectItem key={s.id} value={s.id}>{s.title}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <div className="max-h-32 overflow-y-auto border border-border rounded-md divide-y divide-border">
            {clipboard.tasks.map(t => (
              <div key={t.id} className="px-3 py-1.5 text-xs truncate">{t.title}</div>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            {clipboard.action === "cut" ? "Tasks will be moved (removed from original)." : "Tasks will be duplicated."}
          </p>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handlePaste}>
            <ClipboardPaste className="w-4 h-4 mr-1" />
            Paste
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
