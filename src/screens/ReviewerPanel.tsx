import { useNavigate } from 'react-router-dom';
import { Card } from '../components/Card';
import { Badge, type BadgeTone } from '../components/Badge';
import { Field } from '../components/Field';
import { Button } from '../components/Button';
import { AiCard } from '../components/AiCard';
import { TextAreaField } from '../components/TextAreaField';
import { Icon } from '../components/Icon';
import { AppShell } from '../components/shells/AppShell';
import { useRole, ROLE_DEFS, type AppRole } from '../data/roles';
import { RECORDS, securityDoc, securityDocSummary, type RecordData, type TrackLabel } from '../data/records';

/**
 * Reviewer Panel — a reviewer's decision workspace.
 * Ported from VendorVault's dept-scoped ReviewCard pattern: the queue, the
 * fields on each card, and the action set are all derived from the signed-in
 * role's own track, so Finance never sees GSTIN cards and Legal never sees a
 * "Regional IT/Security Lead" sign-off. Queue and record data are shared with
 * Overview and the record detail screen (src/data/records.ts) — no separate
 * mock dataset to drift out of sync.
 */

// --- Queue: which records are actionable for this role right now ----------

/** A track is only "actionable" once work has actually started on it — a
 *  'pending' track (not yet opened, or blocked upstream on another track)
 *  has nothing yet for its owner to decide. */
const ACTIONABLE_STATES = ['in_review', 'stalled'] as const;

function queueForRole(role: AppRole): RecordData[] {
  const track = ROLE_DEFS[role].track;
  const records = Object.values(RECORDS);
  if (!track) {
    // No single track (e.g. Director) — full-oversight view: anything not yet
    // fully approved.
    return records.filter((r) => !r.approved);
  }
  return records.filter((r) => (ACTIONABLE_STATES as readonly string[]).includes(r.tracks[track]));
}

// --- Per-role card content --------------------------------------------------

const SLA_TONE: Record<'stalled' | 'in_review' | 'pending' | 'approved', BadgeTone> = {
  stalled: 'error',
  in_review: 'warning',
  pending: 'neutral',
  approved: 'success',
};

const SLA_LABEL: Record<'stalled' | 'in_review' | 'pending' | 'approved', string> = {
  stalled: 'SLA breached',
  in_review: 'In review',
  pending: 'Not started',
  approved: 'Approved',
};

function bankField(record: RecordData, label: string): string {
  return record.bankFields.find((f) => f.label === label)?.value ?? '—';
}

/** The fields shown on a card, scoped to the role's own track — this is the
 *  fix for the shared, everyone-sees-everything card. */
function CardFields({ role, record }: { role: AppRole; record: RecordData }) {
  const track = ROLE_DEFS[role].track;

  if (track === 'Finance') {
    return (
      <div className="grid grid-cols-2 gap-4 pb-4 mb-4 border-b border-border-hairline">
        <Field label="Vendor" value={record.name} />
        <Field label="Bank Name" value={bankField(record, 'Bank Name')} />
        <Field label="IFSC Code" value={bankField(record, 'IFSC Code')} mono />
        <Field label="Account Holder" value={bankField(record, 'Account Holder')} />
        <Field label="Name-match %" value={record.identityMatch} mono />
      </div>
    );
  }

  if (track === 'Legal') {
    const a = record.agreement;
    return (
      <div className="grid grid-cols-2 gap-4 pb-4 mb-4 border-b border-border-hairline">
        <Field label="Vendor" value={record.name} />
        <Field label="Signatory" value={a.signatory} />
        <Field label="Version" value={a.version} mono />
        <Field
          label="Days Outstanding"
          value={a.status === 'Awaiting signature' ? `${a.daysOutstanding}d` : a.status}
        />
      </div>
    );
  }

  if (track === 'IT/Security') {
    return (
      <div className="grid grid-cols-2 gap-4 pb-4 mb-4 border-b border-border-hairline">
        <Field label="Vendor" value={record.name} />
        <Field label="GSTIN" value={record.gstin} mono />
        <Field label="ISO/IEC 27001" value={securityDocSummary(securityDoc(record, 'iso27001'))} />
        <Field label="DPDP Act DPA" value={securityDocSummary(securityDoc(record, 'dpdp_dpa'))} />
        <Field label="Security Questionnaire" value={securityDocSummary(securityDoc(record, 'security_questionnaire'))} />
      </div>
    );
  }

  // Director's full-oversight fallback — no single track, so show the
  // statutory-identity fields every track can recognize at a glance.
  return (
    <div className="grid grid-cols-2 gap-4 pb-4 mb-4 border-b border-border-hairline">
      <Field label="Vendor" value={record.name} />
      <Field label="Category" value={record.category} />
      <Field label="GSTIN" value={record.gstin} mono />
      <Field label="PAN" value={record.pan} mono />
    </div>
  );
}

