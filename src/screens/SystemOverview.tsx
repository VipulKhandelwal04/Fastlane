import { Icon } from '../components/Icon';
import { Card } from '../components/Card';
import { Badge, type BadgeTone } from '../components/Badge';
import { AiCard } from '../components/AiCard';
import { AppShell } from '../components/shells/AppShell';

/**
 * System Overview — whole-system health dashboard (super-admin diagnostic view).
 * (app-shell + AI summary + health/trend signals + stat tiles + department table).
 * Uses the shared component library.
 */

// --- Types & data (would come from your API layer) ------------------------

type Health = 'success' | 'warning' | 'error';

interface HealthSignal {
  system: string;
  metric: string;
  value: string;
  health: Health;
  emphasize?: boolean;
}

interface Trend {
  label: string;
  state: 'Healthy' | 'Watch';
  detail: string;
}

interface StatTile {
  label: string;
  value: string;
  note: string;
}

interface DeptRow {
  department: string;
  open: number;
  overdue: number;
  overdueTone: Health | 'neutral';
  decided: string;
  median: string;
}

const DOT_TONE: Record<Health, string> = {
  success: 'bg-status-green',
  warning: 'bg-status-amber',
  error: 'bg-status-red',
};

const VALUE_TONE: Record<Health, string> = {
  success: 'text-text-near-black',
  warning: 'text-status-amber font-semibold',
  error: 'text-status-red font-semibold',
};

const TREND_TONE: Record<Trend['state'], BadgeTone> = {
  Healthy: 'success',
  Watch: 'warning',
};

const OVERDUE_TONE: Record<Health | 'neutral', string> = {
  neutral: 'text-text-near-black',
  success: 'text-text-near-black',
  warning: 'text-status-amber font-semibold',
  error: 'text-status-red font-semibold',
};

const HEALTH_SIGNALS: HealthSignal[] = [
  { system: 'API Gateway', metric: 'Latency p95', value: '42ms', health: 'success' },
  { system: 'Database Cluster', metric: 'Read/Write Load', value: 'Healthy', health: 'success' },
  { system: 'Queue Workers', metric: 'Processing Lag', value: '12.5s', health: 'warning', emphasize: true },
];

const TRENDS: Trend[] = [
  {
    label: 'Time to first response',
    state: 'Healthy',
    detail: 'Maintaining 4h median across all active regions. Consistent with last week.',
  },
  {
    label: 'Document validation rate',
    state: 'Watch',
    detail: 'Slight dip in automated approvals requiring manual intervention.',
  },
];

const STAT_TILES: StatTile[] = [
  { label: 'Waiting on suppliers', value: '1,248', note: '"A pile-up here is a communication problem."' },
  { label: 'Waiting on us', value: '312', note: '"…a staffing problem. Different fix."' },
  { label: 'Settled', value: '45,982', note: '"Active, closed or offboarded."' },
];

const DEPARTMENTS: DeptRow[] = [
  { department: 'IT/Security', open: 145, overdue: 12, overdueTone: 'warning', decided: '892', median: '2.1d' },
  { department: 'Finance', open: 88, overdue: 34, overdueTone: 'error', decided: '1,204', median: '4.5d' },
  { department: 'Procurement', open: 56, overdue: 0, overdueTone: 'neutral', decided: '430', median: '1.2d' },
];

// --- Regions --------------------------------------------------------------

function SystemSummaryCard() {
  return (
    <AiCard
      title="System summary"
      actions={
        <button aria-label="Dismiss AI summary" className="text-secondary hover:text-text-near-black transition-colors">
          <Icon name="close" className="text-[18px]" />
        </button>
      }
    >
      <p className="text-body-base text-secondary mb-3 leading-relaxed">
        Overall system health is stable with no critical bottlenecks detected in the primary processing queues. Supplier
        onboarding is proceeding at a normal rate, though onboarding regions in western India show a slight elevation in
        median response times over the last 48 hours. No immediate action required.
      </p>
      <p className="text-metadata text-text-faint">
        Rationale: Aggregated across 12 sub-systems. Signal data analyzed 2 mins ago. Source: Operations Mesh.
      </p>
    </AiCard>
  );
}

