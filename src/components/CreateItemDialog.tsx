import { useState, useEffect } from 'react';
import { useApp } from '@/context/AppContext';
import { useUser, useAuth } from '@clerk/clerk-react';
import { Category, SourceType, ProjectType } from '@/types';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import * as templatesApi from '@/lib/apis/projectTemplatesApi';
import type { TemplateDTO } from '@/lib/apis/projectTemplatesApi';

// No more hardcoded PROJECT_TEMPLATES — user creates their own templates

interface FetchedItem {
  title: string;
  videoId?: string;
  videoUrl?: string;
  timestamp?: string;
  duration?: string;
  order: number;
  selected: boolean;
}

interface CreateItemDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  category: Category;
  onCreated?: (id: string) => void;
}

export function CreateItemDialog({ open, onOpenChange, category, onCreated }: CreateItemDialogProps) {
  const { createItem, createChecklistItems, createSection } = useApp();
  const { user } = useUser();
  const { getToken } = useAuth();
  const userId = user?.id ?? '';
  const { toast } = useToast();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [sourceType, setSourceType] = useState<SourceType>('manual');
  const [sourceUrl, setSourceUrl] = useState('');
  const [projectType, setProjectType] = useState<ProjectType>('web-application');
  const [tags, setTags] = useState('');
  const [fetching, setFetching] = useState(false);
  const [fetchedItems, setFetchedItems] = useState<FetchedItem[]>([]);
  const [fetchError, setFetchError] = useState('');

  // Templates for project category
  const [availableTemplates, setAvailableTemplates] = useState<TemplateDTO[]>([]);
  const [selectedTemplateIds, setSelectedTemplateIds] = useState<Set<string>>(new Set());
  const [loadingTemplates, setLoadingTemplates] = useState(false);

  useEffect(() => {
    if (open && category === 'project' && userId) {
      setLoadingTemplates(true);
      templatesApi.fetchTemplates(userId, 'project').then(res => {
        setAvailableTemplates(res.data ?? []);
        setLoadingTemplates(false);
      });
    }
  }, [open, category, userId]);

  const reset = () => {
    setTitle(''); setDescription(''); setSourceType('manual');
    setSourceUrl(''); setProjectType('web-application'); setTags('');
    setFetchedItems([]); setFetchError(''); setFetching(false);
    setSelectedTemplateIds(new Set());
  };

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
        headers: { 'Content-Type': 'application/json', 'apikey': anonKey, 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ sourceType, sourceUrl: sourceUrl.trim() }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);

      const items: FetchedItem[] = data.items.map((item: any) => ({
        title: item.title, videoId: item.videoId, videoUrl: item.videoUrl,
        timestamp: item.timestamp, duration: item.duration, order: item.order, selected: true,
      }));
      setFetchedItems(items);
    } catch (err: any) {
      setFetchError(err.message || 'Failed to fetch from YouTube');
    } finally {
      setFetching(false);
    }
  };

  const toggleItem = (index: number) => {
    setFetchedItems(prev => prev.map((item, i) => i === index ? { ...item, selected: !item.selected } : item));
  };

  const toggleAll = (selected: boolean) => {
    setFetchedItems(prev => prev.map(item => ({ ...item, selected })));
  };

  const handleCreate = () => {
    if (!title.trim()) return;
    const item = createItem({
      title: title.trim(),
      description: description.trim(),
      category,
      sourceType: category === 'course' ? sourceType : undefined,
      sourceUrl: category === 'course' && sourceType !== 'manual' ? sourceUrl : undefined,
      projectType: category === 'project' ? projectType : undefined,
      tags: tags.split(',').map(t => t.trim()).filter(Boolean),
    });

    // Import selected templates for projects
    if (category === 'project' && selectedTemplateIds.size > 0) {
      (async () => {
        let totalTasks = 0;
        let totalSections = 0;
        for (const templateId of selectedTemplateIds) {
          const res = await templatesApi.fetchFullTemplate(templateId);
          if (!res.data) continue;
          const { sections: tSections, tasks: tTasks } = res.data;
          const sectionMap = new Map<string, string>();
          for (const ts of tSections) {
            const newSection = createSection({ itemId: item.id, title: ts.title, order: totalSections });
            sectionMap.set(ts.id, newSection.id);
            totalSections++;
          }
          const checklistItems = tTasks.map((tt, i) => ({
            parentItemId: item.id,
            parentSectionId: tt.sectionId ? sectionMap.get(tt.sectionId) : undefined,
            title: tt.title,
            order: totalTasks + i,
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
        if (totalTasks > 0 || totalSections > 0) {
          toast({ title: 'Templates applied', description: `Added ${totalSections} sections and ${totalTasks} tasks` });
        }
      })();
    }

    // Create checklist items from fetched YouTube data
    const selectedItems = fetchedItems.filter(fi => fi.selected);
    if (selectedItems.length > 0) {
      createChecklistItems(selectedItems.map(fi => ({
        parentItemId: item.id,
        title: fi.title,
        order: fi.order,
        isDone: false,
        status: 'todo' as const,
        metadata: { videoId: fi.videoId, videoUrl: fi.videoUrl, timestamp: fi.timestamp, duration: fi.duration },
      })));
      toast({ title: 'Course created', description: `Added ${selectedItems.length} items from YouTube` });
    }

    reset();
    onOpenChange(false);
    onCreated?.(item.id);
  };

  const categoryLabel = category.charAt(0).toUpperCase() + category.slice(1);
  const selectedCount = fetchedItems.filter(f => f.selected).length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>New {categoryLabel}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2 overflow-y-auto flex-1">
          <div className="space-y-1.5">
            <Label htmlFor="title">Title</Label>
            <Input id="title" value={title} onChange={e => setTitle(e.target.value)} placeholder={`${categoryLabel} title`} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="desc">Description</Label>
            <Textarea id="desc" value={description} onChange={e => setDescription(e.target.value)} placeholder="Optional description" rows={2} />
          </div>

          {category === 'course' && (
            <>
              <div className="space-y-1.5">
                <Label>Source Type</Label>
                <Select value={sourceType} onValueChange={v => { setSourceType(v as SourceType); setFetchedItems([]); setFetchError(''); }}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="playlist">YouTube Playlist</SelectItem>
                    <SelectItem value="longVideo">Long Video (Chapters)</SelectItem>
                    <SelectItem value="manual">Manual</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {sourceType !== 'manual' && (
                <div className="space-y-1.5">
                  <Label htmlFor="url">YouTube URL</Label>
                  <div className="flex gap-2">
                    <Input
                      id="url" value={sourceUrl} onChange={e => setSourceUrl(e.target.value)}
                      placeholder={sourceType === 'playlist' ? 'https://youtube.com/playlist?list=...' : 'https://youtube.com/watch?v=...'}
                      className="flex-1"
                    />
                    <Button type="button" variant="secondary" onClick={handleFetch} disabled={fetching || !sourceUrl.trim()} className="shrink-0">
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
                  <div className="flex items-center justify-between">
                    <Label className="text-sm">{sourceType === 'playlist' ? 'Videos' : 'Chapters'} ({selectedCount}/{fetchedItems.length} selected)</Label>
                    <div className="flex gap-1">
                      <button onClick={() => toggleAll(true)} className="text-xs text-muted-foreground hover:text-foreground px-1.5 py-0.5">All</button>
                      <button onClick={() => toggleAll(false)} className="text-xs text-muted-foreground hover:text-foreground px-1.5 py-0.5">None</button>
                    </div>
                  </div>
                  <div className="max-h-48 overflow-y-auto border border-border rounded-md divide-y divide-border">
                    {fetchedItems.map((fi, i) => (
                      <label key={i} className="flex items-center gap-2 px-3 py-2 hover:bg-muted/50 cursor-pointer text-sm transition-colors">
                        <input type="checkbox" checked={fi.selected} onChange={() => toggleItem(i)} className="rounded border-border" />
                        <span className={`flex-1 truncate ${!fi.selected ? 'text-muted-foreground' : ''}`}>{fi.title}</span>
                        {fi.duration && <span className="text-xs text-muted-foreground font-mono shrink-0">{fi.duration}</span>}
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {category === 'project' && (
            <>
              <div className="space-y-1.5">
                <Label>Project Type</Label>
                <Select value={projectType} onValueChange={v => setProjectType(v as ProjectType)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="web-application">Web Application</SelectItem>
                    <SelectItem value="mobile-application">Mobile Application</SelectItem>
                    <SelectItem value="tutorial-application">Tutorial</SelectItem>
                    <SelectItem value="team-application">Team Application</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {availableTemplates.length > 0 && (
                <div className="space-y-1.5">
                  <Label>Apply Templates (optional)</Label>
                  <div className="max-h-32 overflow-y-auto border border-border rounded-md divide-y divide-border">
                    {availableTemplates.map(t => (
                      <label key={t.id} className="flex items-center gap-2 px-3 py-2 hover:bg-muted/50 cursor-pointer text-sm transition-colors">
                        <Checkbox
                          checked={selectedTemplateIds.has(t.id)}
                          onCheckedChange={() => {
                            setSelectedTemplateIds(prev => {
                              const next = new Set(prev);
                              if (next.has(t.id)) next.delete(t.id); else next.add(t.id);
                              return next;
                            });
                          }}
                        />
                        <span className="flex-1 truncate">{t.name}</span>
                      </label>
                    ))}
                  </div>
                  <p className="text-[10px] text-muted-foreground">Selected templates will add their sections & tasks to the new project</p>
                </div>
              )}
            </>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="tags">Tags (comma separated)</Label>
            <Input id="tags" value={tags} onChange={e => setTags(e.target.value)} placeholder="react, frontend" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => { reset(); onOpenChange(false); }}>Cancel</Button>
          <Button onClick={handleCreate} disabled={!title.trim()}>
            Create{fetchedItems.filter(f => f.selected).length > 0 ? ` (${selectedCount} items)` : ''}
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
