import { ChevronDown, Monitor, Moon, Sun } from 'lucide-react';
import { useTheme } from '@/design-system/useTheme';
import type { ThemeMode } from '@/shared/contracts/common';
import { cn } from '@/shared/utils/cn';

const options: Array<{ value: ThemeMode; label: string; icon: typeof Sun }> = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'Auto', icon: Monitor },
];

interface ThemeToggleProps {
  size?: 'sm' | 'md';
  className?: string;
}

/** Liquid Glass dropdown selector for Light, Dark, or Auto system theme mode. */
export function ThemeToggle({ size = 'md', className }: ThemeToggleProps) {
  const { mode, setMode } = useTheme();
  const activeOption = options.find((opt) => opt.value === mode) ?? options[0]!;
  const ActiveIcon = activeOption.icon;

  return (
    <div className={cn('relative inline-flex items-center', className)}>
      <ActiveIcon
        className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[var(--lg-accent-primary)]"
        aria-hidden="true"
      />
      <select
        aria-label="Theme mode"
        value={mode}
        onChange={(e) => setMode(e.target.value as ThemeMode)}
        className={cn(
          'lg-glass-input w-full cursor-pointer appearance-none pr-7 pl-8 text-xs font-medium text-[var(--lg-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--lg-accent-primary)]/40',
          size === 'sm' ? 'h-8' : 'h-9',
        )}
      >
        {options.map((option) => (
          <option
            key={option.value}
            value={option.value}
            className="bg-[var(--lg-surface-elevated)] text-[var(--lg-text-primary)]"
          >
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-[var(--lg-text-muted)]"
        aria-hidden="true"
      />
    </div>
  );
}