/** The decision actions, scoped to what this role's track can actually do —
 *  no more "Legal: Upload NDA" showing up on a Finance reviewer's card. */
function CardActions({ role, record }: { role: AppRole; record: RecordData }) {
  const track = ROLE_DEFS[role].track;
  return (
    <div className="space-y-2">
      <Button variant="primary" fullWidth>
        Approve
      </Button>
      <div className="flex gap-2">
        <Button variant="secondary" className="flex-1 text-status-amber border-status-amber">
          Approve w/ cond.
        </Button>
        <Button variant="secondary" className="flex-1 text-status-red border-status-red">
          Block
        </Button>
      </div>
      {track === 'Legal' && (
        <Button variant="secondary" icon="upload_file" fullWidth>
          Upload signed agreement
        </Button>
      )}
      {track === null && record.blocker && (
        <p className="text-metadata text-status-red px-1">Blocked — {record.blocker.reason}</p>
      )}
    </div>
  );
}

function ReviewTaskCard({ role, record }: { role: AppRole; record: RecordData }) {
  const navigate = useNavigate();
  const track = ROLE_DEFS[role].track;
  const state = track ? record.tracks[track] : record.blocker ? 'stalled' : 'in_review';
  // Same dept-scoping fix as the fields/actions above: a Legal reviewer's card
  // shouldn't narrate IT/Security's SLA breach. Falls back to the full
  // cross-track summary only for the track-less full-oversight role (Director).
  const trackNote = track ? record.reviewNotes.find((n) => n.team === track) : undefined;

  return (
    <Card as="section" className="flex flex-col p-6">
      <header className="flex items-start justify-between gap-3 mb-4">
        <div>
          <span className="block text-mono-eyebrow text-text-faint uppercase mb-1 tabular-nums">{record.ref}</span>
          <h2 className="text-headline-md text-text-near-black">Supplier onboarding — {record.name}</h2>
        </div>
        <Badge tone={SLA_TONE[state]} className="flex-shrink-0">
          {SLA_LABEL[state]}
        </Badge>
      </header>

      <CardFields role={role} record={record} />

      <p className="text-body-base text-on-surface-variant mb-4 line-clamp-2">
        {record.turnoverBand} · raised {record.raisedOn}
      </p>

      <AiCard title={track ? `${track} review note` : 'Record summary'} className="mb-4 shadow-none">
        <p className="text-body-base text-text-near-black">{trackNote?.note ?? record.aiSummary}</p>
      </AiCard>

      <div className="mt-auto pt-4 border-t border-border-hairline space-y-4">
        <TextAreaField
          label="Decision notes"
          id={`notes-${record.ref}`}
          rows={2}
          placeholder="Add notes (optional)..."
          className="resize-none"
        />

        <CardActions role={role} record={record} />

        <div className="flex items-center justify-between">
          <Button
            variant="quiet"
            size="sm"
            icon="open_in_new"
            onClick={() => navigate(`/record-compliance/${record.ref}`)}
          >
            Open record
          </Button>
          <Button variant="quiet" size="sm" icon="description">
            View Documents
          </Button>
        </div>
      </div>
    </Card>
  );
}

function EmptyQueue({ track }: { track: TrackLabel | null }) {
  return (
    <Card as="section" className="col-span-full flex flex-col items-center justify-center text-center p-12">
      <div className="w-12 h-12 rounded-full bg-surface-container flex items-center justify-center mb-3">
        <Icon name="check_circle" className="text-status-green text-[24px]" />
      </div>
      <h4 className="text-body-base font-semibold text-text-near-black mb-1">Queue clear</h4>
      <p className="text-metadata text-text-faint max-w-xs">
        {track ? `Nothing on the ${track} track needs a decision right now.` : 'Every record is fully approved.'}
      </p>
    </Card>
  );
}

// --- Screen ---------------------------------------------------------------

export default function ReviewerPanel() {
  const { role } = useRole();
  const track = ROLE_DEFS[role].track;
  const queue = queueForRole(role);

  return (
    <AppShell activeNav="Assessments">
      <div className="flex-grow p-margin-mobile md:p-margin-desktop space-y-gutter max-w-7xl mx-auto w-full">
        <header className="flex flex-col md:flex-row md:items-end justify-between border-b border-border-hairline pb-6">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-display-h1-mobile md:text-display-h1 text-text-near-black">
                {track ? `${track} review` : 'All-tracks review'}
              </h1>
              <Badge tone="neutral" className="tabular-nums">
                {queue.length} pending
              </Badge>
            </div>
            <p className="text-body-base text-on-surface-variant mt-1">
              {track ? 'Your function only.' : 'Full oversight across every track.'}
            </p>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-gutter">
          {queue.length === 0 ? (
            <EmptyQueue track={track} />
          ) : (
            queue.map((record) => <ReviewTaskCard key={record.ref} role={role} record={record} />)
          )}
        </div>
      </div>
    </AppShell>
  );
}
