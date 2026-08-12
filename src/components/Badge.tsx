import type { ReactNode } from 'react';
import { Icon } from './Icon';

/**
 * Status pill. Tones are FULL static class strings so Tailwind's JIT keeps them
 * (never interpolate `bg-status-${tone}` — it gets purged and renders unstyled).
 */
export type BadgeTone = 'neutral' | 'success' | 'warning' | 'error' | 'info';

const TONES: Record<BadgeTone, string> = {
  neutral: 'bg-surface-variant text-on-surface-variant',
  success: 'bg-status-green/10 text-status-green',
  warning: 'bg-status-amber/10 text-status-amber',
  error: 'bg-error-container text-status-red',
  info: 'bg-secondary-container text-primary',
};

interface BadgeProps {
  tone?: BadgeTone;
  icon?: string;
  children: ReactNode;
  className?: string;
}

export function Badge({ tone = 'neutral', icon, children, className = '' }: BadgeProps) {
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-status-label ${TONES[tone]} ${className}`}>
      {icon && <Icon name={icon} fill className="text-[14px]" />}
      {children}
    </span>
  );
}
