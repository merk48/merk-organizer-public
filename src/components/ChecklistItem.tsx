import React, { useState } from 'react';
import { useAuth } from '@clerk/clerk-react';
import { ChecklistItem as ChecklistItemType, TaskStatus } from '@/types';
import { useApp } from '@/context/AppContext';
import { Trash2, Circle, Clock, CheckCircle2, GripVertical, CalendarDays, Youtube, Link, Edit2, Check, X, ExternalLink } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

const statusConfig: Record<TaskStatus, { icon: typeof Circle; label: string; className: string; next: TaskStatus }> = {
  'todo': { icon: Circle, label: 'To-Do', className: 'text-muted-foreground hover:text-foreground', next: 'in-progress' },
  'in-progress': { icon: Clock, label: 'In Progress', className: 'text-warning', next: 'done' },
  'done': { icon: CheckCircle2, label: 'Done', className: 'text-accent', next: 'todo' },
};

interface ChecklistItemProps {
  item: ChecklistItemType;
  sortable?: boolean;
}

export function ChecklistItemRow({ item, sortable = true }: ChecklistItemProps) {
  const { setChecklistItemStatus, deleteChecklistItem, updateChecklistItem } = useApp();
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(item.title);
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  // Link editing state
  const [editingLink, setEditingLink] = useState(false);
  const [linkDraft, setLinkDraft] = useState('');

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id, disabled: !sortable });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
    zIndex: isDragging ? 50 : undefined,
  };

  const handleSave = () => {
    if (editTitle.trim()) {
      updateChecklistItem(item.id, { title: editTitle.trim() });
    }
    setEditing(false);
  };

  const handleSaveLink = () => {
    const url = linkDraft.trim();
    if (!url) {
      // Remove link
      const newMeta = { ...(item.metadata || {}) };
      delete newMeta.videoUrl;
      delete newMeta.videoId;
      delete newMeta.timestamp;
      updateChecklistItem(item.id, { metadata: Object.keys(newMeta).length > 0 ? newMeta : undefined });
    } else {
      const newMeta = { ...(item.metadata || {}), videoUrl: url };
      // Auto-detect YouTube
      const ytMatch = url.match(/(?:youtube\.com\/watch\?.*v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/);
      if (ytMatch) {
        newMeta.videoId = ytMatch[1];
        try {
          const u = new URL(url);
          const t = u.searchParams.get('t');
          if (t) newMeta.timestamp = t.replace('s', '');
        } catch {}
      } else {
        delete newMeta.videoId;
        delete newMeta.timestamp;
      }
      updateChecklistItem(item.id, { metadata: newMeta });
    }
    setEditingLink(false);
  };

  const status = item.status || 'todo';
  const config = statusConfig[status];
  const StatusIcon = config.icon;

  // Determine URL & type
  const videoUrl = item.metadata?.videoUrl || (item.metadata?.videoId
    ? `https://www.youtube.com/watch?v=${item.metadata.videoId}${item.metadata.timestamp ? `&t=${item.metadata.timestamp}s` : ''}`
    : undefined);
  const isYoutube = !!(item.metadata?.videoId || (item.metadata?.videoUrl && (item.metadata.videoUrl.includes('youtube.com') || item.metadata.videoUrl.includes('youtu.be'))));
  const hasLink = !!videoUrl;

  if (editingLink) {
    return (
      <div
        ref={setNodeRef}
        style={style}
        className="flex items-center gap-2 py-1.5 px-2 rounded-md bg-muted/30"
      >
        <span className="text-xs text-muted-foreground shrink-0">Link:</span>
        <input
          value={linkDraft}
          onChange={e => setLinkDraft(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') handleSaveLink(); if (e.key === 'Escape') setEditingLink(false); }}
          placeholder="https://..."
          className="flex-1 bg-transparent border-b border-primary/30 outline-none text-xs py-0.5"
          autoFocus
        />
        <button onClick={handleSaveLink} className="shrink-0 text-accent"><Check className="w-3.5 h-3.5" /></button>
        <button onClick={() => setEditingLink(false)} className="shrink-0 text-muted-foreground"><X className="w-3.5 h-3.5" /></button>
      </div>
    );
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="group flex items-center gap-2 py-1.5 px-2 rounded-md hover:bg-muted/50 transition-colors"
    >
      {sortable && (
        <button
          {...attributes}
          {...listeners}
          className="shrink-0 cursor-grab active:cursor-grabbing text-muted-foreground/40 hover:text-muted-foreground transition-colors touch-none"
        >
          <GripVertical className="w-4 h-4" />
        </button>
      )}

      <button
        onClick={() => setChecklistItemStatus(item.id, config.next)}
        className={`shrink-0 transition-all ${config.className}`}
        title={`${config.label} → ${statusConfig[config.next].label}`}
      >
        <StatusIcon className="w-5 h-5" />
      </button>

      {editing ? (
        <input
          value={editTitle}
          onChange={e => setEditTitle(e.target.value)}
          onBlur={handleSave}
          onKeyDown={e => e.key === 'Enter' && handleSave()}
          className="flex-1 bg-transparent border-b border-primary/30 outline-none text-sm py-0.5"
          autoFocus
        />
      ) : (
        <span
          onDoubleClick={() => { setEditing(true); setEditTitle(item.title); }}
          className={`flex-1 text-sm cursor-default ${status === 'done' ? 'checklist-item-done' : ''}`}
        >
          {item.title}
        </span>
      )}

      {/* Schedule for date */}
      <Popover open={datePickerOpen} onOpenChange={setDatePickerOpen}>
        <PopoverTrigger asChild>
          <button
            className={`shrink-0 transition-all ${item.todayDate ? 'text-primary' : 'opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-primary'}`}
            title={item.todayDate ? `Scheduled: ${item.todayDate}` : 'Schedule for a day'}
          >
            <CalendarDays className="w-3.5 h-3.5" />
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="end">
          <Calendar
            mode="single"
            selected={item.todayDate ? new Date(item.todayDate + 'T00:00:00') : undefined}
            onSelect={(date) => {
              if (date) {
                const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
                updateChecklistItem(item.id, { todayDate: key });
              } else {
                updateChecklistItem(item.id, { todayDate: undefined });
              }
              setDatePickerOpen(false);
            }}
            className="pointer-events-auto"
          />
          {item.todayDate && (
            <div className="px-3 pb-2">
              <button
                onClick={() => { updateChecklistItem(item.id, { todayDate: undefined }); setDatePickerOpen(false); }}
                className="text-xs text-destructive hover:underline"
              >
                Remove date
              </button>
            </div>
          )}
        </PopoverContent>
      </Popover>

      {item.todayDate && (
        <span className="text-xs px-1.5 py-0.5 rounded bg-primary/10 text-primary font-medium flex items-center gap-0.5" title={`Scheduled for ${item.todayDate}`}>
          {(() => {
            const today = new Date();
            const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
            if (item.todayDate === todayKey) return 'Today';
            const d = new Date(item.todayDate + 'T00:00:00');
            return `${d.getDate()} ${d.toLocaleString('en', { month: 'short' })}`;
          })()}
        </span>
      )}

      {status === 'in-progress' && (
        <span className="text-xs px-1.5 py-0.5 rounded bg-warning/15 text-warning font-medium">In Progress</span>
      )}

      {item.metadata?.duration && (
        <span className="text-xs text-muted-foreground font-mono">{item.metadata.duration}</span>
      )}

      {/* Edit link button — always visible on hover if no link; visible if has link */}
      <button
        onClick={() => { setLinkDraft(videoUrl || ''); setEditingLink(true); }}
        className={`shrink-0 transition-all ${hasLink ? '' : 'opacity-0 group-hover:opacity-100'} text-muted-foreground hover:text-primary`}
        title={hasLink ? 'Edit link' : 'Add link'}
      >
        <Link className="w-3.5 h-3.5" />
      </button>

      {/* Open link — shown when there IS a link */}
      {videoUrl && (
        <a
          href={videoUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={`shrink-0 transition-colors ${isYoutube ? 'text-red-500 hover:text-red-600' : 'text-blue-500 hover:text-blue-600'}`}
          title={`Open ${isYoutube ? 'YouTube video' : 'link'}: ${videoUrl}`}
        >
          {isYoutube ? <Youtube className="w-3.5 h-3.5" /> : <ExternalLink className="w-3.5 h-3.5" />}
        </a>
      )}

      <button
        onClick={() => deleteChecklistItem(item.id)}
        className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-all"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

interface AddChecklistItemProps {
  parentItemId: string;
  parentSectionId?: string;
  existingCount: number;
}

type TaskType = 'text' | 'youtube' | 'link';

export function AddChecklistItem({ parentItemId, parentSectionId, existingCount }: AddChecklistItemProps) {
  const { createChecklistItem } = useApp();
  const { getToken } = useAuth();
  const [value, setValue] = useState('');
  const [active, setActive] = useState(false);
  const [taskType, setTaskType] = useState<TaskType>('text');
  const [linkUrl, setLinkUrl] = useState('');
  const [duration, setDuration] = useState('');
  const [fetchingDuration, setFetchingDuration] = useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);

  const fetchYouTubeDuration = async (url: string) => {
    try {
      const videoIdMatch = url.match(/(?:youtube\.com\/watch\?.*v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/);
      if (!videoIdMatch) return;
      setFetchingDuration(true);
      const token = await getToken();
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const anonKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
      const res = await fetch(`${supabaseUrl}/functions/v1/youtube-fetch`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': anonKey,
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ sourceType: 'singleVideo', sourceUrl: url }),
      });
      const data = await res.json();
      if (data?.duration) {
        setDuration(data.duration);
      }
    } catch {} finally {
      setFetchingDuration(false);
    }
  };

  const handleAdd = () => {
    if (!value.trim()) return;
    const metadata: Record<string, string> = {};
    if (taskType === 'youtube' && linkUrl.trim()) {
      metadata.videoUrl = linkUrl.trim();
      try {
        const url = new URL(linkUrl.trim());
        const vid = url.searchParams.get('v');
        if (vid) metadata.videoId = vid;
        const t = url.searchParams.get('t');
        if (t) metadata.timestamp = t.replace('s', '');
      } catch {}
      if (duration.trim()) metadata.duration = duration.trim();
    }
    if (taskType === 'link' && linkUrl.trim()) {
      metadata.videoUrl = linkUrl.trim();
    }
    createChecklistItem({
      parentItemId,
      parentSectionId,
      title: value.trim(),
      order: existingCount,
      isDone: false,
      status: 'todo',
      metadata: Object.keys(metadata).length > 0 ? metadata : undefined,
    });
    setValue('');
    setLinkUrl('');
    setDuration('');
  };

  const handleBlur = (e: React.FocusEvent) => {
    if (containerRef.current?.contains(e.relatedTarget as Node)) return;
    if (!value.trim() && !linkUrl.trim()) {
      setActive(false);
      setTaskType('text');
    }
  };

  if (!active) {
    return (
      <button
        onClick={() => setActive(true)}
        className="text-xs text-muted-foreground hover:text-foreground py-1.5 px-2 transition-colors"
      >
        + Add item
      </button>
    );
  }

  return (
    <div ref={containerRef} className="px-2 py-1.5 space-y-1.5">
      {/* Type selector */}
      <div className="flex gap-1">
        {(['text', 'youtube', 'link'] as TaskType[]).map(t => (
          <button
            key={t}
            onClick={() => setTaskType(t)}
            className={`text-[10px] px-2 py-0.5 rounded-full transition-colors ${taskType === t ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}`}
          >
            {t === 'text' ? 'Text' : t === 'youtube' ? 'YouTube' : 'Link'}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-2">
        <div className="shrink-0 w-5 h-5 rounded border-2 border-border opacity-30" />
        <input
          value={value}
          onChange={e => setValue(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter' && (taskType === 'text' || linkUrl.trim() || taskType === 'link')) handleAdd();
            if (e.key === 'Escape') { setActive(false); setValue(''); setTaskType('text'); }
          }}
          onBlur={handleBlur}
          placeholder={taskType === 'youtube' ? 'Video title...' : taskType === 'link' ? 'Link title...' : 'New item...'}
          className="flex-1 bg-transparent outline-none text-sm placeholder:text-muted-foreground/50"
          autoFocus
        />
      </div>
      {(taskType === 'youtube' || taskType === 'link') && (
        <div className="flex items-center gap-2 pl-7">
          <input
            value={linkUrl}
            onChange={e => {
              setLinkUrl(e.target.value);
              if (taskType === 'youtube' && (e.target.value.includes('youtube.com/watch') || e.target.value.includes('youtu.be/'))) {
                fetchYouTubeDuration(e.target.value);
              }
            }}
            onBlur={handleBlur}
            onKeyDown={e => { if (e.key === 'Enter') handleAdd(); }}
            placeholder={taskType === 'youtube' ? 'https://youtube.com/watch?v=...' : 'https://...'}
            className="flex-1 bg-transparent outline-none text-xs placeholder:text-muted-foreground/50 border-b border-border/50 py-0.5"
          />
          {taskType === 'youtube' && (
            <span className="text-xs text-muted-foreground font-mono w-16 text-right">
              {fetchingDuration ? '...' : duration || '—'}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
