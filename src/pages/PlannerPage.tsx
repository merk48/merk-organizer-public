import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUser } from '@clerk/clerk-react';
import { Plus, Map, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import * as plansApi from '@/lib/apis/plansApi';
import type { PlanDTO } from '@/lib/apis/plansApi';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger
} from '@/components/ui/alert-dialog';

export default function PlannerPage() {
  const { user } = useUser();
  const userId = user?.id ?? null;
  const navigate = useNavigate();
  const [plans, setPlans] = useState<PlanDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');

  useEffect(() => {
    if (!userId) return;
    plansApi.fetchPlans(userId).then(res => {
      setPlans(res.data ?? []);
      setLoading(false);
    });
  }, [userId]);

  const handleCreate = async () => {
    if (!newTitle.trim() || !userId) return;
    const res = await plansApi.createPlan(newTitle.trim(), newDesc.trim(), userId);
    if (res.data) {
      setPlans(prev => [res.data!, ...prev]);
      setNewTitle('');
      setNewDesc('');
      setShowCreate(false);
    }
  };

  const handleDelete = async (id: string) => {
    await plansApi.deletePlan(id);
    setPlans(prev => prev.filter(p => p.id !== id));
  };

  if (loading) {
    return (
      <div className="animate-fade-in space-y-4">
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-9 w-28 rounded-md" />
        </div>
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-24 w-full rounded-lg" />
        ))}
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Roadmaps</h1>
        <Button onClick={() => setShowCreate(true)} size="sm">
          <Plus className="w-4 h-4 mr-1" /> New Roadmap
        </Button>
      </div>

      {plans.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <Map className="w-12 h-12 mx-auto mb-3 opacity-40" />
          <p>No roadmaps yet. Create one to plan your learning journey!</p>
        </div>
      ) : (
        <div className="grid gap-3">
          {plans.map(plan => (
            <div
              key={plan.id}
              className="group bg-card border border-border rounded-lg p-4 hover:border-primary/30 transition-colors cursor-pointer flex items-center gap-4"
              onClick={() => navigate(`/planner/${plan.id}`)}
            >
              <div className="p-2.5 rounded-lg bg-primary/10">
                <Map className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold truncate">{plan.title}</h3>
                {plan.description && <p className="text-sm text-muted-foreground truncate mt-0.5">{plan.description}</p>}
                <p className="text-xs text-muted-foreground mt-1">
                  Created {new Date(plan.createdAt).toLocaleDateString()}
                </p>
              </div>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <button
                    onClick={e => e.stopPropagation()}
                    className="p-2 text-muted-foreground hover:text-destructive rounded-md hover:bg-muted opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </AlertDialogTrigger>
                <AlertDialogContent onClick={e => e.stopPropagation()}>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete "{plan.title}"?</AlertDialogTitle>
                    <AlertDialogDescription>This will permanently delete this roadmap and all its milestones.</AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={() => handleDelete(plan.id)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          ))}
        </div>
      )}

      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Roadmap</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <Input placeholder="Roadmap title" value={newTitle} onChange={e => setNewTitle(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleCreate()} autoFocus />
            <Input placeholder="Description (optional)" value={newDesc} onChange={e => setNewDesc(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleCreate()} />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={!newTitle.trim()}>Create</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
