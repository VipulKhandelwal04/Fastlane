import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../Icon';
import { PoweredBy } from '../PoweredBy';
import { ThemeToggle } from '../ThemeToggle';

/**
 * Split-panel layout for entry screens (sign-ins + portal chooser).
 * Left: a branded indigo panel — the Northwind Traders portal identity, a headline,
 * trust points, and "Powered by Fastlane" as the seam (client portal, powered by the
 * platform). Right: the form / chooser, vertically centered and scrollable. On mobile
 * the panel collapses to a slim indigo header. Consistent with the /fastlane hero.
 */

interface TrustPoint {
  icon: string;
  text: string;
}

interface AuthShellProps {
  children: ReactNode;
  /** Sub-label under the Northwind Traders wordmark, e.g. "Supplier portal". */
  portalLabel?: string;
  title?: string;
  subtitle?: string;
  /** Panel trust points; pass `[]` for a calm, point-less panel (terminal states). */
  points?: TrustPoint[];
  /** Optional small print rendered under the content column (e.g. a copyright line). */
  footer?: ReactNode;
}

const DEFAULT_POINTS: TrustPoint[] = [
  { icon: 'verified', text: 'GST-verified company details' },
  { icon: 'account_balance', text: 'Bank accounts confirmed with the bank' },
  { icon: 'timeline', text: 'Track your application in real time' },
];

/** Faint grid texture over the gradient — self-contained SVG, matches the hero. */
function PanelGrid() {
  return (
    <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.12]" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <pattern id="auth-grid" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M40 0H0V40" fill="none" stroke="#ffffff" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#auth-grid)" />
    </svg>
  );
}

/** Northwind Traders portal wordmark (the client brand this portal serves). */
function PortalWordmark({ label, onDark = false }: { label?: string; onDark?: boolean }) {
  return (
    <Link to="/" className="inline-flex items-center gap-2.5">
      <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${onDark ? 'bg-surface-pure text-primary' : 'bg-primary-container text-on-primary'}`}>
        <Icon name="storefront" fill className="text-[18px]" />
      </span>
      <span className="flex flex-col leading-tight">
        <span className={`text-headline-md ${onDark ? 'text-on-primary' : 'text-text-near-black'}`}>Northwind Traders</span>
        {label && <span className={`text-metadata ${onDark ? 'text-primary-fixed-dim' : 'text-text-faint'}`}>{label}</span>}
      </span>
    </Link>
  );
}

export function AuthShell({
  children,
  portalLabel,
  title = 'Onboarding, verified end to end.',
  subtitle,
  points = DEFAULT_POINTS,
  footer,
}: AuthShellProps) {
  return (
    <div className="flex min-h-screen flex-col bg-background font-sans lg:flex-row">
      {/* Brand panel — desktop only */}
      <aside className="relative hidden overflow-hidden bg-gradient-to-br from-on-primary-fixed via-brand to-primary-container p-12 text-on-primary lg:flex lg:w-[44%] lg:flex-col lg:justify-between xl:w-[40%]">
        <PanelGrid />
        <div className="pointer-events-none absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-primary-fixed/20 blur-3xl" />

        <div className="relative flex items-center justify-between">
          <PortalWordmark label={portalLabel} onDark />
          <ThemeToggle onDark />
        </div>

        <div className="relative flex flex-col gap-6">
          <h2 className="max-w-sm text-display-h1 text-on-primary [text-wrap:balance]">{title}</h2>
          {subtitle && <p className="max-w-sm text-body-base leading-relaxed text-primary-fixed">{subtitle}</p>}
          {points.length > 0 && (
            <ul className="mt-2 flex flex-col gap-3.5">
              {points.map((p) => (
                <li key={p.text} className="flex items-center gap-3 text-primary-fixed">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-on-primary/10 text-on-primary">
                    <Icon name={p.icon} className="text-[18px]" />
                  </span>
                  <span className="text-body-base">{p.text}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="relative flex items-center gap-1.5 text-metadata text-primary-fixed-dim">
          <Icon name="bolt" fill className="text-[16px] text-on-primary" />
          <span>Powered by <span className="font-semibold text-on-primary">Fastlane</span></span>
        </div>
      </aside>

      {/* Slim brand header — mobile only */}
      <div className="relative flex items-center justify-between overflow-hidden bg-gradient-to-r from-brand to-primary-container px-margin-mobile py-3.5 text-on-primary lg:hidden">
        <PortalWordmark label={portalLabel} onDark />
        <ThemeToggle onDark />
      </div>

      {/* Content column — form / chooser (min-h-full centers when short, scrolls when tall) */}
      <main className="flex flex-1 flex-col overflow-y-auto">
        <div className="flex min-h-full flex-col items-center justify-center p-margin-mobile md:p-margin-desktop">
          {children}
        </div>
        {footer && (
          <div className="mx-auto w-full max-w-2xl shrink-0 px-margin-mobile pb-8 text-center">{footer}</div>
        )}
        <PoweredBy className="shrink-0 lg:hidden" />
      </main>
    </div>
  );
}
