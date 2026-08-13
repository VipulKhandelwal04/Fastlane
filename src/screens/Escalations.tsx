import { useNavigate } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { Card } from '../components/Card';
import { Badge, type BadgeTone } from '../components/Badge';
import { AiCard } from '../components/AiCard';
import { AppShell } from '../components/shells/AppShell';
import { RECORDS, formatOverdue } from '../data/records';
import { useOnboarding } from '../data/onboardingProgress';
import { useRole, ROLE_DEFS } from '../data/roles';

/**
 * Escalations — escalated-case queue for the Assessments area.
 * (app-shell + AI triage summary + background-failure alert + attention table
 * + immutable override log). Uses the shared component library.
 *
 * The vendor-onboarding rows are derived live from data/records.ts (the same
 * source the record detail screen reads) so a blocked supplier reads
 * identically in both places, and a manual Reassign/Escalate now action taken
 * on the record screen shows up here immediately — the same `r.blocker`
 * WorkflowHealthCard's "Blocked" tile on Overview counts, so the two numbers
 * can't disagree. The background-job alert and override log below the table
 * are platform-level, not tied to any one record — scoped to the two
 * full-oversight roles (Director, Admin) rather than shown to every track
 * reviewer, the same reasoning that keeps System Overview out of a
 * single-track reviewer's nav.
 */

// --- Types & data (would come from your API layer) ------------------------

interface FailedJob {
  name: string;
  detail: string;
}

interface EscalationRow {
  id: string;
  status: string;
  statusIcon: string;
  tone: BadgeTone;
  detail: string;
  overdue: string;
  /** Application ref to open on click, for rows backed by a real record. */
  ref?: string;
}

interface OverrideEntry {
  action: string;
  timestamp: string;
  reason: string;
}

// Overdue timer color tracks the row's severity tone.
const OVERDUE_COLOR: Record<BadgeTone, string> = {
  error: 'text-status-red',
  warning: 'text-status-amber',
  neutral: 'text-text-near-black',
  info: 'text-secondary',
  success: 'text-status-green',
};

const FOOTER_LINKS = ['Privacy Policy', 'Terms of Service', 'Compliance', 'Help Center'];

const AI_RATIONALE =
  'Rationale: Grouped by operational impact and downstream dependencies. Sourced from active escalation records.';

const FAILED_JOBS: FailedJob[] = [
  { name: 'GST Verification Sync', detail: 'Connection timeout after 5 attempts' },
  { name: 'Supplier Email Batch', detail: 'SMTP server unreachable' },
];

/** Was 3 static placeholder rows with fake IDs (ASM-442, JOB-881A, SUP-119)
 *  unconnected to any real record — Escalations now shows only actual
 *  blocked records, computed straight from `RECORDS` rather than derived
 *  from `rows` so it can name a supplier without re-parsing another row's
 *  formatted detail string. */
function aiSummary(): string {
  const blocked = Object.values(RECORDS).filter((r) => r.blocker);
  if (blocked.length === 0) {
    return `Nothing is currently blocked. ${FAILED_JOBS.length} background job(s) have exhausted retries and need separate attention.`;
  }
  const names = blocked.map((r) => r.name).join(', ');
  return `Focus on ${blocked.length} blocked supplier onboarding${blocked.length === 1 ? '' : 's'} first: ${names}. Separately, ${FAILED_JOBS.length} background job(s) have exhausted retries.`;
}

/** Any record whose review is currently blocked (auto-escalated on SLA
 *  breach), plus a note on the most recent manual action taken against it. */
function vendorEscalationRows(escalationLog: { ref: string; detail: string; actor: string; at: string }[]): EscalationRow[] {
  return Object.values(RECORDS)
    .filter((r) => r.blocker)
    .map((r) => {
      const b = r.blocker!;
      const manual = escalationLog.filter((e) => e.ref === r.ref);
      const latest = manual[manual.length - 1];
      return {
        id: r.ref,
        ref: r.ref,
        status: 'Blocked',
        statusIcon: 'block',
        tone: 'error' as BadgeTone,
        detail: latest
          ? `${r.name} — ${b.reason} · ${latest.detail} (${latest.actor})`
          : `${r.name} — ${b.reason}`,
        overdue: formatOverdue(b.slaRemainingMinutes),
      };
    });
}

const OVERRIDE_LOG: OverrideEntry[] = [
  {
    action: 'FORCE_CLOSE_ASSESSMENT',
    timestamp: '2024-05-12 14:22 UTC',
    reason:
      'Manual verbal approval received from VP Operations during system outage. Hard-closing record ASM-992 to unblock onboarding.',
  },
  {
    action: 'BYPASS_SLA_BLOCK',
    timestamp: '2024-05-10 09:15 UTC',
    reason:
      'Known false positive in automated scanning tool. Overriding block on APP-711 to allow onboarding to proceed.',
  },
];

// --- Regions --------------------------------------------------------------

function AiTriageCard() {
  return (
    <AiCard
      title="What needs attention first"
      actions={
        <button aria-label="Dismiss" className="text-text-faint hover:text-text-near-black transition-colors">
          <Icon name="close" className="text-[18px]" />
        </button>
      }
    >
      <p className="text-body-base text-on-surface-variant mb-3 leading-relaxed">{aiSummary()}</p>
      <p className="text-metadata text-text-faint italic">{AI_RATIONALE}</p>
    </AiCard>
  );
}

