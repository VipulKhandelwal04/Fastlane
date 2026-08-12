import { Icon } from './Icon';

/**
 * "Powered by Fastlane" brand mark. Shown once at the bottom of every page (wired
 * into each layout shell + the launcher) so the product name travels with the
 * portal wherever it's embedded. Deliberately quiet — a footer credit, not a banner.
 */
export function PoweredBy({ className = '' }: { className?: string }) {
  return (
    <div
      className={`flex items-center justify-center gap-1.5 py-4 text-metadata text-text-faint ${className}`}
    >
      <Icon name="bolt" fill className="text-[16px] text-primary" />
      <span>
        Powered by <span className="font-semibold text-on-surface-variant">Fastlane</span>
      </span>
    </div>
  );
}
