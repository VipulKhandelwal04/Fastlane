import { useNavigate } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { Card } from '../components/Card';
import { Badge, type BadgeTone } from '../components/Badge';
import { Button } from '../components/Button';
import { AppShell } from '../components/shells/AppShell';

/**
 * Queue — work queue / actionable request list.
 * (app-shell + active filter chips + dense request table + AI insight).
 * Uses the shared component library.
 */

// --- Types & data (would come from your API layer) ------------------------

type Stage = 'In review' | 'Approval';
type InStageTone = 'overdue' | 'normal' | 'today';

interface StageConfig {
  tone: BadgeTone;
  icon: string;
}

interface QueueRow {
  ref: string;
  vendor: string;
  scope: string;
  stage: Stage;
  progress?: { done: number; total: number };
  waitingOn: string;
  inStage: string;
  inStageTone: InStageTone;
  inStageNote?: string;
  budget: string;
  raised: string;
}

interface ActiveFilter {
  facet: string;
  value: string;
}

const STAGE_CONFIG: Record<Stage, StageConfig> = {
  'In review': { tone: 'warning', icon: 'pending' },
  Approval: { tone: 'info', icon: 'task' },
};

const IN_STAGE_COLOR: Record<InStageTone, string> = {
  overdue: 'text-status-red font-medium',
  normal: 'text-on-surface',
  today: 'text-status-green font-medium',
};

const ROWS: QueueRow[] = [
  {
    ref: 'REQ-8042',
    vendor: 'Acme Corp Logistics',
    scope: 'New supplier onboarding — company & tax review',
    stage: 'In review',
    progress: { done: 2, total: 4 },
    waitingOn: 'Legal Dept',
    inStage: '5d',
    inStageTone: 'overdue',
    inStageNote: 'overdue',
    budget: '450,000',
    raised: 'Oct 12',
  },
  {
    ref: 'REQ-8041',
    vendor: 'Stellar Solutions',
    scope: 'Supplier onboarding — document verification',
    stage: 'Approval',
    waitingOn: 'Finance Director',
    inStage: '2d',
    inStageTone: 'normal',
    budget: '12,500',
    raised: 'Oct 14',
  },
  {
    ref: 'REQ-8039',
    vendor: 'Globex Infrastructure',
    scope: 'Supplier onboarding — banking verification',
    stage: 'In review',
    progress: { done: 1, total: 3 },
    waitingOn: 'External Audit',
    inStage: 'today',
    inStageTone: 'today',
    budget: '85,000',
    raised: 'Oct 16',
  },
];

const ACTIVE_FILTERS: ActiveFilter[] = [
  { facet: 'Stage', value: 'In review' },
  { facet: 'Waiting on', value: 'Finance' },
];

const COLUMNS = ['Ref', 'Vendor / Scope', 'Stage', 'Waiting on', 'In stage', 'Budget (₹)', 'Raised'];

// --- Regions --------------------------------------------------------------

function FilterChip({ filter }: { filter: ActiveFilter }) {
  return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-surface-pure border border-border-hairline rounded-full text-body-base text-on-surface-variant shadow-card">
      <span className="font-semibold text-primary">{filter.facet}:</span>
      {filter.value}
      <button
        className="text-text-faint hover:text-on-surface transition-colors ml-1"
        aria-label={`Remove ${filter.facet} filter`}
      >
        <Icon name="close" className="text-[16px]" />
      </button>
    </span>
  );
}

function ReviewProgress({ done, total }: { done: number; total: number }) {
  return (
    <div className="flex gap-1" title={`Review Progress: ${done}/${total} completed`}>
      {Array.from({ length: total }).map((_, i) => (
        <div key={i} className={`w-4 h-1.5 rounded-full ${i < done ? 'bg-status-green' : 'bg-surface-variant'}`} />
      ))}
    </div>
  );
}