function BackgroundFailureAlert() {
  return (
    <Card as="section">
      <div className="flex items-start gap-3 bg-error-container/20 border-l-4 border-status-red p-5">
        <Icon name="error" fill className="text-status-red" />
        <div>
          <h3 className="text-body-base font-semibold text-status-red mb-1">Background work has failed</h3>
          <p className="text-body-base text-on-surface-variant mb-3">
            {FAILED_JOBS.length} job(s) exhausted every retry. Reminders, emails or refunds are not going out.
          </p>
          <ul className="space-y-1">
            {FAILED_JOBS.map((job) => (
              <li
                key={job.name}
                className="tabular-nums text-tabular-mono text-on-surface-variant bg-surface-container-low px-2 py-1 rounded border border-border-hairline"
              >
                {job.name} — {job.detail}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Card>
  );
}

function AttentionTable({ rows }: { rows: EscalationRow[] }) {
  const navigate = useNavigate();
  return (
    <Card as="section">
      <div className="px-6 py-4 border-b border-border-hairline flex items-center justify-between bg-surface-bright">
        <h2 className="text-headline-md text-text-near-black">Needs your attention</h2>
        <span className="text-metadata text-text-faint">{rows.length} records pending review</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-border-hairline bg-surface-container-lowest">
              {['Record', 'Problem', 'Detail'].map((h) => (
                <th key={h} className="py-3 px-6 text-mono-eyebrow text-text-faint uppercase font-semibold">
                  {h}
                </th>
              ))}
              <th className="py-3 px-6 text-mono-eyebrow text-text-faint uppercase font-semibold text-right">
                Overdue
              </th>
            </tr>
          </thead>
          <tbody className="text-body-base divide-y divide-border-hairline">
            {rows.map((row) => (
              <tr
                key={row.id}
                onClick={() => navigate(row.ref ? `/record-compliance/${row.ref}` : '/record-compliance')}
                className="hover:bg-surface-sunken transition-colors cursor-pointer"
              >
                <td className="py-3 px-6 tabular-nums text-tabular-mono text-primary hover:underline">{row.id}</td>
                <td className="py-3 px-6">
                  <Badge tone={row.tone} icon={row.statusIcon}>
                    {row.status}
                  </Badge>
                </td>
                <td className="py-3 px-6 text-on-surface-variant">{row.detail}</td>
                <td className={`py-3 px-6 text-right tabular-nums text-tabular-mono ${OVERDUE_COLOR[row.tone]}`}>
                  {row.overdue}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function OverrideLog() {
  return (
    <Card as="section">
      <div className="px-6 py-4 border-b border-border-hairline bg-surface-bright flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <h2 className="text-headline-md text-text-near-black">Override log</h2>
        <p className="text-metadata text-text-faint">
          Every override carries a mandatory justification. This log cannot be edited.
        </p>
      </div>
      <div className="p-6 space-y-4">
        {OVERRIDE_LOG.map((entry) => (
          <div
            key={entry.action}
            className="flex items-start gap-4 p-4 rounded bg-surface-container-low border border-border-hairline"
          >
            <Badge tone="info" className="mt-0.5 uppercase">
              Override
            </Badge>
            <div className="flex-1">
              <div className="flex items-center justify-between mb-1 gap-4">
                <span className="tabular-nums text-tabular-mono text-text-near-black font-semibold">
                  {entry.action}
                </span>
                <span className="tabular-nums text-tabular-mono text-text-faint">{entry.timestamp}</span>
              </div>
              <p className="text-body-base text-on-surface-variant">
                <span className="font-semibold">Reason:</span> {entry.reason}
              </p>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

// --- Screen ---------------------------------------------------------------

export default function Escalations() {
  const { escalations } = useOnboarding();
  const { role } = useRole();
  const isOversight = ROLE_DEFS[role].track === null;
  const rows = vendorEscalationRows(escalations);

  return (
    <AppShell activeNav="Assessments">
      <div className="flex-1 p-margin-mobile md:p-margin-desktop space-y-gutter max-w-7xl mx-auto w-full">
        <header className="flex items-baseline gap-4">
          <h1 className="text-display-h1-mobile md:text-display-h1 text-text-near-black">Escalations</h1>
          <Badge tone="error" className="px-3 py-1">
            {rows.length}
          </Badge>
        </header>

        <AiTriageCard />
        {isOversight && <BackgroundFailureAlert />}
        <AttentionTable rows={rows} />
        {isOversight && <OverrideLog />}
      </div>

      <footer className="w-full py-8 mt-auto border-t border-border-hairline bg-surface-sunken flex flex-col md:flex-row justify-between items-center gap-4 px-margin-mobile md:px-margin-desktop">
        <p className="text-metadata font-semibold text-on-surface-variant">
          © 2026 Northwind Traders. All rights reserved.
        </p>
        <div className="flex flex-wrap gap-4">
          {FOOTER_LINKS.map((link) => (
            <a
              key={link}
              href="#"
              className="text-metadata text-on-surface-variant hover:text-primary underline transition-colors"
            >
              {link}
            </a>
          ))}
        </div>
      </footer>
    </AppShell>
  );
}
