import type { ReactNode } from 'react';

/**
 * Surface card. Design MD: depth via hairline borders, not shadows.
 * `accent` adds the 4px primary keyline used by AI/action cards.
 */
interface CardProps {
  children: ReactNode;
  accent?: boolean;
  as?: 'div' | 'section';
  className?: string;
}

export function Card({ children, accent = false, as: Tag = 'div', className = '' }: CardProps) {
  return (
    <Tag className={`relative bg-surface-pure border border-border-hairline rounded-xl shadow-card overflow-hidden ${className}`}>
      {accent && <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary-container" />}
      {children}
    </Tag>
  );
}
