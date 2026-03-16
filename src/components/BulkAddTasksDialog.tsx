import { useState } from 'react';
import { useApp } from '@/context/AppContext';
import { Section } from '@/types';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { ListPlus } from 'lucide-react';

interface BulkAddTasksDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  itemId: string;
  sections: Section[];
  existingCount: number;
  useSections: boolean;
}

export function BulkAddTasksDialog({ open, onOpenChange, itemId, sections, existingCount, useSections }: BulkAddTasksDialogProps) {
  const { createChecklistItems } = useApp();
  const { toast } = useToast();
  const [text, setText] = useState('');
  const [sectionId, setSectionId] = useState<string>(sections[0]?.id || '');

  const parseTasks = (input: string) => {
    return input
      .split('\n')
      .map(line => line.replace(/^[\s\-\*\d.)\]]+/, '').trim())
      .filter(Boolean);
  };

  const preview = parseTasks(text);

  const handleAdd = () => {
    if (preview.length === 0) return;

    createChecklistItems(
      preview.map((title, i) => ({
        parentItemId: itemId,
        parentSectionId: useSections && sectionId ? sectionId : undefined,
        title,
        order: existingCount + i,
        isDone: false,
        status: 'todo' as const,
      }))
    );

    toast({ title: 'Tasks added', description: `Created ${preview.length} tasks` });
    setText('');
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ListPlus className="w-5 h-5" />
            Bulk Add Tasks
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2 overflow-y-auto flex-1">
          {useSections && sections.length > 0 && (
            <div className="space-y-1.5">
              <Label>Section</Label>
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

          <div className="space-y-1.5">
            <Label>Tasks (one per line)</Label>
            <Textarea
              value={text}
              onChange={e => setText(e.target.value)}
              placeholder={"Task 1\nTask 2\nTask 3\n\nYou can also paste bullet lists:\n- Design UI\n- Build API\n- Write tests"}
              rows={10}
              className="font-mono text-sm"
            />
          </div>

          {preview.length > 0 && (
            <div className="space-y-1.5">
              <Label className="text-sm text-muted-foreground">{preview.length} task{preview.length !== 1 ? 's' : ''} to create</Label>
              <div className="max-h-40 overflow-y-auto border border-border rounded-md divide-y divide-border">
                {preview.map((title, i) => (
                  <div key={i} className="flex items-center gap-2 px-3 py-1.5 text-sm">
                    <span className="text-muted-foreground font-mono text-xs w-5 text-right shrink-0">{i + 1}</span>
                    <span className="truncate">{title}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => { setText(''); onOpenChange(false); }}>Cancel</Button>
          <Button onClick={handleAdd} disabled={preview.length === 0}>
            Add {preview.length} task{preview.length !== 1 ? 's' : ''}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
