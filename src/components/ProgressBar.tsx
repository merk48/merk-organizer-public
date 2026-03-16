import { useApp } from '@/context/AppContext';
import { Category } from '@/types';

interface ProgressBarProps {
  itemId: string;
  size?: 'sm' | 'md';
  showLabel?: boolean;
}

export function ProgressBar({ itemId, size = 'sm', showLabel = false }: ProgressBarProps) {
  const { getProgress } = useApp();
  const { done, total, percent } = getProgress(itemId);

  if (total === 0) return null;

  return (
    <div className="flex items-center gap-2">
      <div className={`flex-1 progress-bar ${size === 'md' ? 'h-2' : ''}`}>
        <div className="progress-bar-fill" style={{ width: `${percent}%` }} />
      </div>
      {showLabel && (
        <span className="text-xs text-muted-foreground font-mono whitespace-nowrap">
          {done}/{total}
        </span>
      )}
    </div>
  );
}

export function CategoryBadge({ category }: { category: Category }) {
  return (
    <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium category-badge-${category}`}>
      {category}
    </span>
  );
}