function QueueTable() {
  const navigate = useNavigate();
  return (
    <Card as="section">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[800px]">
          <thead>
            <tr className="border-b border-border-hairline bg-surface-container-lowest">
              {COLUMNS.map((h) => (
                <th
                  key={h}
                  className={`px-4 py-3 text-metadata text-text-faint uppercase font-semibold ${
                    h === 'Budget (₹)' || h === 'Raised' ? 'text-right' : ''
                  }`}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="text-body-base text-on-surface">
            {ROWS.map((row) => (
              <tr
                key={row.ref}
                onClick={() => navigate('/record-compliance')}
                className="border-b border-border-hairline last:border-0 hover:bg-surface-sunken transition-colors cursor-pointer"
              >
                <td className="px-4 py-3 align-middle tabular-nums text-tabular-mono text-primary hover:underline">
                  {row.ref}
                </td>
                <td className="px-4 py-3 align-middle">
                  <div className="font-medium text-on-surface">{row.vendor}</div>
                  <div className="text-metadata text-text-faint truncate max-w-[200px]">{row.scope}</div>
                </td>
                <td className="px-4 py-3 align-middle">
                  <div className="flex items-center gap-3">
                    <Badge tone={STAGE_CONFIG[row.stage].tone} icon={STAGE_CONFIG[row.stage].icon}>
                      {row.stage}
                    </Badge>
                    {row.progress && <ReviewProgress done={row.progress.done} total={row.progress.total} />}
                  </div>
                </td>
                <td className="px-4 py-3 align-middle">{row.waitingOn}</td>
                <td className="px-4 py-3 align-middle tabular-nums">
                  <span className={IN_STAGE_COLOR[row.inStageTone]}>{row.inStage}</span>
                  {row.inStageNote && <span className="text-metadata text-text-faint ml-1">{row.inStageNote}</span>}
                </td>
                <td className="px-4 py-3 align-middle text-right tabular-nums text-tabular-mono">{row.budget}</td>
                <td className="px-4 py-3 align-middle text-right tabular-nums text-tabular-mono text-text-faint">
                  {row.raised}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bg-surface-container-lowest border-t border-border-hairline py-3 px-4 flex items-center justify-between">
        <span className="text-metadata text-text-faint">Showing 1-3 of 42 requests</span>
        <div className="flex gap-2">
          <button
            className="p-1 rounded text-text-faint hover:text-on-surface hover:bg-surface-variant transition-colors disabled:opacity-50"
            disabled
            aria-label="Previous page"
          >
            <Icon name="chevron_left" className="text-[20px]" />
          </button>
          <button
            className="p-1 rounded text-text-faint hover:text-on-surface hover:bg-surface-variant transition-colors"
            aria-label="Next page"
          >
            <Icon name="chevron_right" className="text-[20px]" />
          </button>
        </div>
      </div>
    </Card>
  );
}

function AiInsightCard() {
  return (
    <div className="flex justify-end">
      <Card accent className="p-4 w-full max-w-sm">
        <div className="flex items-start gap-3">
          <Icon name="auto_awesome" fill className="text-primary mt-0.5" />
          <div>
            <span className="inline-block mb-1 text-mono-eyebrow uppercase bg-surface-container text-on-surface px-1.5 py-0.5 rounded border border-border-hairline">
              AI Insight
            </span>
            <p className="text-body-base text-on-surface">
              Legal review times are currently averaging 4 days longer than last quarter. Consider expediting REQ-8042.
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}

// --- Screen ---------------------------------------------------------------

export default function Queue() {
  return (
    <AppShell activeNav="Assessments">
      <div className="flex-grow p-margin-mobile md:p-margin-desktop space-y-gutter max-w-7xl mx-auto w-full">
        <header className="flex items-baseline gap-4 flex-wrap">
          <h1 className="text-display-h1-mobile md:text-display-h1 text-text-near-black">Queue</h1>
          <Badge tone="info" className="px-2.5">
            42
          </Badge>
          <span className="text-metadata text-text-faint ml-auto">Scoped to Operations Lead. Oldest unattended first.</span>
        </header>

        <div className="flex flex-wrap gap-2">
          {ACTIVE_FILTERS.map((f) => (
            <FilterChip key={f.facet} filter={f} />
          ))}
          <Button variant="quiet" size="sm">
            Clear filters
          </Button>
        </div>

        <QueueTable />

        <AiInsightCard />
      </div>
    </AppShell>
  );
}
