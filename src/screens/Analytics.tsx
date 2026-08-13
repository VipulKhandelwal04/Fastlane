import { useState, type ReactNode } from 'react';
import { Icon } from '../components/Icon';
import { Card } from '../components/Card';
import { AiCard } from '../components/AiCard';
import { AppShell } from '../components/shells/AppShell';
import { useRole } from '../data/roles';
import { RECORDS } from '../data/records';

/**
 * Analytics — management information & operations dashboard.
 * (app-shell + AI insights + KPI stat tiles + invitation funnel + cycle-time table).
 * Uses the shared component library. Finance additionally gets a
 * bank-verification-scoped card below the shared content — the rest of this
 * screen stays the same one fixed, unscoped view for every role that reaches
 * it. That's a deliberate call, not an oversight: the invitation funnel and
 * cycle-time content is genuinely org-wide MI, appropriate for the
 * full-oversight roles (Director, Admin) still in its nav. Procurement Head
 * no longer has 'Analytics' in nav (src/data/roles.tsx) — she owns a handful
 * of suppliers she personally invited, not the org's funnel, and there's no
 * way to scope a 2,500-target-list funnel down to a 5-record dataset without
 * fabricating numbers that don't correspond to anything real.
 */

// --- Types & data (would come from your API layer) ------------------------

interface Insight {
  text: ReactNode;
  source: string;
}

type StatTone = 'green' | 'amber' | 'red' | 'neutral';

interface StatTile {
  label: string;
  value: string;
  caption: string;
  tone: StatTone;
}

interface FunnelStep {
  step: number;
  label: string;
  sub: string;
  value: string;
  delta: string;
}

interface CycleRow {
  stage: string;
  n: string;
  median: string;
  p90: string;
  bottleneck?: boolean;
}

const STAT_VALUE_TONE: Record<StatTone, string> = {
  green: 'text-status-green',
  amber: 'text-status-amber',
  red: 'text-status-red',
  neutral: 'text-on-surface-variant',
};

const INSIGHTS: Insight[] = [
  {
    text: (
      <>
        Cycle time is up <strong>18%</strong> this month. The primary bottleneck is Legal review.
      </>
    ),
    source: 'Stage Cycle Time',
  },
  {
    text: <>The 3 oldest pending records have been stuck in Legal review for over 45 days.</>,
    source: 'SLA Breach by Function',
  },
];

const PHASE_2_TILES: StatTile[] = [
  { label: 'Submitted', value: '1,204', caption: '68% of 1,770', tone: 'green' },
  { label: 'Never activated', value: '312', caption: '18% of 1,770', tone: 'amber' },
  { label: 'Abandoned', value: '154', caption: '9% of 1,770', tone: 'red' },
  { label: 'Opted out', value: '100', caption: '5% of 1,770', tone: 'neutral' },
];

const FUNNEL_STEPS: FunnelStep[] = [
  { step: 1, label: 'Target List', sub: 'Initial prospects', value: '2,500', delta: '—' },
  { step: 2, label: 'Valid Email', sub: 'Bounced/Invalid removed', value: '2,150', delta: '86% of previous' },
  { step: 3, label: 'Invited', sub: 'Campaign sent', value: '1,770', delta: '82% of previous' },
  { step: 4, label: 'Activated', sub: 'Logged in once', value: '1,458', delta: '82% of previous' },
];

const CYCLE_ROWS: CycleRow[] = [
  { stage: 'Initial Review', n: '1,102', median: '2 days', p90: '5 days' },
  { stage: 'Legal Review', n: '850', median: '14 days', p90: '32 days', bottleneck: true },
  { stage: 'IT/Security Check', n: '845', median: '4 days', p90: '9 days' },
  { stage: 'Final Approval', n: '790', median: '1 day', p90: '3 days' },
];

// Bank-specific analytics Finance never had — flagged in the audit as
// original work, not a VendorVault port, since VV's Insights screen is
// org-wide too. `identityMatch` is a percentage string ('98%') on records
// where Finance has actually run the NPCI check, and '—' where it hasn't
// (Meridian, still `pending`) — both excluded from the average explicitly,
// not coerced to 0, so a name-match of "97%" only ever means 97%, not
// "97% including some silent zeros."
const ALL_RECORDS = Object.values(RECORDS);
const BANK_VERIFIED = ALL_RECORDS.filter((r) => /^\d+%$/.test(r.identityMatch));
const AVG_IDENTITY_MATCH = BANK_VERIFIED.length
  ? Math.round(BANK_VERIFIED.reduce((sum, r) => sum + parseInt(r.identityMatch, 10), 0) / BANK_VERIFIED.length)
  : null;

