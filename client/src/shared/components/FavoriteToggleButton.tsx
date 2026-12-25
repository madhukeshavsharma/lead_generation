import { Heart } from 'lucide-react';
import { GlassButton } from '@/design-system/primitives/GlassButton';
import { cn } from '@/shared/utils/cn';

interface FavoriteToggleButtonProps {
  isFavorite: boolean;
  busy?: boolean;
  size?: 'sm' | 'md';
  showLabel?: boolean;
  onToggle: () => void;
}

export function FavoriteToggleButton({
  isFavorite,
  busy = false,
  size = 'sm',
  showLabel = false,
  onToggle,
}: FavoriteToggleButtonProps) {
  return (
    <GlassButton
      size={size}
      variant="ghost"
      disabled={busy}
      aria-pressed={isFavorite}
      aria-label={isFavorite ? 'Remove from favorites' : 'Save to favorites'}
      title={isFavorite ? 'Saved in Favorites' : 'Mark as Favorite'}
      onClick={(event) => {
        event.stopPropagation();
        onToggle();
      }}
      className={cn(
        !showLabel && (size === 'sm' ? '!h-8 !w-8 !px-0' : '!h-9 !w-9 !px-0'),
        isFavorite
          ? 'border border-rose-500/35 bg-rose-500/12 text-rose-500 hover:bg-rose-500/20 hover:text-rose-500'
          : 'text-[var(--lg-text-muted)] hover:text-rose-500',
      )}
    >
      <Heart
        className={cn('h-3.5 w-3.5 transition-transform', isFavorite && 'fill-rose-500 scale-110')}
        aria-hidden="true"
      />
      {showLabel && <span>{isFavorite ? 'Favorited' : 'Favorite'}</span>}
    </GlassButton>
  );
}
