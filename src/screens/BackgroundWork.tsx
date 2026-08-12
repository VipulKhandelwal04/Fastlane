import { Icon } from '../components/Icon';
import { Card } from '../components/Card';
import { Badge, type BadgeTone } from '../components/Badge';
import { Button } from '../components/Button';
import { AppShell } from '../components/shells/AppShell';

/**
 * Background Work — internal ops view of async/background jobs.
 * (app-shell + queue stat tiles + dead-job tinted tile + recent-jobs table with retry).
 * Uses the shared component library.
 */

// --- Types & data (would come from your API layer) ------------------------

type JobState = 'ready' | 'running' | 'completed' | 'dead';

interface StateMeta {
  tone: BadgeTone;
  icon: string;
  label: string;
}

interface StatTile {
  key: JobState;
  label: string;
  value: string;
  dot: string;
  danger?: boolean;
  note?: string;
}

interface Job {
  kind: string;
  state: JobState;
  attempts: string;
  ranRelative: string;
  ranAt: string;
  lastError?: string;
}

// Canonical job-state mapping: succeeded→success, running→info, queued/retry→warning, failed→error.
const STATE_META: Record<JobState, StateMeta> = {
  ready: { tone: 'warning', icon: 'schedule', label: 'Ready' },
  running: { tone: 'info', icon: 'sync', label: 'Running' },
  completed: { tone: 'success', icon: 'check_circle', label: 'Completed' },
  dead: { tone: 'error', icon: 'error', label: 'Dead' },
};

const STAT_TILES: StatTile[] = [
  { key: 'ready', label: 'Ready', value: '142', dot: 'bg-outline' },
  { key: 'running', label: 'Running', value: '8', dot: 'bg-status-amber' },
  { key: 'completed', label: 'Completed', value: '1,204', dot: 'bg-status-green' },
  {
    key: 'dead',
    label: 'Dead',
    value: '3',
    dot: 'bg-status-red',
    danger: true,
    note: 'This work will not happen without you.',
  },
];

const JOBS: Job[] = [
  {
    kind: 'VerifyBankAccount',
    state: 'dead',
    attempts: '5 / 5',
    ranRelative: '2 mins ago',
    ranAt: 'Oct 24, 14:32:01',
    lastError: 'Bank API: account not found',
  },
  {
    kind: 'VerifyGstin',
    state: 'dead',
    attempts: '3 / 3',
    ranRelative: '15 mins ago',
    ranAt: 'Oct 24, 14:19:44',
    lastError: 'GST Network: timeout waiting for response',
  },
  {
    kind: 'GenerateMonthlyReport',
    state: 'running',
    attempts: '1 / 1',
    ranRelative: 'Just now',
    ranAt: 'Oct 24, 14:34:10',
  },
  {
    kind: 'SendWelcomeEmail',
    state: 'completed',
    attempts: '1 / 3',
    ranRelative: '1 hr ago',
    ranAt: 'Oct 24, 13:30:00',
  },
];

// --- Regions --------------------------------------------------------------

function StatTiles() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-gutter">
      {STAT_TILES.map((tile) => (
        <Card
          key={tile.key}
          className={`p-6 flex flex-col justify-between ${
            tile.danger ? 'border-status-red/30 bg-error-container/10' : ''
          }`}
        >
          <div className="flex items-center gap-2 mb-2">
            <span className={`w-2 h-2 rounded-full ${tile.dot}`} />
            <h3
              className={`text-mono-eyebrow uppercase tracking-wider ${
                tile.danger ? 'text-status-red' : 'text-on-surface-variant'
              }`}
            >
              {tile.label}
            </h3>
          </div>
          <div className={`text-display-h1 tabular-nums ${tile.danger ? 'text-status-red' : 'text-on-surface'}`}>
            {tile.value}
          </div>
          {tile.note && <p className="text-metadata text-status-red mt-2">{tile.note}</p>}
        </Card>
      ))}
    </div>
  );
}

function JobsTable() {
  return (
    <Card as="section">
      <div className="px-6 py-4 border-b border-border-hairline flex items-center justify-between bg-surface-pure">
        <h2 className="text-headline-md text-on-surface">Recent jobs</h2>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-border-hairline bg-surface-sunken">
              <th className="px-6 py-3 text-metadata text-text-faint uppercase font-semibold">Kind</th>
              <th className="px-6 py-3 text-metadata text-text-faint uppercase font-semibold">State</th>
              <th className="px-6 py-3 text-metadata text-text-faint uppercase font-semibold">Attempts</th>
              <th className="px-6 py-3 text-metadata text-text-faint uppercase font-semibold">Runs</th>
              <th className="px-6 py-3 text-metadata text-text-faint uppercase font-semibold">Last error</th>
              <th className="px-6 py-3 text-metadata text-text-faint uppercase font-semibold text-right">Action</th>
            </tr>
          </thead>
          <tbody className="text-body-base">
            {JOBS.map((job) => {
              const meta = STATE_META[job.state];
              const isDead = job.state === 'dead';
              return (
                <tr
                  key={job.kind}
                  className={`border-b border-border-hairline last:border-0 hover:bg-surface-sunken transition-colors ${
                    isDead ? 'bg-error-container/5' : ''
                  }`}
                >
                  <td className="px-6 py-4 tabular-nums text-tabular-mono text-text-near-black">{job.kind}</td>
                  <td className="px-6 py-4">
                    <Badge tone={meta.tone} icon={meta.icon}>
                      {meta.label}
                    </Badge>
                  </td>
                  <td className="px-6 py-4 tabular-nums text-tabular-mono text-on-surface-variant">{job.attempts}</td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col">
                      <span className="text-on-surface">{job.ranRelative}</span>
                      <span className="text-metadata text-text-faint tabular-nums">{job.ranAt}</span>
                    </div>
                  </td>
                  <td
                    className={`px-6 py-4 max-w-[200px] truncate ${
                      job.lastError ? 'text-tabular-mono text-status-red' : 'text-text-faint'
                    }`}
                    title={job.lastError}
                  >
                    {job.lastError ?? '-'}
                  </td>
                  <td className="px-6 py-4 text-right">
                    {isDead && (
                      <Button variant="secondary" size="sm" icon="refresh">
                        Retry
                      </Button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="px-6 py-4 bg-surface-pure border-t border-border-hairline">
        <p className="text-metadata text-text-faint max-w-3xl">
          Retrying resets the attempt count. Handlers are idempotent — a refund that already paid will not pay twice.
        </p>
      </div>
    </Card>
  );
}

// --- Screen ---------------------------------------------------------------

export default function BackgroundWork() {
  return (
    <AppShell activeNav="Settings">
      <div className="flex-grow p-margin-mobile md:p-margin-desktop space-y-gutter max-w-[1400px] mx-auto w-full">
        <header className="flex items-center justify-between gap-4 flex-wrap">
          <h1 className="text-display-h1-mobile md:text-display-h1 text-on-surface">Background work</h1>
          <div className="relative hidden md:block">
            <Icon
              name="search"
              className="absolute left-3 top-1/2 -translate-y-1/2 text-outline text-[20px] pointer-events-none"
            />
            <input
              type="text"
              placeholder="Global search... (⌘K)"
              className="pl-10 pr-4 py-2 bg-surface-pure border border-border-hairline rounded-lg text-body-base w-64 focus:outline-none focus:border-primary transition-colors"
            />
          </div>
        </header>

        <StatTiles />
        <JobsTable />
      </div>
    </AppShell>
  );
}