function HealthSignalsCard() {
  return (
    <Card className="p-6">
      <h3 className="text-headline-md text-text-near-black mb-6">Health Signals</h3>
      <div className="flex flex-col">
        {HEALTH_SIGNALS.map((signal) => (
          <div
            key={signal.system}
            className="flex items-center justify-between py-3 border-b border-border-hairline last:border-0"
          >
            <div className="flex items-center gap-3">
              <span className={`w-2 h-2 rounded-full flex-shrink-0 ${DOT_TONE[signal.health]}`} />
              <div>
                <div className="text-body-base text-text-near-black font-semibold">{signal.system}</div>
                <div className="text-metadata text-secondary">{signal.metric}</div>
              </div>
            </div>
            <div className={`text-right tabular-nums text-tabular-mono ${VALUE_TONE[signal.health]}`}>
              {signal.value}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

function TrendsCard() {
  return (
    <Card className="p-6">
      <h3 className="text-headline-md text-text-near-black mb-6">Trends (Median-based)</h3>
      <div className="flex flex-col gap-4">
        {TRENDS.map((trend) => (
          <div key={trend.label} className="flex gap-4 items-start p-3 bg-surface-container-low rounded-lg">
            <Badge tone={TREND_TONE[trend.state]} className="mt-0.5 uppercase">
              {trend.state}
            </Badge>
            <div>
              <div className="text-body-base text-text-near-black font-semibold">{trend.label}</div>
              <div className="text-metadata text-secondary mt-1">{trend.detail}</div>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

function StatTiles() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {STAT_TILES.map((tile) => (
        <Card key={tile.label} className="p-5 flex flex-col justify-between hover:border-primary-fixed-dim transition-colors">
          <div>
            <h4 className="text-mono-eyebrow text-secondary uppercase mb-2">{tile.label}</h4>
            <div className="text-display-h1-mobile text-text-near-black tabular-nums">{tile.value}</div>
          </div>
          <div className="text-metadata text-text-faint mt-4 italic">{tile.note}</div>
        </Card>
      ))}
    </div>
  );
}

function DepartmentEfficiencyCard() {
  return (
    <Card as="section">
      <div className="px-6 py-4 border-b border-border-hairline bg-surface-container-low">
        <h3 className="text-headline-md text-text-near-black">Department efficiency</h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-border-hairline bg-surface-pure">
              <th className="px-6 py-3 text-mono-eyebrow text-text-faint uppercase font-semibold">Department</th>
              {['Open', 'Overdue', 'Decided', 'Median'].map((h) => (
                <th key={h} className="px-6 py-3 text-mono-eyebrow text-text-faint uppercase font-semibold text-right">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="text-body-base text-text-near-black">
            {DEPARTMENTS.map((row) => (
              <tr
                key={row.department}
                className="border-b border-border-hairline last:border-0 hover:bg-surface-sunken transition-colors"
              >
                <td className="px-6 py-3 font-semibold">{row.department}</td>
                <td className="px-6 py-3 text-right tabular-nums text-tabular-mono">{row.open}</td>
                <td className={`px-6 py-3 text-right tabular-nums text-tabular-mono ${OVERDUE_TONE[row.overdueTone]}`}>
                  {row.overdue}
                </td>
                <td className="px-6 py-3 text-right tabular-nums text-tabular-mono">{row.decided}</td>
                <td className="px-6 py-3 text-right tabular-nums text-tabular-mono">{row.median}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function DiagnosticFooter() {
  return (
    <footer className="bg-surface-sunken border-t border-border-hairline w-full py-8 mt-auto flex flex-col md:flex-row justify-between items-center gap-4 px-margin-mobile md:px-margin-desktop">
      <div className="flex flex-col gap-2 w-full max-w-4xl">
        <span className="text-metadata font-semibold text-on-surface-variant">© 2026 Northwind Traders. All rights reserved.</span>
        <p className="text-metadata text-text-faint">
          Every figure here is an aggregate. Bank account numbers and IFSC codes are masked for this role… open a record to
          see per-supplier detail.
        </p>
      </div>
      <div className="flex gap-4">
        {['Privacy Policy', 'Terms of Service', 'Compliance'].map((link) => (
          <a key={link} href="#" className="text-metadata text-on-surface-variant hover:text-primary underline">
            {link}
          </a>
        ))}
      </div>
    </footer>
  );
}

// --- Screen ---------------------------------------------------------------

export default function SystemOverview() {
  return (
    <AppShell activeNav="Dashboard">
      <div className="flex-grow p-margin-mobile md:p-margin-desktop space-y-gutter max-w-7xl mx-auto w-full">
        <header className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-4">
            <h1 className="text-display-h1-mobile md:text-display-h1 text-text-near-black">System overview</h1>
            <Badge tone="success" icon="check_circle" className="uppercase tracking-wider px-3 py-1">
              All systems healthy
            </Badge>
          </div>
          <p className="text-metadata text-text-faint uppercase tracking-wider">Super-Admin Diagnostic View</p>
        </header>

        <SystemSummaryCard />

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-gutter">
          <div className="xl:col-span-5 flex flex-col gap-gutter">
            <HealthSignalsCard />
            <TrendsCard />
          </div>

          <div className="xl:col-span-7 flex flex-col gap-gutter">
            <StatTiles />
            <DepartmentEfficiencyCard />
          </div>
        </div>
      </div>

      <DiagnosticFooter />
    </AppShell>
  );
}
