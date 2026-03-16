import { useApp } from '@/context/AppContext';
import { Category, Item } from '@/types';
import { Link } from 'react-router-dom';
import { ProgressBar, CategoryBadge } from '@/components/ProgressBar';
import { Plus, Search } from 'lucide-react';
import { useState } from 'react';
import { CreateItemDialog } from '@/components/CreateItemDialog';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Skeleton } from '@/components/ui/skeleton';

interface ItemListPageProps {
  category: Category;
  title: string;
}

export default function ItemListPage({ category, title }: ItemListPageProps) {
  const { data, loading } = useApp();
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all');
  const navigate = useNavigate();

  const items = data.items
    .filter(i => i.category === category)
    .filter(i => !search || i.title.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());

  const basePath = category === 'course' ? '/courses' : category === 'project' ? '/projects' : '/other';

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">{title}</h1>
        <button
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity"
        >
          <Plus className="w-4 h-4" />
          New
        </button>
      </div>

      <div className="flex items-center gap-3 mb-4">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search..."
            className="w-full pl-8 pr-3 py-1.5 bg-muted/50 border border-border rounded-md text-sm outline-none focus:ring-1 focus:ring-ring"
          />
        </div>
        <div className="flex gap-1 text-xs">
          {(['all', 'active', 'completed'] as const).map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-2.5 py-1 rounded-md transition-colors ${
                filter === f ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'
              }`}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="p-4 rounded-lg border border-border space-y-3">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-3 w-1/2" />
              <Skeleton className="h-2 w-full rounded-full" />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <p className="text-sm">No {category}s yet</p>
          <button onClick={() => setCreateOpen(true)} className="text-sm text-primary hover:underline mt-1">
            Create your first {category}
          </button>
        </div>
      ) : (
        <div className="grid gap-3">
          {items.map((item, i) => (
            <ItemCard key={item.id} item={item} basePath={basePath} index={i} />
          ))}
        </div>
      )}

      <CreateItemDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        category={category}
        onCreated={(id) => navigate(`${basePath}/${id}`)}
      />
    </div>
  );
}

function ItemCard({ item, basePath, index }: { item: Item; basePath: string; index: number }) {
  const { getProgress } = useApp();
  const progress = getProgress(item.id);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04 }}
    >
      <Link
        to={`${basePath}/${item.id}`}
        className="block p-4 bg-card rounded-lg border border-border hover:border-primary/30 transition-all hover:shadow-sm"
      >
        <div className="flex items-start justify-between gap-3 mb-2">
          <div className="min-w-0">
            <h3 className="font-medium text-sm truncate">{item.title}</h3>
            {item.description && (
              <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{item.description}</p>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {item.tags.slice(0, 2).map(tag => (
              <span key={tag} className="text-xs px-1.5 py-0.5 rounded bg-muted text-muted-foreground">{tag}</span>
            ))}
          </div>
        </div>
        {progress.total > 0 && (
          <div className="flex items-center gap-2 mt-3">
            <div className="flex-1 progress-bar">
              <div className="progress-bar-fill" style={{ width: `${progress.percent}%` }} />
            </div>
            <span className="text-xs text-muted-foreground font-mono">{progress.percent}%</span>
          </div>
        )}
      </Link>
    </motion.div>
  );
}
