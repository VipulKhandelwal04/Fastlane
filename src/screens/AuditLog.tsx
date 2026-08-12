import { useState } from 'react';
import { Icon } from '../components/Icon';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { AiCard } from '../components/AiCard';
import { AppShell } from '../components/shells/AppShell';

/**
 * Audit Log — append-only event/log table with a filter toolbar and an
 * "Explain this history" AI panel. Uses the shared component library.
 */

// --- Types & data (would come from your API layer) ------------------------

type ActionKind = 'Create' | 'Update' | 'Override';

interface FilterOption {
  value: string;
  label: string;
}

interface LogEntry {
  time: string;
  date: string;
  record: string;
  action: ActionKind;
  /** Prior state; `null` for record creation. */
  from: string | null;
  to: string;
  /** Highlight the destination state as a dangerous/forced transition. */
  toDanger?: boolean;
  actor: string;
  /** Automated / non-human actors render muted + italic. */
  actorSystem?: boolean;
  reason: string;
}

const WINDOW_OPTIONS: FilterOption[] = [
  { value: '24h', label: 'Last 24 hours' },
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
  { value: 'all', label: 'Everything' },
];

const ACTOR_OPTIONS: FilterOption[] = [
  { value: 'any', label: 'Anyone' },
  { value: 'system', label: 'System (Automated)' },
  { value: 'staff1', label: 'Sarah Jenkins' },
  { value: 'staff2', label: 'Michael Chen' },
  { value: 'staff3', label: 'Elena Rodriguez' },
];

const ACTION_OPTIONS: FilterOption[] = [
  { value: 'any', label: 'Any Action' },
  { value: 'create', label: 'Created' },
  { value: 'update', label: 'Updated' },
  { value: 'status', label: 'Status Changed' },
  { value: 'override', label: 'Override Triggered' },
];

const ENTRIES: LogEntry[] = [
  {
    time: '10:42:15 AM',
    date: 'Oct 24, 2023',
    record: 'SUP-8921-A',
    action: 'Update',
    from: 'Pending_Review',
    to: 'Approved',
    actor: 'Sarah Jenkins',
    reason: 'Documentation verified via external audit portal',
  },
  {
    time: '09:15:02 AM',
    date: 'Oct 24, 2023',
    record: 'INV-4490-X',
    action: 'Override',
    from: 'Blocked_Sanctions',
    to: 'Force_Cleared',
    toDanger: true,
    actor: 'Michael Chen',
    reason: 'False positive on automated OFAC check; manual clearance authorized by Legal (Tkt-992)',
  },
  {
    time: '16:30:00 PM',
    date: 'Oct 23, 2023',
    record: 'SUP-8921-A',
    action: 'Update',
    from: 'Bank_Mismatched',
    to: 'Pending_Review',
    actor: 'System (Supplier)',
    actorSystem: true,
    reason: 'Supplier updated banking details via portal',
  },
  {
    time: '08:12:45 AM',
    date: 'Oct 22, 2023',
    record: 'SUP-8921-A',
    action: 'Create',
    from: null,
    to: 'Draft',
    actor: 'System (Supplier)',
    actorSystem: true,
    reason: 'Initial application submission',
  },
];

const COLUMNS = ['When', 'Record', 'Action', 'Transition', 'Actor', 'Reason'];

// --- Regions --------------------------------------------------------------

