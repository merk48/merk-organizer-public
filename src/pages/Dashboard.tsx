import { useApp } from '@/context/AppContext';
import { BookOpen, FolderKanban, MoreHorizontal, CheckCircle2, Circle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Skeleton } from '@/components/ui/skeleton';

export default function Dashboard() {
  const { data, getProgress, loading } = useApp();

  const courses = data.items.filter(i => i.category === 'course');
  const projects = data.items.filter(i => i.category === 'project');
  const others = data.items.filter(i => i.category === 'other');

  const totalChecklist = data.checklistItems.length;
  const totalDone = data.checklistItems.filter(c => c.isDone).length;
  const overallPercent = totalChecklist === 0 ? 0 : Math.round((totalDone / totalChecklist) * 100);

  const recentItems = [...data.items]
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 5);

  const stats = [
    { label: 'Courses', count: courses.length, icon: BookOpen, color: 'text-course', to: '/courses' },
    { label: 'Projects', count: projects.length, icon: FolderKanban, color: 'text-project', to: '/projects' },
    { label: 'Other', count: others.length, icon: MoreHorizontal, color: 'text-other', to: '/other' },
  ];

  if (loading) {
    return (
      <div className="animate-fade-in">
        <Skeleton className="h-8 w-40 mb-6" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-8">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-lg" />)}
        </div>
        <Skeleton className="h-4 w-full rounded-full mb-8" />
        <Skeleton className="h-5 w-32 mb-3" />
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-14 rounded-lg" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <h1 className="text-2xl font-bold mb-6">Dashboard</h1>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-8">
        {stats.map((s, i) => (
          <motion.div
            key={s.label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08 }}
          >
            <Link to={s.to} className="block p-4 bg-card rounded-lg border border-border hover:border-primary/20 transition-all">
              <div className="flex items-center justify-between mb-2">
                <s.icon className={`w-5 h-5 ${s.color}`} />
                <span className="text-2xl font-bold">{s.count}</span>
              </div>
              <p className="text-xs text-muted-foreground">{s.label}</p>
            </Link>
          </motion.div>
        ))}
      </div>

      {/* Overall progress */}
      {totalChecklist > 0 && (
        <div className="mb-8 p-4 bg-card rounded-lg border border-border">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium">Overall Progress</span>
            <span className="text-sm text-muted-foreground font-mono">{totalDone}/{totalChecklist} tasks</span>
          </div>
          <div className="progress-bar h-2">
            <motion.div
              className="progress-bar-fill"
              initial={{ width: 0 }}
              animate={{ width: `${overallPercent}%` }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
            />
          </div>
        </div>
      )}

      {/* Recent items */}
      {recentItems.length > 0 && (
        <div>
          <h2 className="text-sm font-medium text-muted-foreground mb-3 uppercase tracking-wider">Recent</h2>
          <div className="space-y-1.5">
            {recentItems.map(item => {
              const progress = getProgress(item.id);
              const path = item.category === 'course' ? '/courses' : item.category === 'project' ? '/projects' : '/other';
              return (
                <Link
                  key={item.id}
                  to={`${path}/${item.id}`}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-md hover:bg-muted/50 transition-colors"
                >
                  {progress.total > 0 && progress.done === progress.total ? (
                    <CheckCircle2 className="w-4 h-4 text-accent shrink-0" />
                  ) : (
                    <Circle className="w-4 h-4 text-muted-foreground shrink-0" />
                  )}
                  <span className="text-sm flex-1 truncate">{item.title}</span>
                  <span className={`text-xs px-1.5 py-0.5 rounded category-badge-${item.category}`}>
                    {item.category}
                  </span>
                  {progress.total > 0 && (
                    <span className="text-xs text-muted-foreground font-mono">{progress.percent}%</span>
                  )}
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {data.items.length === 0 && (
        <div className="text-center py-16 text-muted-foreground">
          <p className="text-sm mb-2">Your organizer is empty</p>
          <div className="flex items-center justify-center gap-3">
            <Link to="/courses" className="text-sm text-primary hover:underline">Add a course</Link>
            <span className="text-border">·</span>
            <Link to="/projects" className="text-sm text-primary hover:underline">Add a project</Link>
            <span className="text-border">·</span>
            <Link to="/other" className="text-sm text-primary hover:underline">Add other</Link>
          </div>
        </div>
      )}
    </div>
  );
}
