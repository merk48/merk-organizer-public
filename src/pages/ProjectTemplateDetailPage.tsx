import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useUser } from '@clerk/clerk-react';
import { ArrowLeft, Plus, Trash2, Edit2, Check, X, GripVertical, Link2, Youtube, FileText, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import * as api from '@/lib/apis/projectTemplatesApi';
import type { TemplateDTO, TemplateSectionDTO, TemplateTaskDTO } from '@/lib/apis/projectTemplatesApi';

export default function ProjectTemplateDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useUser();
  const userId = user?.id ?? '';
  const { toast } = useToast();

  const [template, setTemplate] = useState<TemplateDTO | null>(null);
  const [sections, setSections] = useState<TemplateSectionDTO[]>([]);
  const [tasks, setTasks] = useState<TemplateTaskDTO[]>([]);
  const [loading, setLoading] = useState(true);

  // Editing states
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const [addingSectionName, setAddingSectionName] = useState('');
  const [showAddSection, setShowAddSection] = useState(false);
  const [addingTaskTitle, setAddingTaskTitle] = useState('');
  const [addingTaskSectionId, setAddingTaskSectionId] = useState<string | null>(null); // null = unsectioned, 'section-id' = in section
  const [addingTaskUrl, setAddingTaskUrl] = useState('');

  useEffect(() => {
    if (!id) return;
    Promise.all([
      api.fetchTemplateSections(id),
      api.fetchTemplateTasks(id),
      (async () => {
        const res = await api.fetchFullTemplate(id);
        return res.data?.template ?? null;
      })(),
    ]).then(([secRes, taskRes, tmpl]) => {
      setSections(secRes.data ?? []);
      setTasks(taskRes.data ?? []);
      setTemplate(tmpl);
      setLoading(false);
    });
  }, [id]);

  if (loading) {
    return (
      <div className="animate-fade-in space-y-6">
        <div className="flex items-center gap-3">
          <Skeleton className="h-8 w-8 rounded-md" />
          <Skeleton className="h-7 w-64" />
        </div>
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-10 w-full rounded-md" />)}
        </div>
      </div>
    );
  }

  if (!template) {
    return (
      <div className="text-center py-16 text-muted-foreground">
        <p>Template not found</p>
        <button onClick={() => navigate('/templates')} className="text-primary text-sm hover:underline mt-2">Go back</button>
      </div>
    );
  }

  const handleSaveName = async () => {
    if (nameDraft.trim()) {
      await api.updateTemplate(template.id, { name: nameDraft.trim() });
      setTemplate(prev => prev ? { ...prev, name: nameDraft.trim() } : prev);
    }
    setEditingName(false);
  };

  const handleAddSection = async () => {
    if (!addingSectionName.trim()) return;
    const res = await api.createTemplateSection(template.id, userId, addingSectionName.trim(), sections.length);
    if (res.data) setSections(prev => [...prev, res.data!]);
    setAddingSectionName('');
    setShowAddSection(false);
  };

  const handleDeleteSection = async (sectionId: string) => {
    await api.deleteTemplateSection(sectionId);
    setSections(prev => prev.filter(s => s.id !== sectionId));
    setTasks(prev => prev.filter(t => t.sectionId !== sectionId));
    toast({ title: 'Section deleted' });
  };

  const detectTaskType = (url: string): string => {
    if (!url) return 'text';
    if (/youtube\.com|youtu\.be/i.test(url)) return 'youtube';
    return 'link';
  };

  const handleAddTask = async (sectionId?: string) => {
    if (!addingTaskTitle.trim()) return;
    const taskType = detectTaskType(addingTaskUrl);
    const sectionTasks = tasks.filter(t => (t.sectionId || null) === (sectionId || null));
    const res = await api.createTemplateTask(template.id, userId, {
      title: addingTaskTitle.trim(),
      taskType,
      sectionId,
      url: addingTaskUrl.trim() || undefined,
      order: sectionTasks.length,
    });
    if (res.data) setTasks(prev => [...prev, res.data!]);
    setAddingTaskTitle('');
    setAddingTaskUrl('');
    setAddingTaskSectionId(null);
  };

  const handleDeleteTask = async (taskId: string) => {
    await api.deleteTemplateTask(taskId);
    setTasks(prev => prev.filter(t => t.id !== taskId));
  };

  const unsectionedTasks = tasks.filter(t => !t.sectionId).sort((a, b) => a.order - b.order);

  const taskIcon = (type: string) => {
    if (type === 'youtube') return <Youtube className="w-3.5 h-3.5 text-red-500" />;
    if (type === 'link') return <Link2 className="w-3.5 h-3.5 text-blue-500" />;
    return <FileText className="w-3.5 h-3.5 text-muted-foreground" />;
  };

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate('/templates')} className="p-1.5 rounded-md hover:bg-muted transition-colors">
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div className="flex-1 min-w-0">
          {editingName ? (
            <div className="flex items-center gap-2">
              <input
                value={nameDraft}
                onChange={e => setNameDraft(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') handleSaveName(); if (e.key === 'Escape') setEditingName(false); }}
                className="text-xl font-bold bg-transparent border-b-2 border-primary outline-none flex-1"
                autoFocus
              />
              <button onClick={handleSaveName} className="p-1 text-accent"><Check className="w-4 h-4" /></button>
              <button onClick={() => setEditingName(false)} className="p-1 text-muted-foreground"><X className="w-4 h-4" /></button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold truncate">{template.name}</h1>
              <button onClick={() => { setNameDraft(template.name); setEditingName(true); }} className="p-1 text-muted-foreground hover:text-foreground">
                <Edit2 className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          <p className="text-xs text-muted-foreground mt-0.5">Define sections and tasks for this template</p>
        </div>
      </div>

      {/* Sections */}
      {sections.map(section => {
        const sectionTasks = tasks.filter(t => t.sectionId === section.id).sort((a, b) => a.order - b.order);
        return (
          <div key={section.id} className="border border-border rounded-lg mb-4 overflow-hidden">
            <div className="flex items-center gap-2 px-3 py-2.5 bg-muted/30 group">
              <GripVertical className="w-4 h-4 text-muted-foreground/40" />
              <span className="flex-1 text-sm font-medium">{section.title}</span>
              <span className="text-xs text-muted-foreground font-mono">{sectionTasks.length}</span>
              <button onClick={() => handleDeleteSection(section.id)} className="p-1 text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-all">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="px-2 py-1 space-y-0.5 min-h-[32px]">
              {sectionTasks.map(task => (
                <div key={task.id} className="flex items-center gap-2 py-1.5 px-2 rounded-md hover:bg-muted/30 group text-sm">
                  {taskIcon(task.taskType)}
                  <span className="flex-1 truncate">{task.title}</span>
                  {task.url && <span className="text-[10px] text-muted-foreground truncate max-w-[120px]">{task.url}</span>}
                  <button onClick={() => handleDeleteTask(task.id)} className="p-0.5 text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-all">
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
              {/* Inline add task for this section */}
              {addingTaskSectionId === section.id ? (
                <div className="flex items-center gap-2 py-1 px-2">
                  <Input
                    value={addingTaskTitle}
                    onChange={e => setAddingTaskTitle(e.target.value)}
                    placeholder="Task title..."
                    className="h-8 text-sm flex-1"
                    autoFocus
                    onKeyDown={e => { if (e.key === 'Enter') handleAddTask(section.id); if (e.key === 'Escape') { setAddingTaskSectionId(null); setAddingTaskTitle(''); setAddingTaskUrl(''); } }}
                  />
                  <Input
                    value={addingTaskUrl}
                    onChange={e => setAddingTaskUrl(e.target.value)}
                    placeholder="URL (optional)"
                    className="h-8 text-sm w-40"
                    onKeyDown={e => { if (e.key === 'Enter') handleAddTask(section.id); }}
                  />
                  <button onClick={() => handleAddTask(section.id)} className="p-1 text-accent"><Check className="w-4 h-4" /></button>
                  <button onClick={() => { setAddingTaskSectionId(null); setAddingTaskTitle(''); setAddingTaskUrl(''); }} className="p-1 text-muted-foreground"><X className="w-4 h-4" /></button>
                </div>
              ) : (
                <button
                  onClick={() => setAddingTaskSectionId(section.id)}
                  className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground py-1 px-2 transition-colors"
                >
                  <Plus className="w-3 h-3" /> Add task
                </button>
              )}
            </div>
          </div>
        );
      })}

      {/* Add section button */}
      <div className="mb-4">
        {showAddSection ? (
          <div className="flex items-center gap-2">
            <Input
              value={addingSectionName}
              onChange={e => setAddingSectionName(e.target.value)}
              placeholder="Section name..."
              className="max-w-xs h-9"
              autoFocus
              onKeyDown={e => { if (e.key === 'Enter') handleAddSection(); if (e.key === 'Escape') setShowAddSection(false); }}
            />
            <button onClick={handleAddSection} className="p-2 text-accent"><Check className="w-4 h-4" /></button>
            <button onClick={() => setShowAddSection(false)} className="p-2 text-muted-foreground"><X className="w-4 h-4" /></button>
          </div>
        ) : (
          <button onClick={() => setShowAddSection(true)} className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground py-2 transition-colors">
            <Plus className="w-4 h-4" /> Add section
          </button>
        )}
      </div>

      {/* Unsectioned tasks */}
      <div className="mb-4">
        {(unsectionedTasks.length > 0 || sections.length > 0) && (
          <p className="text-xs text-muted-foreground mb-1 px-1">No section</p>
        )}
        <div className="space-y-0.5">
          {unsectionedTasks.map(task => (
            <div key={task.id} className="flex items-center gap-2 py-1.5 px-2 rounded-md hover:bg-muted/30 group text-sm">
              {taskIcon(task.taskType)}
              <span className="flex-1 truncate">{task.title}</span>
              {task.url && <span className="text-[10px] text-muted-foreground truncate max-w-[120px]">{task.url}</span>}
              <button onClick={() => handleDeleteTask(task.id)} className="p-0.5 text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-all">
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
        {/* Add unsectioned task */}
        {addingTaskSectionId === '__unsectioned__' ? (
          <div className="flex items-center gap-2 py-1 px-2 mt-1">
            <Input
              value={addingTaskTitle}
              onChange={e => setAddingTaskTitle(e.target.value)}
              placeholder="Task title..."
              className="h-8 text-sm flex-1"
              autoFocus
              onKeyDown={e => { if (e.key === 'Enter') handleAddTask(undefined); if (e.key === 'Escape') { setAddingTaskSectionId(null); setAddingTaskTitle(''); setAddingTaskUrl(''); } }}
            />
            <Input
              value={addingTaskUrl}
              onChange={e => setAddingTaskUrl(e.target.value)}
              placeholder="URL (optional)"
              className="h-8 text-sm w-40"
              onKeyDown={e => { if (e.key === 'Enter') handleAddTask(undefined); }}
            />
            <button onClick={() => handleAddTask(undefined)} className="p-1 text-accent"><Check className="w-4 h-4" /></button>
            <button onClick={() => { setAddingTaskSectionId(null); setAddingTaskTitle(''); setAddingTaskUrl(''); }} className="p-1 text-muted-foreground"><X className="w-4 h-4" /></button>
          </div>
        ) : (
          <button
            onClick={() => setAddingTaskSectionId('__unsectioned__')}
            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground py-1 px-2 mt-1 transition-colors"
          >
            <Plus className="w-3 h-3" /> Add task
          </button>
        )}
      </div>
    </div>
  );
}