function FilterField({
  id,
  label,
  options,
  defaultValue,
}: {
  id: string;
  label: string;
  options: FilterOption[];
  defaultValue?: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-metadata text-on-surface-variant" htmlFor={id}>
        {label}
      </label>
      <select
        id={id}
        defaultValue={defaultValue}
        className="h-9 min-w-[150px] px-3 rounded-lg border border-border-hairline bg-surface-pure text-body-base text-on-surface outline-none focus:border-primary-container focus:ring-1 focus:ring-primary-container"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function FilterToolbar() {
  return (
    <div className="flex flex-wrap items-end gap-4 rounded-lg border border-border-hairline bg-surface-pure p-4 shadow-card">
      <FilterField id="filter-window" label="Window" options={WINDOW_OPTIONS} defaultValue="7d" />
      <FilterField id="filter-actor" label="Actor" options={ACTOR_OPTIONS} defaultValue="any" />
      <FilterField id="filter-action" label="Action" options={ACTION_OPTIONS} defaultValue="any" />
      <div className="flex h-9 items-center gap-2 px-2">
        <input
          id="filter-overrides"
          type="checkbox"
          className="h-4 w-4 rounded border-border-hairline text-primary-container focus:ring-primary-container"
        />
        <label htmlFor="filter-overrides" className="cursor-pointer select-none text-body-base text-on-surface">
          Overrides only
        </label>
      </div>
      <div className="ml-auto flex h-9 items-center">
        <Button variant="secondary" size="sm">
          Apply Filters
        </Button>
      </div>
    </div>
  );
}

function TransitionCell({ entry }: { entry: LogEntry }) {
  return (
    <div className="flex items-center gap-2 tabular-nums text-tabular-mono">
      {entry.from === null ? (
        <span className="max-w-[120px] truncate rounded px-1 italic text-text-faint">null</span>
      ) : (
        <span className="max-w-[120px] truncate rounded bg-surface-container px-1 text-on-surface-variant" title={entry.from}>
          {entry.from}
        </span>
      )}
      <Icon name="arrow_forward" className="text-[14px] text-text-faint" />
      <span
        className={`max-w-[120px] truncate rounded px-1 ${
          entry.toDanger ? 'bg-error-container/50 text-status-red' : 'bg-secondary-fixed/50 text-on-surface'
        }`}
        title={entry.to}
      >
        {entry.to}
      </span>
    </div>
  );
}

function EntriesTable({ rows }: { rows: LogEntry[] }) {
  if (rows.length === 0) {
    return (
      <Card as="section">
        <div className="flex flex-col items-center justify-center px-4 py-16 text-center">
          <Icon name="filter_list_off" className="mb-4 text-[48px] font-light text-outline-variant" />
          <h3 className="mb-1 text-headline-md text-on-surface">Nothing in this window</h3>
          <p className="text-body-base text-on-surface-variant">
            Widen the window or clear the filters to see more entries.
          </p>
          <Button variant="secondary" className="mt-4">
            Clear Filters
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <Card as="section">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[800px] border-collapse text-left">
          <thead>
            <tr className="border-b border-border-hairline bg-surface-container-lowest">
              {COLUMNS.map((h) => (
                <th key={h} className="whitespace-nowrap px-4 py-3 text-mono-eyebrow uppercase text-text-faint">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="text-body-base text-on-surface">
            {rows.map((entry, i) => (
              <tr
                key={`${entry.record}-${i}`}
                className={`border-b border-border-hairline transition-colors last:border-0 hover:bg-surface-container-lowest ${
                  entry.action === 'Override' ? 'bg-error-container/10' : ''
                }`}
              >
                <td className="whitespace-nowrap px-4 py-3">
                  <div className="flex flex-col tabular-nums text-tabular-mono text-on-surface-variant">
                    <span>{entry.time}</span>
                    <span className="text-[11px] text-text-faint">{entry.date}</span>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <a className="block truncate tabular-nums text-tabular-mono text-primary hover:underline" href="#">
                    {entry.record}
                  </a>
                </td>
                <td className="px-4 py-3">
                  {entry.action === 'Override' ? (
                    <Badge tone="error" icon="warning">
                      Override
                    </Badge>
                  ) : (
                    <span className="text-on-surface">{entry.action}</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <TransitionCell entry={entry} />
                </td>
                <td className={`px-4 py-3 ${entry.actorSystem ? 'italic text-text-faint' : 'text-on-surface'}`}>
                  {entry.actor}
                </td>
                <td
                  className="max-w-[200px] truncate px-4 py-3 text-metadata text-on-surface-variant"
                  title={entry.reason}
                >
                  {entry.reason}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function ExplainHistoryPanel() {
  return (
    <AiCard title="Explain this history" className="sticky top-8">
      <p className="mb-4 text-metadata text-on-surface-variant">
        Select a record in the table to get a plain-language narrative of its event trail based on the current log
        context.
      </p>

      <div className="mb-4 flex flex-col gap-2">
        <label className="text-metadata text-on-surface-variant">Analyzing Record</label>
        <div className="flex items-center justify-between rounded border border-border-hairline bg-surface-container-low px-3 py-2 tabular-nums text-tabular-mono text-on-surface">
          SUP-8921-A
          <Icon name="search" className="text-[16px] text-text-faint" />
        </div>
      </div>

      <div className="rounded border border-border-hairline bg-background p-4 text-body-base text-on-surface">
        <p className="mb-3">Submitted Sun (Oct 22); flagged automatically for bank mismatch on Mon (Oct 23).</p>
        <p className="mb-3">Bank details corrected by supplier Mon afternoon.</p>
        <p>Approved Tue (Oct 24) by Sarah Jenkins.</p>
        <div className="mt-4 flex items-start gap-2 border-l-2 border-status-amber bg-status-amber/10 p-2 text-metadata text-status-amber">
          <Icon name="info" className="mt-0.5 text-[16px]" />
          <span>unusual: approved 8 minutes after submission</span>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-border-hairline pt-3 text-metadata text-text-faint">
        <span>Source: Filtered log entries</span>
        <Icon name="history" className="text-[14px]" />
      </div>
    </AiCard>
  );
}

// --- Screen ---------------------------------------------------------------

export default function AuditLog() {
  const [entries] = useState<LogEntry[]>(ENTRIES);

  return (
    <AppShell activeNav="Settings">
      <div className="mx-auto flex min-h-screen w-full max-w-7xl flex-col gap-gutter p-margin-mobile md:p-margin-desktop">
        <header className="flex flex-col gap-2 border-b border-border-hairline pb-6">
          <div className="flex items-end gap-3">
            <h1 className="text-display-h1-mobile text-text-near-black md:text-display-h1">Audit log</h1>
            <span className="mb-1.5 rounded-full bg-surface-container-high px-2 py-0.5 tabular-nums text-tabular-mono text-text-faint md:mb-2">
              4,281
            </span>
          </div>
          <p className="max-w-2xl text-body-base text-on-surface-variant">
            Every state change across every record. Append-only — the database refuses updates and deletes on this
            table.
          </p>
        </header>

        <FilterToolbar />

        <div className="grid grid-cols-1 items-start gap-gutter xl:grid-cols-[1fr_320px]">
          <EntriesTable rows={entries} />
          <ExplainHistoryPanel />
        </div>

        <div className="mt-auto flex items-center justify-between pt-8 text-metadata text-on-surface-variant">
          <p>Capped at 300 entries. Narrow the window rather than paging through large result sets.</p>
          <div className="flex items-center gap-4">
            <button className="flex cursor-not-allowed items-center gap-1 text-text-faint" disabled>
              <Icon name="chevron_left" className="text-[16px]" /> Newer
            </button>
            <button className="flex items-center gap-1 text-primary hover:underline">
              Older <Icon name="chevron_right" className="text-[16px]" />
            </button>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
