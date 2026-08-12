// FastlaneHome — marketing/landing home for the Fastlane procurement platform.
// Full-bleed immersive landing: overlaid nav + gradient hero, a value-prop row, the
// single Northwind Traders portal (→ portal-chooser, preserving the sign-in spine),
// a trust band, and a multi-column footer. Bespoke full-width layout (not the shared shells)
// so the hero can bleed edge-to-edge; PoweredBy is kept at the very bottom.

import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { Button } from '../components/Button';
import { PoweredBy } from '../components/PoweredBy';
import { ThemeToggle } from '../components/ThemeToggle';

// --- Types & data (would come from your API layer) ------------------------

interface Feature {
  icon: string;
  title: string;
  description: string;
}

interface Stat {
  icon: string;
  value: string;
  label: string;
}

interface FooterColumn {
  heading: string;
  links: string[];
}

const HERO = {
  eyebrow: 'Procurement platform',
  title: 'Vendor onboarding, verified at the speed of trust.',
  subtitle:
    'From invite to a ready-to-transact supplier — fast onboarding with full visibility at every step. GST and bank details are confirmed at source, one record per supplier.',
};

const FEATURES: Feature[] = [
  {
    icon: 'badge',
    title: 'GSTIN-verified identity',
    description: 'Enter just your GSTIN — your registered company details come straight from the GST Network.',
  },
  {
    icon: 'account_balance',
    title: 'Bank confirmed at source',
    description: 'Account holder and IFSC are checked with the bank before the first payment.',
  },
  {
    icon: 'fact_check',
    title: 'Documents in one flow',
    description: 'GST, incorporation and Udyam/MSME documents — collected and reviewed in one guided step.',
  },
  {
    icon: 'timeline',
    title: 'Visible end to end',
    description: 'Track every application from invite to approved — no email ping-pong.',
  },
];

/** What sits behind the portal — informational, not a second link to the same place. */
const PORTAL_INSIDE = [
  { icon: 'assignment', text: 'Guided vendor onboarding' },
  { icon: 'timeline', text: 'Live application tracking' },
  { icon: 'folder', text: 'Compliance document exchange' },
  { icon: 'support_agent', text: 'Dedicated vendor support' },
];

// Capability-based confidence signals — no usage metrics we can't stand behind.
const STATS: Stat[] = [
  { icon: 'verified', value: 'GSTIN', label: 'Company identity read straight from the GST Network' },
  { icon: 'account_balance', value: 'At source', label: 'Bank details confirmed with the bank, not self-declared' },
  { icon: 'timeline', value: 'Real time', label: 'Full visibility on every application, invite to approved' },
  { icon: 'history_edu', value: 'Audit-ready', label: 'Every action captured on an immutable trail' },
];

const FOOTER_COLUMNS: FooterColumn[] = [
  { heading: 'Platform', links: ['Identity Verification', 'Bank Confirmation', 'Compliance Automation', 'Integrations'] },
  { heading: 'Company', links: ['About Fastlane', 'Security', 'Careers', 'Contact'] },
  { heading: 'Resources', links: ['Documentation', 'API Reference', 'System Status', 'Changelog'] },
  { heading: 'Legal', links: ['Privacy Policy', 'Terms of Service', 'Vendor Code of Conduct', 'Cookies'] },
];

// --- Regions --------------------------------------------------------------

