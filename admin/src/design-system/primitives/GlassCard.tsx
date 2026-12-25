import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/shared/utils/cn';

interface GlassCardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  interactive?: boolean;
  variant?: 'card' | 'elevated';
}

export function GlassCard({
  children,
  className,
  interactive = false,
  variant = 'card',
  ...rest
}: GlassCardProps) {
  return (
    <div
      className={cn(
        variant === 'elevated' ? 'lg-glass-elevated' : 'lg-glass-card',
        interactive && 'lg-glass-card-interactive',
        'p-5',
        className,
      )}
      {...rest}
    >
      {children}
    </div>
  );
}
