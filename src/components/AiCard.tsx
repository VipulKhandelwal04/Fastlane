import type { ReactNode } from 'react';
import { Icon } from './Icon';

/**
 * The AI "sparkle" card — CHROME ONLY. Provides the shared 4px primary keyline,
 * sparkle icon, title slot, and "AI" tag. Each usage passes its own body as
 * children (search input, summary, helper list, facts table — all different).
 */
interface AiCardProps {
  title: ReactNode;
  icon?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function AiCard({ title, icon = 'auto_awesome', actions, children, className = '' }: AiCardProps) {
  return (
    <div className={`relative bg-surface-pure border border-border-hairline rounded-lg shadow-card overflow-hidden ${className}`}>
      <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary-container" />
      <div className="p-5 pl-6">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-headline-md text-text-near-black flex items-center gap-2">
            <Icon name={icon} fill className="text-primary-container text-[20px]" />
            {title}
          </h3>
          <div className="flex items-center gap-2">
            <span className="px-1.5 py-0.5 border border-border-hairline rounded text-mono-eyebrow text-text-faint">
              AI
            </span>
            {actions}
          </div>
        </div>
        {children}
      </div>
    </div>
  );
}