/** Fastlane wordmark — bolt glyph + name. `onDark` flips it to the light hero treatment. */
function Wordmark({ onDark = false }: { onDark?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <span
        className={`flex h-7 w-7 items-center justify-center rounded-lg ${
          onDark ? 'bg-surface-pure text-primary' : 'bg-primary-container text-on-primary'
        }`}
      >
        <Icon name="bolt" fill className="text-[18px]" />
      </span>
      <span className={`text-headline-md ${onDark ? 'text-on-primary' : 'text-text-near-black'}`}>Fastlane</span>
    </div>
  );
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  useEffect(() => {
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);
  return reduced;
}

/**
 * A soft indigo glow that follows the cursor across the hero — replaces the old
 * fixed bottom-right blob with something that responds to the visitor instead of
 * just sitting there. Position is set as `left`/`top` percentages of the hero
 * (computed from the pointer's position within its bounding rect) with a 700ms
 * CSS transition, so it eases toward the cursor rather than snapping to it; a
 * `prefers-reduced-motion` visitor gets the same corner placement the old static
 * blob had, with the mousemove listener never attached at all.
 */
// Fractional position within the hero the glow rests at before the first
// mousemove and eases back to on mouseleave — matches the old static blob's
// bottom-right corner. Module-level: a true constant, not per-render state.
const GLOW_REST = { x: 0.82, y: 0.78 };

function InteractiveGlow({ containerRef }: { containerRef: React.RefObject<HTMLElement | null> }) {
  const reducedMotion = usePrefersReducedMotion();
  const [pos, setPos] = useState(GLOW_REST);
  const [active, setActive] = useState(false);

  useEffect(() => {
    if (reducedMotion) return;
    const el = containerRef.current;
    if (!el) return;

    const onMove = (e: globalThis.MouseEvent) => {
      const rect = el.getBoundingClientRect();
      setPos({ x: (e.clientX - rect.left) / rect.width, y: (e.clientY - rect.top) / rect.height });
      setActive(true);
    };
    const onLeave = () => {
      setActive(false);
      setPos(GLOW_REST);
    };

    el.addEventListener('mousemove', onMove);
    el.addEventListener('mouseleave', onLeave);
    return () => {
      el.removeEventListener('mousemove', onMove);
      el.removeEventListener('mouseleave', onLeave);
    };
  }, [containerRef, reducedMotion]);

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary-fixed/25 blur-3xl transition-[left,top,opacity] duration-700 ease-out ${
        reducedMotion ? '' : active ? 'opacity-100' : 'opacity-50'
      }`}
      style={{ left: `${pos.x * 100}%`, top: `${pos.y * 100}%` }}
    />
  );
}

/** Faint grid texture that gives the flat gradient hero some depth. Self-contained SVG. */
function HeroTexture() {
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.12]"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <pattern id="fastlane-grid" width="44" height="44" patternUnits="userSpaceOnUse">
          <path d="M44 0H0V44" fill="none" stroke="#ffffff" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#fastlane-grid)" />
    </svg>
  );
}

// --- Screen ---------------------------------------------------------------

export default function FastlaneHome() {
  const navigate = useNavigate();
  const heroRef = useRef<HTMLElement>(null);

  return (
    <div className="flex min-h-screen flex-col bg-background font-sans">
      {/* ============ HERO (full-bleed) ============ */}
      <section
        ref={heroRef}
        className="relative w-full overflow-hidden bg-gradient-to-br from-on-primary-fixed via-brand to-primary-container text-on-primary"
      >
        <HeroTexture />
        <InteractiveGlow containerRef={heroRef} />

        <div className="relative mx-auto w-full max-w-6xl px-margin-mobile md:px-margin-desktop">
          {/* Nav */}
          <nav className="flex items-center justify-between py-6">
            <Wordmark onDark />
            <div className="flex items-center gap-6">
              <a href="#platform" className="hidden text-body-base text-primary-fixed transition-colors hover:text-on-primary sm:inline">
                Platform
              </a>
              <a href="#trust" className="hidden text-body-base text-primary-fixed transition-colors hover:text-on-primary sm:inline">
                Security
              </a>
              <a href="#" className="hidden text-body-base text-primary-fixed transition-colors hover:text-on-primary sm:inline">
                Documentation
              </a>
              <ThemeToggle onDark />
              <button
                type="button"
                onClick={() => navigate('/portal-chooser')}
                className="rounded-lg bg-surface-pure px-4 py-2 text-body-base font-semibold text-primary transition-colors hover:bg-primary-fixed"
              >
                Sign in
              </button>
            </div>
          </nav>

          {/* Hero content */}
          <div className="flex flex-col items-start gap-6 pb-24 pt-16 md:pb-32 md:pt-24">
            <span className="text-mono-eyebrow uppercase text-primary-fixed-dim">{HERO.eyebrow}</span>
            <h1 className="max-w-3xl text-display-hero-mobile md:text-display-hero text-on-primary [text-wrap:balance]">
              {HERO.title}
            </h1>
            <p className="max-w-2xl text-lg leading-relaxed text-primary-fixed">{HERO.subtitle}</p>
            <div className="flex flex-col items-stretch gap-3 pt-4 sm:flex-row sm:items-center">
              <Button
                variant="secondary"
                icon="arrow_forward"
                iconPosition="right"
                className="px-7 py-3.5 text-base shadow-card"
                onClick={() => navigate('/portal-chooser')}
              >
                Enter the Northwind Traders portal
              </Button>
              <a
                href="#"
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-on-primary/25 px-6 py-3.5 text-base font-semibold text-on-primary transition-colors hover:bg-on-primary/10"
              >
                <Icon name="description" className="text-[18px]" />
                View documentation
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ============ VALUE PROPS ============ */}
      <section id="platform" className="w-full border-b border-border-hairline bg-surface-pure">
        <div className="mx-auto w-full max-w-6xl px-margin-mobile md:px-margin-desktop py-16 md:py-20">
          <div className="grid grid-cols-1 gap-x-gutter gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((f) => (
              <div key={f.title} className="flex flex-col gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-secondary-container text-primary">
                  <Icon name={f.icon} fill className="text-[22px]" />
                </div>
                <h3 className="text-headline-md text-text-near-black">{f.title}</h3>
                <p className="text-body-base text-on-surface-variant">{f.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ============ PORTAL ============ */}
      <section className="w-full bg-background">
        <div className="mx-auto w-full max-w-6xl px-margin-mobile md:px-margin-desktop py-16 md:py-24">
          <div className="mb-10 flex flex-col gap-2">
            <span className="text-mono-eyebrow uppercase text-text-faint">Your portal</span>
            <h2 className="text-display-h1-mobile md:text-display-h1 text-text-near-black [text-wrap:balance]">
              One secure door for every Northwind supplier.
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-gutter lg:grid-cols-5">
            {/* Portal card — the single entry, routing through the chooser */}
            <button
              type="button"
              onClick={() => navigate('/portal-chooser')}
              className="group rounded-xl text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-container lg:col-span-3"
            >
              <div className="flex h-full flex-col justify-between overflow-hidden rounded-xl border border-border-hairline bg-surface-pure p-8 shadow-card transition-colors hover:border-primary-container">
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-primary-container text-on-primary transition-transform duration-200 group-hover:scale-105">
                    <Icon name="storefront" fill className="text-2xl" />
                  </div>
                  <div>
                    <h3 className="text-headline-md text-text-near-black">Northwind Traders</h3>
                    <p className="text-metadata text-text-faint">Official vendor onboarding &amp; compliance portal</p>
                  </div>
                </div>
                <p className="mt-6 text-body-base text-on-surface-variant">
                  Staff and suppliers sign in through one entry point. We route you to the right environment and verify a
                  one-time code — no shared passwords.
                </p>
                <div className="mt-8 flex items-center font-semibold text-primary-container transition-transform duration-200 group-hover:translate-x-1">
                  <span className="mr-2 text-body-base">Enter portal</span>
                  <Icon name="arrow_forward" className="text-[18px]" />
                </div>
              </div>
            </button>

            {/* Inside the portal — informational, no duplicate link */}
            <div className="rounded-xl border border-border-hairline bg-surface-container-low p-8 lg:col-span-2">
              <h3 className="mb-5 text-mono-eyebrow uppercase tracking-wider text-secondary">Inside the portal</h3>
              <ul className="flex flex-col gap-4">
                {PORTAL_INSIDE.map((item) => (
                  <li key={item.text} className="flex items-center gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-pure text-primary-container">
                      <Icon name={item.icon} className="text-[18px]" />
                    </span>
                    <span className="text-body-base text-on-surface">{item.text}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ============ TRUST BAND ============ */}
      <section id="trust" className="w-full border-y border-border-hairline bg-surface-pure">
        <div className="mx-auto w-full max-w-6xl px-margin-mobile md:px-margin-desktop py-16 md:py-20">
          <h2 className="mb-10 text-display-h1-mobile md:text-display-h1 text-text-near-black [text-wrap:balance]">
            Confidence, built into every step.
          </h2>
          <div className="grid grid-cols-1 gap-x-gutter gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {STATS.map((s) => (
              <div key={s.label} className="flex flex-col gap-2">
                <Icon name={s.icon} fill className="text-[26px] text-primary-container" />
                <span className="text-display-h1-mobile md:text-display-h1 tabular-nums text-text-near-black">
                  {s.value}
                </span>
                <span className="text-body-base text-on-surface-variant">{s.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ============ FOOTER ============ */}
      <footer className="w-full bg-inverse-surface text-inverse-on-surface">
        <div className="mx-auto w-full max-w-6xl px-margin-mobile md:px-margin-desktop py-16">
          <div className="grid grid-cols-2 gap-x-gutter gap-y-10 md:grid-cols-6">
            {/* Brand block */}
            <div className="col-span-2 flex flex-col gap-4">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-surface-pure text-primary">
                  <Icon name="bolt" fill className="text-[18px]" />
                </span>
                <span className="text-headline-md text-inverse-on-surface">Fastlane</span>
              </div>
              <p className="max-w-xs text-body-base text-inverse-on-surface/70">
                The speed of trust in procurement. Verified vendor onboarding — from invite to a ready-to-transact
                record, with full visibility at every step.
              </p>
            </div>

            {FOOTER_COLUMNS.map((col) => (
              <div key={col.heading} className="flex flex-col gap-3">
                <h3 className="text-mono-eyebrow uppercase tracking-wider text-inverse-on-surface/50">{col.heading}</h3>
                {col.links.map((link) => (
                  <a
                    key={link}
                    href="#"
                    className="text-body-base text-inverse-on-surface/80 transition-colors hover:text-inverse-on-surface"
                  >
                    {link}
                  </a>
                ))}
              </div>
            ))}
          </div>

          {/* Bottom bar */}
          <div className="mt-14 flex flex-col items-center justify-between gap-4 border-t border-inverse-on-surface/15 pt-6 sm:flex-row">
            <p className="text-metadata text-inverse-on-surface/60">
              © 2026 Fastlane. All rights reserved.
            </p>
            <div className="flex items-center gap-2">
              {['GST-verified', 'Bank-confirmed', 'Audit trail'].map((badge) => (
                <span
                  key={badge}
                  className="rounded-full border border-inverse-on-surface/20 px-3 py-1 text-metadata text-inverse-on-surface/70"
                >
                  {badge}
                </span>
              ))}
            </div>
          </div>
        </div>
      </footer>

      <PoweredBy />
    </div>
  );
}
