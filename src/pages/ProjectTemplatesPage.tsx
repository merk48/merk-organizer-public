import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUser } from '@clerk/clerk-react';
import { Plus, Trash2, FileText, Loader2, BookOpen, FolderKanban, MoreHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import * as templatesApi from '@/lib/apis/projectTemplatesApi';
import type { TemplateDTO } from '@/lib/apis/projectTemplatesApi';

const tabs = [
  { key: 'project', label: 'Projects', icon: FolderKanban },
  { key: 'course', label: 'Courses', icon: BookOpen },
  { key: 'other', label: 'Other', icon: MoreHorizontal },
] as const;

type TabKey = typeof tabs[number]['key'];

export default function ProjectTemplatesPage() {
  const { user } = useUser();
  const userId = user?.id ?? '';
  const navigate = useNavigate();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<TabKey>('project');
  const [templates, setTemplates] = useState<TemplateDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');

  useEffect(() => {
    if (!userId) return;
    setLoading(true);
    templatesApi.fetchTemplates(userId, activeTab).then(res => {
      setTemplates(res.data ?? []);
      setLoading(false);
    });
  }, [userId, activeTab]);

  const handleCreate = async () => {
    if (!newName.trim()) return;
    setCreating(true);
    const res = await templatesApi.createTemplate(userId, newName.trim(), activeTab);
    if (res.data) {
      setTemplates(prev => [res.data!, ...prev]);
      setNewName('');
      navigate(`/templates/${res.data.id}`);
    }
    setCreating(false);
  };

  const handleDelete = async (id: string) => {
    await templatesApi.deleteTemplate(id);
    setTemplates(prev => prev.filter(t => t.id !== id));
    toast({ title: 'Template deleted' });
  };

  const activeTabInfo = tabs.find(t => t.key === activeTab)!;

  return (
    <div className="animate-fade-in">
      <h1 className="text-2xl font-bold mb-2">Templates</h1>
      <p className="text-sm text-muted-foreground mb-6">Create reusable templates with sections and tasks. Apply them when creating new items or import into existing ones.</p>

      {/* Category tabs */}
      <div className="flex gap-1 mb-6 border-b border-border">
        {tabs.map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium border-b-2 transition-colors -mb-px ${
              activeTab === tab.key
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground hover:border-muted-foreground/30'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Create new */}
      <div className="flex gap-2 mb-6">
        <Input
          value={newName}
          onChange={e => setNewName(e.target.value)}
          placeholder={`New ${activeTabInfo.label.toLowerCase().slice(0, -1)} template name...`}
          onKeyDown={e => e.key === 'Enter' && handleCreate()}
          className="max-w-sm"
        />
        <Button onClick={handleCreate} disabled={creating || !newName.trim()}>
          {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
          <span className="ml-1">Create</span>
        </Button>
      </div>

      {/* List */}
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-16 w-full rounded-lg" />)}
        </div>
      ) : templates.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <FileText className="w-10 h-10 mx-auto mb-3 opacity-40" />
          <p>No {activeTabInfo.label.toLowerCase()} templates yet. Create one to get started.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {templates.map(t => (
            <div
              key={t.id}
              className="flex items-center gap-3 p-4 border border-border rounded-lg hover:bg-muted/30 cursor-pointer transition-colors group"
              onClick={() => navigate(`/templates/${t.id}`)}
            >
              <FileText className="w-5 h-5 text-muted-foreground shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="font-medium truncate">{t.name}</p>
                {t.description && <p className="text-xs text-muted-foreground truncate">{t.description}</p>}
              </div>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <button
                    onClick={e => e.stopPropagation()}
                    className="p-2 text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-all"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete "{t.name}"?</AlertDialogTitle>
                    <AlertDialogDescription>This will permanently delete this template.</AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={() => handleDelete(t.id)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
