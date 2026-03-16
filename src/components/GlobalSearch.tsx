import { useState, useMemo, useRef, useEffect } from 'react';
import { useApp } from '@/context/AppContext';
import { useNavigate } from 'react-router-dom';
import { Search, X, BookOpen, FolderKanban, MoreHorizontal, StickyNote } from 'lucide-react';
import { Category } from '@/types';

const categoryIcons: Record<string, typeof BookOpen> = {
  course: BookOpen,
  project: FolderKanban,
  other: MoreHorizontal,
  note: StickyNote,
};

const categoryPaths: Record<Category, string> = {
  course: '/courses',
  project: '/projects',
  other: '/other',
};

interface SearchResult {
  id: string;
  title: string;
  subtitle?: string;
  type: 'item' | 'note';
  category?: Category;
  path: string;
}

export function GlobalSearch({ onNavigate }: { onNavigate?: () => void }) {
  const { data } = useApp();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const results = useMemo<SearchResult[]>(() => {
    if (!query.trim()) return [];
    const q = query.toLowerCase();
    const items: SearchResult[] = data.items
      .filter(i => i.title.toLowerCase().includes(q) || i.description?.toLowerCase().includes(q) || i.tags.some(t => t.toLowerCase().includes(q)))
      .slice(0, 8)
      .map(i => ({
        id: i.id,
        title: i.title,
        subtitle: i.category.charAt(0).toUpperCase() + i.category.slice(1),
        type: 'item',
        category: i.category,
        path: `${categoryPaths[i.category]}/${i.id}`,
      }));
    const notes: SearchResult[] = data.notes
      .filter(n => n.title.toLowerCase().includes(q) || n.content?.toLowerCase().includes(q))
      .slice(0, 4)
      .map(n => ({
        id: n.id,
        title: n.title,
        subtitle: 'Note',
        type: 'note',
        path: '/notes',
      }));
    return [...items, ...notes];
  }, [query, data.items, data.notes]);

  const handleSelect = (result: SearchResult) => {
    navigate(result.path);
    setQuery('');
    setOpen(false);
    onNavigate?.();
  };

  // Close on escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setOpen(false); setQuery(''); }
      // Ctrl+K to focus
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  return (
    <div className="relative">
      <div className="relative">
        <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
        <input
          ref={inputRef}
          value={query}
          onChange={e => { setQuery(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          placeholder="Search… ⌘K"
          className="w-full pl-7 pr-7 py-1.5 bg-sidebar-accent/50 border border-sidebar-border rounded-md text-xs text-sidebar-foreground placeholder:text-sidebar-foreground/40 outline-none focus:ring-1 focus:ring-primary/50"
        />
        {query && (
          <button onClick={() => { setQuery(''); setOpen(false); }} className="absolute right-1.5 top-1/2 -translate-y-1/2 p-0.5 text-muted-foreground hover:text-foreground">
            <X className="w-3 h-3" />
          </button>
        )}
      </div>

      {open && query.trim() && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-popover border border-border rounded-lg shadow-lg z-50 max-h-[300px] overflow-y-auto">
          {results.length === 0 ? (
            <p className="text-xs text-muted-foreground text-center py-4">No results</p>
          ) : (
            results.map(r => {
              const Icon = categoryIcons[r.category || 'note'] || StickyNote;
              return (
                <button
                  key={r.id}
                  onClick={() => handleSelect(r)}
                  className="w-full flex items-center gap-2 px-3 py-2 text-left text-sm hover:bg-muted/50 transition-colors"
                >
                  <Icon className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                  <span className="flex-1 truncate">{r.title}</span>
                  <span className="text-xs text-muted-foreground shrink-0">{r.subtitle}</span>
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