function bankNameFor(r: (typeof ALL_RECORDS)[number]): string {
  return r.bankFields.find((f) => f.label === 'Bank Name')?.value ?? '—';
}

// --- Regions --------------------------------------------------------------

function BankVerificationAnalyticsCard() {
  return (
    <Card className="p-6 lg:col-span-2">
      <h2 className="text-headline-md text-on-surface mb-1">Bank verification analytics</h2>
      <p className="text-metadata text-text-faint mb-6">
        Finance-scoped — NPCI name-match outcomes, not the invitation-funnel view everyone else sees above.
      </p>
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="p-4 border border-border-hairline rounded-lg bg-surface flex flex-col items-center justify-center text-center">
          <span className="text-metadata text-text-faint uppercase font-semibold mb-1">Verified</span>
          <span className="text-2xl font-bold tabular-nums mb-1 text-status-green">
            {BANK_VERIFIED.length} of {ALL_RECORDS.length}
          </span>
          <span className="text-metadata text-on-surface-variant tabular-nums">
            {Math.round((BANK_VERIFIED.length / ALL_RECORDS.length) * 100)}% of onboarding records
          </span>
        </div>
        <div className="p-4 border border-border-hairline rounded-lg bg-surface flex flex-col items-center justify-center text-center">
          <span className="text-metadata text-text-faint uppercase font-semibold mb-1">Avg. name-match</span>
          <span className="text-2xl font-bold tabular-nums mb-1 text-status-green">
            {AVG_IDENTITY_MATCH === null ? '—' : `${AVG_IDENTITY_MATCH}%`}
          </span>
          <span className="text-metadata text-on-surface-variant tabular-nums">across {BANK_VERIFIED.length} verified accounts</span>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-surface border-b border-border-hairline">
              <th className="py-2 px-4 text-metadata font-semibold uppercase text-text-faint">Vendor</th>
              <th className="py-2 px-4 text-metadata font-semibold uppercase text-text-faint">Bank</th>
              <th className="py-2 px-4 text-metadata font-semibold uppercase text-text-faint text-right">Name-match</th>
            </tr>
          </thead>
          <tbody className="text-body-base">
            {BANK_VERIFIED.map((r) => (
              <tr key={r.ref} className="border-b border-border-hairline last:border-0">
                <td className="py-2 px-4 text-on-surface">{r.name}</td>
                <td className="py-2 px-4 text-on-surface-variant">{bankNameFor(r)}</td>
                <td className="py-2 px-4 text-right tabular-nums text-status-green font-medium">{r.identityMatch}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function AiInsightsCard() {
  const [query, setQuery] = useState('');
  return (
    <AiCard title="AI Insights">
      <div className="space-y-3">
        {INSIGHTS.map((insight, i) => (
          <div
            key={i}
            className="flex flex-col md:flex-row md:items-center justify-between py-2 border-b border-border-hairline last:border-0 gap-4"
          >
            <p className="text-body-base text-on-surface flex-1">{insight.text}</p>
            <div className="flex items-center gap-3 text-right">
              <span className="text-metadata text-text-faint">Source: {insight.source}</span>
              <a className="text-primary-container hover:underline text-body-base font-semibold whitespace-nowrap" href="#">
                View records
              </a>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 pt-4 border-t border-border-hairline">
        <div className="relative">
          <Icon
            name="search"
            className="absolute left-3 top-1/2 -translate-y-1/2 text-text-faint text-[18px]"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ask a question about this data..."
            className="w-full pl-9 pr-16 py-2 border border-border-hairline rounded-lg bg-background text-body-base focus:outline-none focus:border-primary-container focus:ring-1 focus:ring-primary-container transition-all"
          />
          <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1 opacity-50">
            <span className="text-mono-eyebrow border border-border-hairline rounded px-1">⌘</span>
            <span className="text-mono-eyebrow border border-border-hairline rounded px-1">K</span>
          </div>
        </div>
      </div>
    </AiCard>
  );
}

function Phase2StatsCard() {
  return (
    <Card className="p-6">
      <h2 className="text-headline-md text-on-surface mb-6">Phase 2 — what happened after the invitation</h2>
      <div className="grid grid-cols-2 gap-4">
        {PHASE_2_TILES.map((tile) => (
          <div
            key={tile.label}
            className="p-4 border border-border-hairline rounded-lg bg-surface flex flex-col items-center justify-center text-center"
          >
            <span className="text-metadata text-text-faint uppercase font-semibold mb-1">{tile.label}</span>
            <span className={`text-2xl font-bold tabular-nums mb-1 ${STAT_VALUE_TONE[tile.tone]}`}>{tile.value}</span>
            <span className="text-metadata text-on-surface-variant tabular-nums">{tile.caption}</span>
          </div>
        ))}
      </div>
    </Card>
  );
}

function InvitationFunnelCard() {
  return (
    <Card className="p-6">
      <h2 className="text-headline-md text-on-surface mb-6">Invitation funnel</h2>
      <div className="relative flex flex-col">
        {/* Connecting line threading the step markers */}
        <div className="absolute left-[11px] top-6 bottom-6 w-0.5 bg-border-hairline z-0" />
        {FUNNEL_STEPS.map((step, i) => (
          <div key={step.step} className="flex items-start gap-4 py-3 relative z-10">
            <div className="w-6 h-6 rounded-full bg-surface border border-border-hairline flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5 tabular-nums">
              {step.step}
            </div>
            <div
              className={`flex-1 flex justify-between items-center ${
                i < FUNNEL_STEPS.length - 1 ? 'border-b border-border-hairline pb-3' : ''
              }`}
            >
              <div>
                <div className="text-body-base font-semibold text-on-surface">{step.label}</div>
                <div className="text-metadata text-on-surface-variant">{step.sub}</div>
              </div>
              <div className="text-right">
                <div className="text-lg font-bold tabular-nums text-on-surface">{step.value}</div>
                <div className="text-metadata text-on-surface-variant tabular-nums">{step.delta}</div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

function CycleTimeCard() {
  return (
    <Card as="section" className="col-span-1 lg:col-span-2 flex flex-col">
      <div className="p-6 pb-4 border-b border-border-hairline">
        <h2 className="text-headline-md text-on-surface mb-1">Stage cycle time</h2>
        <p className="text-metadata text-text-faint">Median and p90, not mean — cycle time is long-tailed.</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-surface border-b border-border-hairline">
              <th className="py-3 px-6 text-metadata font-semibold uppercase text-text-faint">Stage</th>
              <th className="py-3 px-6 text-metadata font-semibold uppercase text-text-faint text-right">n</th>
              <th className="py-3 px-6 text-metadata font-semibold uppercase text-text-faint text-right">Median</th>
              <th className="py-3 px-6 text-metadata font-semibold uppercase text-text-faint text-right">p90</th>
            </tr>
          </thead>
          <tbody className="text-body-base">
            {CYCLE_ROWS.map((row) => (
              <tr
                key={row.stage}
                className="border-b border-border-hairline last:border-0 hover:bg-surface transition-colors"
              >
                <td className="py-3 px-6 font-medium text-on-surface">
                  <span className="flex items-center gap-2">
                    {row.stage}
                    {row.bottleneck && (
                      <span className="w-2 h-2 rounded-full bg-status-red inline-block" title="Bottleneck" />
                    )}
                  </span>
                </td>
                <td className="py-3 px-6 text-right tabular-nums text-on-surface">{row.n}</td>
                <td className={`py-3 px-6 text-right tabular-nums ${row.bottleneck ? 'font-bold text-status-red' : 'text-on-surface'}`}>
                  {row.median}
                </td>
                <td className={`py-3 px-6 text-right tabular-nums ${row.bottleneck ? 'font-bold text-status-red' : 'text-on-surface'}`}>
                  {row.p90}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

// --- Screen ---------------------------------------------------------------

export default function Analytics() {
  const { role } = useRole();
  return (
    <AppShell activeNav="Performance">
      <div className="flex-grow p-margin-mobile md:p-margin-desktop space-y-gutter max-w-7xl mx-auto w-full">
        <header>
          <h1 className="text-display-h1-mobile md:text-display-h1 text-on-surface mb-2">Analytics</h1>
          <p className="text-metadata text-on-surface-variant">Management Information &amp; Operations</p>
        </header>

        <AiInsightsCard />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter">
          <Phase2StatsCard />
          <InvitationFunnelCard />
          <CycleTimeCard />
          {role === 'finance' && <BankVerificationAnalyticsCard />}
        </div>
      </div>
    </AppShell>
  );
}
