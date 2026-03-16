import { useState } from "react";
import { Section, ChecklistItem } from "@/types";
import { useApp } from "@/context/AppContext";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BookOpen, ArrowRight } from "lucide-react";

interface ConvertSectionToCourseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  section: Section;
  tasks: ChecklistItem[];
}

export function ConvertSectionToCourseDialog({ open, onOpenChange, section, tasks }: ConvertSectionToCourseDialogProps) {
  const { createItem, createChecklistItems } = useApp();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [converting, setConverting] = useState(false);

  const handleConvert = () => {
    setConverting(true);
    try {
      const newItem = createItem({
        title: section.title,
        description: "",
        category: "course",
        tags: [],
      });

      if (tasks.length > 0) {
        createChecklistItems(
          tasks.map((t, i) => ({
            parentItemId: newItem.id,
            title: t.title,
            order: i,
            isDone: false,
            status: "todo",
            description: t.description,
            metadata: t.metadata,
          }))
        );
      }

      toast({
        title: "Course created",
        description: `"${section.title}" has been converted to a course with ${tasks.length} tasks.`,
      });
      onOpenChange(false);
      navigate(`/courses/${newItem.id}`);
    } catch {
      toast({ title: "Error", description: "Failed to convert section.", variant: "destructive" });
    } finally {
      setConverting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <BookOpen className="w-5 h-5" />
            Convert Section to Course
          </DialogTitle>
          <DialogDescription>
            This will create a new course using data from this section.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-3">
          <div className="p-3 rounded-lg bg-muted/50 border border-border space-y-3">
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Section</span>
              <ArrowRight className="w-3 h-3 text-muted-foreground" />
              <span className="text-xs text-muted-foreground">Course</span>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Name</span>
                <span className="text-sm font-medium">{section.title}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Tags</span>
                <span className="text-sm text-muted-foreground italic">Empty</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Tasks</span>
                <Badge variant="secondary">{tasks.length} tasks</Badge>
              </div>
            </div>
          </div>

          {tasks.length > 0 && (
            <div className="space-y-1">
              <span className="text-xs text-muted-foreground">Tasks to be copied:</span>
              <div className="max-h-32 overflow-y-auto border border-border rounded-md divide-y divide-border">
                {tasks.map(t => (
                  <div key={t.id} className="px-3 py-1.5 text-xs truncate">{t.title}</div>
                ))}
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleConvert} disabled={converting}>
            <BookOpen className="w-4 h-4 mr-1" />
            Create Course
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
