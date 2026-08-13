import { createContext, useContext, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ROLE_DEFS, useRole, canSeeTab, canSeeBankDetails, type AppRole } from '../data/roles';
import { useOnboarding } from '../data/onboardingProgress';
import { DOC_TYPES, docLabel } from '../data/documents';
import {
  RECORDS,
  DEFAULT_RECORD,
  TRACK_ORDER,
  TEAM_MEMBERS,
  allTracksApproved,
  formatOverdue,
  escalationLevelFor,
  type RecordData,
  type DocStatus,
  type CheckStatus,
  type ReviewDecision,
  type TicketStatus,
  type TrackLabel,
  type TrackState,
  type StageState,
} from '../data/records';
import { Icon } from '../components/Icon';
import { Card } from '../components/Card';
import { Badge, type BadgeTone } from '../components/Badge';
import { Button } from '../components/Button';
import { TextAreaField } from '../components/TextAreaField';
import { SelectField } from '../components/SelectField';
import { AiCard } from '../components/AiCard';
import { AppShell } from '../components/shells/AppShell';

/**
 * Record Detail — supplier review, data-driven per application ref.
 * (app-shell + sticky record header + tabbed canvas + persistent right rail).
 *
 * One screen renders any supplier's record; the record is looked up from RECORDS
 * by the `:ref` route param (defaulting to Contoso). A record sits in a single
 * Review stage worked as three PARALLEL tracks — IT/Security (statutory), Finance
 * (bank) and Legal (agreement); final approval needs all three, and once granted
 * a Vendor ID is issued for ERP/PO. The phase spine, tracks, approvals, actions
 * and onboarding duration all derive from the record's state, so an Approved
 * supplier reads as done rather than mid-review.
 */

// --- Local UI-only types (record data + shared types live in data/records.ts) --

type ApprovalState = 'done' | 'current' | 'locked' | 'blocked';

// --- Tone maps ------------------------------------------------------------

const DOC_STATUS: Record<DocStatus, { tone: BadgeTone; icon: string }> = {
  Verified: { tone: 'success', icon: 'check_circle' },
  'In Review': { tone: 'info', icon: 'pending' },
  Missing: { tone: 'error', icon: 'cancel' },
};

const CHECK_STATUS: Record<CheckStatus, { tone: BadgeTone; icon: string }> = {
  Verified: { tone: 'success', icon: 'check_circle' },
  Failed: { tone: 'error', icon: 'cancel' },
  Pending: { tone: 'warning', icon: 'pending' },
};

const DECISION_TONE: Record<ReviewDecision, BadgeTone> = {
  Approved: 'success',
  Pending: 'warning',
  Blocked: 'error',
};

const TICKET_TONE: Record<TicketStatus, BadgeTone> = { Open: 'info', Answered: 'success', Closed: 'neutral' };

const TABS = [
  'Overview',
  'Profile & documents',
  'Verification',
  'Reviews',
  'Internal notes',
  'Support',
  'Evidence',
  'History',
];

// Statutory document tiles are the same set for every supplier.
const COMPLIANCE_DOCS = [
  { label: 'GST Certificate', icon: 'description' },
  { label: 'PAN Card', icon: 'badge' },
  { label: 'Incorporation Docs', icon: 'corporate_fare' },
];

// --- Record context -------------------------------------------------------

const RecordContext = createContext<RecordData>(DEFAULT_RECORD);
const useRecordData = () => useContext(RecordContext);

// --- Derivations from record state ----------------------------------------

// Internal due-diligence fields a requestor doesn't need — they track approval
// status and pick up the Vendor ID; statutory identifiers and reviewer internals
// are dropped from their view entirely (not masked).
const REQUESTOR_HIDDEN_FIELDS = new Set(['Turnover band', 'GSTIN', 'PAN', 'Assigned reviewer']);
const REQUESTOR_HIDDEN_KPIS = new Set(['Identity match', 'Review tracks']);

function summaryFields(
  r: RecordData,
  role: AppRole,
  vendorId?: string,
): { label: string; value: string; mono?: boolean; avatar?: string }[] {
  const resolvedVendorId = vendorId ?? r.vendorId;
  const all = [
    { label: 'Category', value: r.category },
    { label: 'Turnover band', value: r.turnoverBand },
    { label: 'GSTIN', value: r.gstin, mono: true },
    { label: 'PAN', value: r.pan, mono: true },
    { label: 'Raised', value: r.raisedOn, mono: true },
    { label: r.onboarding.label, value: r.onboarding.value, mono: true },
    { label: 'Vendor ID', value: resolvedVendorId ?? 'Issued on approval', mono: true },
    { label: 'Assigned reviewer', value: r.reviewer.name, avatar: r.reviewer.avatar },
  ];
  return role === 'requestor' ? all.filter((f) => !REQUESTOR_HIDDEN_FIELDS.has(f.label)) : all;
}

function overviewKpis(r: RecordData, role: AppRole): { label: string; value: string }[] {
  return role === 'requestor' ? r.overviewKpis.filter((k) => !REQUESTOR_HIDDEN_KPIS.has(k.label)) : r.overviewKpis;
}

/** A workflow node can additionally be 'blocked' — a stalled review track (or a
 *  document verification gap) that's actively holding the record up, distinct
 *  from a stage that just hasn't started yet. */
type WorkflowNodeState = StageState | 'blocked';

interface WorkflowStage {
  key: string;
  icon: string;
  label: string;
  state: WorkflowNodeState;
  to?: string;
}

/**
 * The record's full lifecycle as one horizontal spine — Request raised through
 * Vendor ID issued — so staff see exactly where a supplier sits without
 * stitching together the phase chip, the track pills and the sidebar approvals
 * list themselves. A record only reaches this screen once it's been raised,
 * picked up and invited, so those three always read as done here; Documents
 * verified, Review, Director sign-off and Vendor ID issued derive live from
 * the record's actual state.
 */
function workflowStagesFor(r: RecordData): WorkflowStage[] {
  const docsAllVerified = r.documents.every((d) => d.status === 'Verified');
  const docsAnyMissing = r.documents.some((d) => d.status === 'Missing');
  const docsState: WorkflowNodeState = docsAllVerified ? 'done' : docsAnyMissing ? 'blocked' : 'current';

  const reviewDone = allTracksApproved(r);
  const reviewBlocked = TRACK_ORDER.some((t) => r.tracks[t] === 'stalled');
  const reviewState: WorkflowNodeState = reviewDone ? 'done' : reviewBlocked ? 'blocked' : 'current';

  const signoffState: WorkflowNodeState = r.approved ? 'done' : reviewDone ? 'current' : 'upcoming';
  const vendorIdState: WorkflowNodeState = r.vendorId ? 'done' : 'upcoming';

  return [
    { key: 'raised', icon: 'edit_note', label: 'Request raised', state: 'done' },
    { key: 'picked', icon: 'assignment_ind', label: 'Picked by Sourcing', state: 'done', to: '/queue' },
    { key: 'invited', icon: 'send', label: 'Invitation sent', state: 'done' },
    { key: 'documents', icon: 'fact_check', label: 'Documents verified', state: docsState },
    { key: 'review', icon: 'gavel', label: 'Review', state: reviewState },
    { key: 'signoff', icon: 'verified', label: 'Director sign-off', state: signoffState },
    { key: 'vendorid', icon: 'workspace_premium', label: 'Vendor ID issued', state: vendorIdState },
  ];
}

interface Approval {
  icon: string;
  label: string;
  caption: string;
  state: ApprovalState;
}
const TRACK_CAPTION: Record<TrackState, string> = {
  approved: 'Approved',
  in_review: 'In review',
  pending: 'Not started',
  stalled: 'SLA breached',
};
const TRACK_ICON: Record<TrackState, string> = {
  approved: 'check',
  in_review: 'hourglass_empty',
  pending: 'schedule',
  stalled: 'warning',
};
function approvalsFor(r: RecordData): Approval[] {
  const rows: Approval[] = TRACK_ORDER.map((t) => {
    const st = r.tracks[t];
    return {
      icon: TRACK_ICON[st],
      label: t,
      caption: TRACK_CAPTION[st],
      state: st === 'approved' ? 'done' : st === 'stalled' ? 'blocked' : 'current',
    };
  });
  rows.push({
    icon: r.approved ? 'check' : 'lock',
    label: 'Director Signoff',
    caption: r.approved ? 'Approved' : 'Locked until all clear',
    state: r.approved ? 'done' : 'locked',
  });
  return rows;
}

// --- Record view by role (accounts for record state) ----------------------

type AttentionTone = 'amber' | 'green' | 'neutral';

interface RoleAction {
  label: string;
  variant: 'primary' | 'secondary';
  icon?: string;
  disabled?: boolean;
  toQueue?: boolean;
}

interface RoleView {
  attention: { title: string; body: string; tone: AttentionTone };
  actions: RoleAction[];
  canReview: boolean;
}

const ATTENTION_TONE: Record<AttentionTone, { border: string; icon: string; iconName: string }> = {
  amber: { border: 'border-l-status-amber', icon: 'text-status-amber', iconName: 'warning' },
  green: { border: 'border-l-status-green', icon: 'text-status-green', iconName: 'check_circle' },
  neutral: { border: 'border-l-primary', icon: 'text-primary', iconName: 'info' },
};

/** The record through a stakeholder's eyes — depends on both role and record state. */
function recordView(role: AppRole, r: RecordData): RoleView {
  // Approved record: nothing to action; everyone sees a calm "done" state.
  if (r.approved) {
    const isApprover = role === 'director' || role === 'admin';
    const requestorBody = `Approved and active. Vendor ID ${r.vendorId} is ready — use it to raise the PO in ERP.`;
    const genericBody = `Onboarding complete. All three tracks are approved and Vendor ID ${r.vendorId} has been issued for purchase orders.`;
    return {
      attention: {
        title: 'Onboarding complete',
        tone: 'green',
        body: role === 'requestor' ? requestorBody : genericBody,
      },
      actions: isApprover ? [{ label: 'Approval certificate', variant: 'secondary', icon: 'workspace_premium' }] : [],
      canReview: false,
    };
  }

  const financeClear = r.tracks.Finance === 'approved';
  const pendingTracks = TRACK_ORDER.filter((t) => r.tracks[t] !== 'approved');
  const pendingList = pendingTracks.join(' and ').toLowerCase();

  switch (role) {
    case 'requestor':
      return {
        attention: {
          title: 'Your request is in review',
          tone: 'neutral',
          body: `You raised this vendor request. Onboarding is in progress — ${pendingList} still to clear. Once all tracks clear, a Vendor ID is issued here for raising the PO in ERP.`,
        },
        actions: [],
        canReview: false,
      };
    case 'procurement_head':
      return {
        attention: {
          title: 'Onboarding in progress',
          tone: 'neutral',
          body: `${financeClear ? 'Finance has approved. ' : ''}${pendingTracks.join(' and ')} still in review. No procurement action needed until all tracks clear.`,
        },
        actions: [{ label: 'View support tickets', variant: 'secondary', icon: 'support_agent' }],
        canReview: false,
      };
    case 'it_security': {
      const clear = r.tracks['IT/Security'] === 'approved';
      return {
        attention: clear
          ? { title: 'Your track is clear', tone: 'green', body: 'You have signed off the IT/Security track. Nothing is pending from you.' }
          : { title: 'Needs your attention', tone: 'amber', body: 'The IT/Security track is open — review the pending statutory and access-risk documents before clearing.' },
        actions: clear ? [] : [
          { label: 'Request changes', variant: 'secondary' },
          { label: 'Approve IT/Security review', variant: 'primary', icon: 'check' },
        ],
        canReview: !clear,
      };
    }
    case 'finance':
      return {
        attention: financeClear
          ? { title: 'Your track is clear', tone: 'green', body: 'You approved the bank account via NPCI name-match. Nothing is pending on the finance track.' }
          : { title: 'Needs your attention', tone: 'amber', body: 'Bank verification is pending on your track.' },
        actions: financeClear
          ? [{ label: 'View bank verification', variant: 'secondary', icon: 'account_balance' }]
          : [{ label: 'Verify bank account', variant: 'primary', icon: 'account_balance' }],
        canReview: !financeClear,
      };
    case 'legal': {
      const clear = r.tracks.Legal === 'approved';
      const notStarted = r.tracks.Legal === 'pending';
      return {
        attention: clear
          ? { title: 'Your track is clear', tone: 'green', body: 'The signed agreement is filed. Nothing is pending on the legal track.' }
          : {
              title: 'Needs your attention',
              tone: 'amber',
              body: notStarted
                ? 'The legal track has not opened yet — it starts once IT/Security clears.'
                : 'The vendor agreement is out for e-signature. Awaiting the supplier’s signature.',
            },
        actions: clear ? [] : [
          { label: 'Upload signed agreement', variant: 'secondary', icon: 'upload_file' },
          { label: 'Send signature reminder', variant: 'primary', icon: 'send' },
        ],
        canReview: !clear,
      };
    }
    case 'director':
    case 'admin': {
      const ready = allTracksApproved(r);
      return {
        attention: {
          title: ready ? 'Ready for approval' : 'Awaiting all tracks',
          tone: ready ? 'green' : 'neutral',
          body: ready
            ? 'All three tracks are approved. You can grant final vendor approval.'
            : `${financeClear ? 'Finance is approved. ' : ''}${pendingTracks.join(' and ')} still in review. Vendor approval unlocks when all three clear.`,
        },
        actions: [
          { label: 'Reject', variant: 'secondary', toQueue: true },
          { label: 'Approve Vendor', variant: 'primary', disabled: !ready, toQueue: true },
        ],
        canReview: role === 'admin',
      };
    }
    default:
      return { attention: { title: '', body: '', tone: 'neutral' }, actions: [], canReview: false };
  }
}

// --- Regions --------------------------------------------------------------

const NODE_STYLE: Record<WorkflowNodeState, string> = {
  done: 'bg-status-green border-status-green text-on-primary',
  current: 'bg-surface-pure border-primary text-primary',
  blocked: 'bg-status-red border-status-red text-on-primary animate-pulse',
  upcoming: 'bg-surface-pure border-border-strong border-dashed text-text-faint',
};
const NODE_ICON: Record<WorkflowNodeState, string> = {
  done: 'check',
  current: 'hourglass_empty',
  blocked: 'warning',
  upcoming: 'more_horiz',
};
const NODE_CAPTION: Record<WorkflowNodeState, string> = {
  done: 'Done',
  current: 'In progress',
  blocked: 'Blocked',
  upcoming: 'Upcoming',
};
const NODE_CAPTION_CLASS: Record<WorkflowNodeState, string> = {
  done: 'text-status-green',
  current: 'text-primary',
  blocked: 'text-status-red font-semibold',
  upcoming: 'text-text-faint',
};

const TRACK_CHIP: Record<TrackState, string> = {
  approved: 'bg-status-green/10 border-status-green/30 text-on-surface',
  in_review: 'bg-secondary-container border-secondary-container text-primary',
  pending: 'bg-surface-pure border-border-hairline border-dashed text-text-faint',
  stalled: 'bg-error-container/40 border-status-red/40 text-status-red animate-pulse',
};
const TRACK_META: Record<TrackState, { icon: string; iconClass: string; label: string }> = {
  approved: { icon: 'check_circle', iconClass: 'text-status-green', label: 'Approved' },
  in_review: { icon: 'hourglass_empty', iconClass: 'text-primary', label: 'In review' },
  pending: { icon: 'schedule', iconClass: 'text-text-faint', label: 'Not started' },
  stalled: { icon: 'warning', iconClass: 'text-status-red', label: 'SLA breached' },
};

/**
 * The record's full workflow, end to end — one horizontal spine (Request
 * raised → Vendor ID issued) with the Review stage expanded inline into its
 * three parallel tracks, each showing a live SLA clock the moment it stalls.
 * Ported from VendorVault's workflow tracker pattern, adapted to Fastlane's
 * three-parallel-track review model (VendorVault's per-department "skipped"
 * lanes don't apply here — IT/Security, Finance and Legal always run).
 */
function WorkflowTimeline() {
  const record = useRecordData();
  const navigate = useNavigate();
  const { role } = useRole();
  const myTrack = ROLE_DEFS[role].track;
  const stages = workflowStagesFor(record);

  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-x-auto pb-1">
        <div className="flex min-w-[760px]">
          {stages.map((stage, i) => {
            const prevDone = i > 0 && stages[i - 1].state === 'done';
            const node = (
              <div
                className={`relative z-10 w-8 h-8 rounded-full border-2 flex items-center justify-center ${NODE_STYLE[stage.state]} ${
                  stage.to ? 'cursor-pointer' : ''
                }`}
              >
                <Icon name={NODE_ICON[stage.state]} fill={stage.state === 'done' || stage.state === 'blocked'} className="text-[16px]" />
              </div>
            );
            return (
              <div key={stage.key} className="relative flex-1 flex flex-col items-center text-center px-1">
                {i > 0 && (
                  <div
                    className={`absolute top-4 -translate-y-1/2 right-1/2 left-[-50%] h-0.5 ${
                      prevDone ? 'bg-status-green' : 'bg-border-strong'
                    }`}
                  />
                )}
                {stage.to ? (
                  <button
                    type="button"
                    onClick={() => navigate(stage.to!)}
                    aria-label={`Open ${stage.label} — review this onboarding application in the queue`}
                  >
                    {node}
                  </button>
                ) : (
                  node
                )}
                <span className="mt-2 text-metadata font-semibold text-text-near-black">{stage.label}</span>
                <span className={`text-metadata ${NODE_CAPTION_CLASS[stage.state]}`}>{NODE_CAPTION[stage.state]}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* The three review tracks — worked in parallel. The current viewer's track is ringed. */}
      <div className="rounded-lg border border-border-hairline bg-surface-container-low p-3">
        <span className="text-mono-eyebrow text-text-faint uppercase tracking-widest">Review · in parallel</span>
        <div className="mt-2 flex flex-wrap gap-2">
          {TRACK_ORDER.map((label) => {
            const state = record.tracks[label];
            const m = TRACK_META[state];
            const isMine = myTrack === label;
            const blocker = state === 'stalled' ? record.blocker : undefined;
            return (
              <div
                key={label}
                className={`flex items-center gap-1.5 px-3 py-1 border rounded-full text-metadata ${TRACK_CHIP[state]} ${
                  isMine ? 'ring-2 ring-primary/40' : ''
                }`}
              >
                <Icon name={m.icon} className={`text-[14px] ${m.iconClass}`} />
                <span className="font-medium">{label}</span>
                <span className="text-text-faint">·</span>
                {blocker ? (
                  <span className="font-semibold">SLA breached · {formatOverdue(blocker.slaRemainingMinutes)} over</span>
                ) : (
                  <span>{m.label}</span>
                )}
                {isMine && <span className="ml-1 text-mono-eyebrow text-primary uppercase">You</span>}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/**
 * SLA-breach banner — a review track went unanswered past its deadline and was
 * automatically escalated (derived from the track's 'stalled' state in
 * data/records.ts — the `blocker` narrative always tracks a `stalled` track,
 * never appears on its own). Sits above the tabs so it stays visible no matter
 * which tab is open.
 *
 * The static `blocker` fields are the automatic, system-generated escalation.
 * "Reassign" and "Escalate now" below are the manual fallback: they write to
 * the shared escalation log (useOnboarding) so the action is immediately
 * reflected here, in the sidebar timeline, the History tab, and the fleet-wide
 * Escalations queue — not just a local UI flicker.
 */
function BlockedBanner() {
  const record = useRecordData();
  const { role } = useRole();
  const { escalationsFor, escalateNow, reassignBlocker } = useOnboarding();
  const [reassigning, setReassigning] = useState(false);
  const [reassignee, setReassignee] = useState('');
  const [showAllActions, setShowAllActions] = useState(false);

  const b = record.blocker;
  if (!b) return null;

  const actor = `${ROLE_DEFS[role].label} · ${ROLE_DEFS[role].persona}`;
  const log = escalationsFor(record.ref, b.team);
  const latest = log[log.length - 1];
  const currentOwner = latest?.action === 'reassigned' ? latest.detail.replace('Reassigned to ', '') : b.owner;

  // Escalation climbs the chain: L1 (Director) for the first two manual
  // clicks, then jumps straight to L2 (the team's exec) on the third — no
  // point re-escalating to the same L1 person a third time. Once at L2
  // there's nowhere further to go, so the button caps out rather than
  // spamming identical entries forever.
  const escalationCount = log.filter((e) => e.action === 'escalated').length;
  const atCeiling = escalationCount >= 3;
  const nextLevel = escalationLevelFor(b.team, escalationCount);
  const latestEscalationLevel = escalationCount > 0 ? escalationLevelFor(b.team, escalationCount - 1) : undefined;
  const nextAction =
    latest?.action === 'reassigned'
      ? `Awaiting response from ${currentOwner}`
      : latestEscalationLevel
        ? `Awaiting response from ${latestEscalationLevel.name} (${latestEscalationLevel.title})`
        : b.nextAction;
  const alternates = TEAM_MEMBERS[b.team].filter((name) => name !== currentOwner);
  const visibleLog = showAllActions ? log : log.slice(-1);

  return (
    <Card as="section" className="border-status-red/30">
      <div className="flex items-center gap-2 px-5 py-2.5 bg-error-container/30 border-b border-status-red/30 text-status-red">
        <Icon name="warning" fill className="text-[18px]" />
        <span className="text-mono-eyebrow font-bold uppercase tracking-widest">Blocked</span>
      </div>
      <div className="p-5">
        <p className="text-body-base text-on-surface">{b.reason}</p>

        <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-metadata">
          <div className="flex items-center gap-1.5">
            <span className="text-text-faint uppercase">Owner</span>
            <span className="font-semibold text-on-surface">{currentOwner}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-text-faint uppercase">SLA</span>
            <Badge tone="error" icon="warning">
              SLA breached · {formatOverdue(b.slaRemainingMinutes)} over
            </Badge>
          </div>
        </div>

        <div className="mt-3 space-y-1 text-metadata text-on-surface-variant">
          <p>
            <span className="text-text-faint">System action: </span>
            {b.systemAction} · {b.systemActionAt}
          </p>
          {visibleLog.map((entry, i) => (
            <p key={i} className="text-primary">
              <span className="text-text-faint">Manual action: </span>
              {entry.detail} · {entry.actor} · {entry.at}
            </p>
          ))}
          {log.length > 1 && (
            <button
              type="button"
              onClick={() => setShowAllActions((v) => !v)}
              className="text-metadata text-secondary hover:text-primary underline"
            >
              {showAllActions ? 'Show latest action only' : `View ${log.length - 1} earlier action${log.length - 1 === 1 ? '' : 's'}`}
            </button>
          )}
          <p>
            <span className="text-text-faint">Next action: </span>
            {nextAction}
          </p>
        </div>

        {reassigning ? (
          <div className="mt-4 flex flex-wrap items-end gap-2">
            <div className="w-56">
              <SelectField
                id="reassign-owner"
                label="Reassign to"
                value={reassignee || alternates[0]}
                onChange={(e) => setReassignee(e.target.value)}
                options={alternates.map((name) => ({ value: name, label: name }))}
              />
            </div>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                reassignBlocker(record.ref, b.team, actor, reassignee || alternates[0]);
                setReassigning(false);
                setReassignee('');
              }}
            >
              Confirm reassign
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setReassigning(false)}>
              Cancel
            </Button>
          </div>
        ) : (
          <div className="mt-4 flex gap-2">
            <Button variant="secondary" size="sm" onClick={() => setReassigning(true)}>
              Reassign
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={atCeiling}
              title={
                atCeiling
                  ? `Already escalated to the top of the chain — ${nextLevel.name} (${nextLevel.title}) has been notified.`
                  : `Escalates to ${nextLevel.name} (${nextLevel.title}, ${nextLevel.level})`
              }
              className={atCeiling ? 'opacity-50 cursor-not-allowed' : 'text-status-red border-status-red'}
              onClick={() => {
                if (atCeiling) return;
                const level = nextLevel;
                const jumpNote = level.level === 'L2' ? ' — skipped straight to L2 after 3 unanswered attempts' : '';
                escalateNow(
                  record.ref,
                  b.team,
                  actor,
                  `${level.name} (${level.title}, ${level.level})${jumpNote} · notified via email`,
                );
              }}
            >
              {atCeiling ? 'Escalated to top of chain' : 'Escalate now'}
            </Button>
          </div>
        )}
      </div>
    </Card>
  );
}

function RecordHeader() {
  const navigate = useNavigate();
  const { role } = useRole();
  const record = useRecordData();
  const { issuedVendorId } = useOnboarding();
  const view = recordView(role, record);
  const fields = summaryFields(record, role, issuedVendorId(record.ref));
  return (
    <header className="bg-surface-pure border-b border-border-hairline px-gutter py-4 z-20 flex-shrink-0">
      <div className="flex flex-col gap-4 max-w-7xl mx-auto">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3 flex-wrap">
            <nav className="flex items-center gap-2 text-metadata text-on-surface-variant">
              <Link className="hover:text-primary transition-colors" to="/suppliers">
                Suppliers
              </Link>
              <span className="text-secondary">/</span>
            </nav>
            <h2 className="text-display-h1 text-on-surface flex items-center gap-3">
              <span className="tabular-nums text-tabular-mono text-text-faint uppercase">{record.ref}</span>
              {record.name}
            </h2>
            <Badge tone={record.statusTone} className="ml-2">
              <span className="w-1.5 h-1.5 rounded-full bg-current opacity-70" />
              {record.status}
            </Badge>
          </div>

          <div className="flex items-center gap-3">
            {view.actions.length === 0 && <span className="text-metadata text-text-faint italic">View only</span>}
            {view.actions.map((a) => (
              <Button
                key={a.label}
                variant={a.variant}
                icon={a.icon}
                disabled={a.disabled}
                title={a.disabled ? 'Unlocks when all three review tracks are approved' : undefined}
                className={a.disabled ? 'opacity-50 cursor-not-allowed' : ''}
                onClick={() => {
                  if (!a.disabled && a.toQueue) navigate('/queue');
                }}
              >
                {a.label}
              </Button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-x-8 gap-y-2 bg-surface-container-lowest p-3 rounded-lg border border-border-hairline">
          {fields.map((field) => (
            <div key={field.label} className="flex flex-col">
              <span className="text-mono-eyebrow text-text-faint uppercase">{field.label}</span>
              <span className={`text-body-base text-on-surface flex items-center gap-2 ${field.mono ? 'tabular-nums' : ''}`}>
                {field.avatar && <img className="w-5 h-5 rounded-full object-cover" src={field.avatar} alt={field.value} />}
                {field.value}
              </span>
            </div>
          ))}
        </div>

        <WorkflowTimeline />
      </div>
    </header>
  );
}

function LegalContractCard() {
  const record = useRecordData();
  const signed = record.tracks.Legal === 'approved';
  return (
    <Card as="section" className="p-6 flex justify-between items-center gap-4 flex-wrap">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded bg-secondary-container flex items-center justify-center flex-shrink-0">
          <Icon name="gavel" className="text-primary" />
        </div>
        <div>
          <h3 className="text-headline-md text-on-surface">Legal Contract</h3>
          <p className="text-metadata text-on-surface-variant">
            {signed ? 'Signed vendor agreement filed to the contract registry.' : 'Finalize and upload the signed vendor agreement.'}
          </p>
        </div>
      </div>
      <Button variant={signed ? 'secondary' : 'primary'} icon={signed ? 'download' : 'upload_file'}>
        {signed ? 'View Agreement' : 'Upload Contract'}
      </Button>
    </Card>
  );
}

function DocumentsCard() {
  const record = useRecordData();
  return (
    <Card as="section">
      <div className="px-6 py-4 border-b border-border-hairline flex justify-between items-center bg-background">
        <h3 className="text-headline-md text-on-surface">Required Documentation</h3>
        <button className="text-primary text-body-base font-semibold hover:underline flex items-center gap-1">
          <Icon name="upload" className="text-[18px]" />
          Request Refresh
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-border-hairline bg-surface-container-lowest">
              {['Document Type', 'Uploaded', 'Status'].map((h) => (
                <th key={h} className="px-6 py-3 text-metadata text-text-faint uppercase font-semibold">
                  {h}
                </th>
              ))}
              <th className="px-6 py-3 text-metadata text-text-faint uppercase font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="text-body-base text-on-surface">
            {record.documents.map((doc) => (
              <tr
                key={doc.type}
                className="border-b border-border-hairline last:border-0 hover:bg-surface-container-lowest transition-colors"
              >
                <td className="px-6 py-3">
                  <div className="flex items-center gap-3">
                    <Icon name={doc.icon} className="text-secondary" />
                    {doc.type}
                  </div>
                </td>
                <td className="px-6 py-3 tabular-nums text-tabular-mono">{doc.uploaded}</td>
                <td className="px-6 py-3">
                  <Badge tone={DOC_STATUS[doc.status].tone} icon={DOC_STATUS[doc.status].icon}>
                    {doc.status}
                  </Badge>
                </td>
                <td className="px-6 py-3 text-right">
                  <button className="text-primary font-semibold hover:underline">View</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function BankingCard() {
  const { role } = useRole();
  const record = useRecordData();
  const canReveal = canSeeBankDetails(role);
  return (
    <Card as="section" className="p-6 flex flex-col">
      <h3 className="text-headline-md text-on-surface mb-4 flex items-center gap-2">
        <Icon name="account_balance" className="text-primary" />
        Banking Verification
      </h3>
      <div className="space-y-4 flex-1">
        {record.bankFields.map((field) => (
          <div key={field.label} className="flex justify-between items-center py-2 border-b border-border-hairline">
            <span className="text-metadata text-text-faint uppercase">{field.label}</span>
            <span className={`text-on-surface ${field.mono ? 'tabular-nums text-tabular-mono' : 'text-body-base font-semibold'}`}>
              {field.value}
            </span>
          </div>
        ))}
      </div>
      {canReveal ? (
        <Button variant="secondary" fullWidth className="mt-4">
          Reveal Full Details
        </Button>
      ) : (
        <p className="mt-4 flex items-center gap-2 text-metadata text-text-faint">
          <Icon name="lock" className="text-[16px]" />
          Full account details are limited to Finance.
        </p>
      )}
    </Card>
  );
}

function IdentityMatchCard() {
  const record = useRecordData();
  return (
    <Card as="section" className="p-6 flex flex-col justify-center items-center text-center">
      <div className="w-24 h-24 rounded-full border-4 border-status-green flex items-center justify-center mb-4">
        <span className="text-display-h1 text-status-green font-bold tabular-nums">{record.identityMatch}</span>
      </div>
      <h3 className="text-headline-md text-on-surface mb-1">Identity Match Score</h3>
      <p className="text-body-base text-on-surface-variant mb-4">
        PAN and registered legal name match the GST Network and MCA registry.
      </p>
      <a className="text-primary text-body-base hover:underline flex items-center gap-1" href="#">
        View detailed report
        <Icon name="arrow_forward" className="text-[16px]" />
      </a>
    </Card>
  );
}

function StatutoryDocumentsCard() {
  return (
    <Card as="section" className="p-6 flex flex-col md:col-span-2">
      <h3 className="text-headline-md text-on-surface mb-4 flex items-center gap-2">
        <Icon name="policy" className="text-primary" />
        Statutory documents
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {COMPLIANCE_DOCS.map((doc) => (
          <div
            key={doc.label}
            className="p-4 border border-border-hairline rounded-lg bg-surface-container-low flex flex-col items-center text-center"
          >
            <Icon name={doc.icon} className="text-secondary mb-2" />
            <span className="text-metadata text-text-faint uppercase mb-1">{doc.label}</span>
            <button className="text-primary text-body-base font-semibold hover:underline">View Document</button>
          </div>
        ))}
      </div>
    </Card>
  );
}

function AiSummaryCard() {
  const record = useRecordData();
  return (
    <AiCard
      title="Record Summary"
      actions={
        <>
          <button className="text-secondary hover:text-primary transition-colors">
            <Icon name="edit" className="text-[18px]" />
          </button>
          <button className="text-secondary hover:text-error transition-colors">
            <Icon name="close" className="text-[18px]" />
          </button>
        </>
      }
    >
      <p className="text-body-base text-on-surface-variant mb-3 leading-relaxed">{record.aiSummary}</p>
      <button className="text-primary text-metadata font-semibold hover:underline flex items-center gap-1">
        Generate history explanation
        <Icon name="auto_awesome" className="text-[14px]" />
      </button>
    </AiCard>
  );
}

function ApprovalsModule() {
  const record = useRecordData();
  const approvals = approvalsFor(record);
  const stateStyles: Record<ApprovalState, { row: string; badge: string; icon: string; label: string; caption: string }> = {
    done: {
      row: 'bg-surface-pure border-border-hairline',
      badge: 'bg-status-green/10',
      icon: 'text-status-green',
      label: 'text-on-surface',
      caption: 'text-text-faint',
    },
    current: {
      row: 'bg-secondary-container border-secondary-container',
      badge: 'bg-surface-pure border border-secondary-container',
      icon: 'text-primary',
      label: 'text-primary',
      caption: 'text-secondary',
    },
    locked: {
      row: 'bg-surface-container-low border-border-hairline border-dashed opacity-60',
      badge: 'border border-border-strong',
      icon: 'text-secondary',
      label: 'text-on-surface-variant',
      caption: 'text-text-faint',
    },
    blocked: {
      row: 'bg-error-container/20 border-status-red/30',
      badge: 'bg-status-red/10',
      icon: 'text-status-red',
      label: 'text-status-red',
      caption: 'text-status-red',
    },
  };
  return (
    <div>
      <h4 className="text-mono-eyebrow text-text-faint uppercase mb-4 tracking-widest">Approvals Required</h4>
      <div className="space-y-3">
        {approvals.map((approval) => {
          const s = stateStyles[approval.state];
          return (
            <div key={approval.label} className={`flex items-center gap-3 p-3 border rounded-lg ${s.row}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${s.badge}`}>
                <Icon name={approval.icon} className={`text-[18px] ${s.icon}`} />
              </div>
              <div>
                <p className={`text-body-base font-semibold ${s.label}`}>{approval.label}</p>
                <p className={`text-metadata ${s.caption}`}>{approval.caption}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function TimelineModule() {
  const record = useRecordData();
  const { escalations } = useOnboarding();
  // Manual escalation-log entries (newest last-added first) sit ahead of the
  // record's static timeline, so a Reassign/Escalate now action shows up here
  // immediately instead of only living in the BlockedBanner.
  const manual = escalations
    .filter((e) => e.ref === record.ref)
    .slice()
    .reverse()
    .map((e) => ({ time: 'Just now', text: `${e.detail} — ${e.team} track, by ${e.actor}` }));
  const events = [...manual, ...record.timeline];
  return (
    <div>
      <h4 className="text-mono-eyebrow text-text-faint uppercase mb-4 tracking-widest">Recent Activity</h4>
      <div className="relative border-l border-border-hairline ml-3 space-y-6 pb-4">
        {events.map((event, i) => (
          <div key={i} className="relative pl-6">
            <div
              className={`absolute left-[-5px] top-1 w-2.5 h-2.5 rounded-full border-2 border-background ${
                i === 0 ? 'bg-primary' : 'bg-border-strong'
              }`}
            />
            <p className="text-metadata text-text-faint mb-1 tabular-nums">{event.time}</p>
            <p className="text-body-base text-on-surface">{event.text}</p>
          </div>
        ))}
      </div>
      <button className="w-full text-center text-secondary text-metadata hover:text-primary transition-colors py-2 border border-border-hairline rounded-lg bg-surface-pure">
        View full timeline
      </button>
    </div>
  );
}

// --- Tab panels -----------------------------------------------------------

function ProfileDocumentsPanel() {
  return (
    <>
      <LegalContractCard />
      <DocumentsCard />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter">
        <BankingCard />
        <IdentityMatchCard />
        <StatutoryDocumentsCard />
      </div>
    </>
  );
}

function OverviewPanel() {
  const { role } = useRole();
  const record = useRecordData();
  const { issuedVendorId } = useOnboarding();
  const att = recordView(role, record).attention;
  const tone = ATTENTION_TONE[att.tone];
  const fields = summaryFields(record, role, issuedVendorId(record.ref));
  const kpis = overviewKpis(record, role);
  return (
    <>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((k) => (
          <Card key={k.label} className="p-4">
            <div className="text-mono-eyebrow text-text-faint uppercase mb-1">{k.label}</div>
            <div className="text-headline-md text-on-surface">{k.value}</div>
          </Card>
        ))}
      </div>

      <Card className={`p-6 border-l-4 ${tone.border}`}>
        <div className="flex items-start gap-3">
          <Icon name={tone.iconName} fill className={`${tone.icon} mt-0.5`} />
          <div>
            <h3 className="text-headline-md text-on-surface mb-1">{att.title}</h3>
            <p className="text-body-base text-on-surface-variant">{att.body}</p>
          </div>
        </div>
      </Card>

      <Card className="p-6">
        <h3 className="text-headline-md text-on-surface mb-4">Supplier snapshot</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {fields.map((f) => (
            <div key={f.label}>
              <div className="text-mono-eyebrow text-text-faint uppercase mb-1">{f.label}</div>
              <div className={`text-body-base text-on-surface ${f.mono ? 'tabular-nums' : ''}`}>{f.value}</div>
            </div>
          ))}
        </div>
      </Card>
    </>
  );
}

function VerificationPanel() {
  const record = useRecordData();
  return (
    <Card as="section">
      <div className="px-6 py-4 border-b border-border-hairline">
        <h3 className="text-headline-md text-on-surface">Verification checks</h3>
        <p className="text-metadata text-text-faint mt-1">Automated checks run against external sources during onboarding.</p>
      </div>
      <div className="divide-y divide-border-hairline">
        {record.verificationChecks.map((c) => (
          <div key={c.label} className="flex items-center justify-between gap-4 px-6 py-4">
            <div>
              <p className="text-body-base text-on-surface font-medium">{c.label}</p>
              <p className="text-metadata text-text-faint">
                {c.method} · {c.checkedAt}
              </p>
            </div>
            <Badge tone={CHECK_STATUS[c.status].tone} icon={CHECK_STATUS[c.status].icon}>
              {c.status}
            </Badge>
          </div>
        ))}
      </div>
    </Card>
  );
}

/** Any review team (IT/Security / Finance / Legal) can ask the supplier to re-upload
 *  a document. The request is written to the shared store and surfaces on the
 *  supplier's Documents step. */
function ReuploadRequestCard() {
  const { role } = useRole();
  const record = useRecordData();
  const { requestReupload, resolveReupload, reuploadRequests } = useOnboarding();
  const team = ROLE_DEFS[role].track ?? 'IT/Security';
  const [docId, setDocId] = useState(DOC_TYPES[0].id);
  const [reason, setReason] = useState('');

  const pending = reuploadRequests.filter((r) => r.ref === record.ref);

  const submit = () => {
    const label = docLabel(docId);
    requestReupload({
      ref: record.ref,
      docId,
      team,
      reason: reason.trim() || `The ${label} needs to be re-uploaded.`,
      at: 'Just now',
    });
    setReason('');
  };

  return (
    <Card className="p-6 border-l-4 border-l-status-amber">
      <h3 className="text-headline-md text-on-surface mb-1 flex items-center gap-2">
        <Icon name="upload_file" className="text-status-amber" />
        Request document re-upload
      </h3>
      <p className="text-metadata text-text-faint mb-4">
        Flag a document that’s wrong or mismatched — the supplier is asked to re-upload it. Requesting as{' '}
        <span className="font-semibold text-on-surface">{team}</span>.
      </p>

      {pending.length > 0 && (
        <div className="mb-4 space-y-2">
          {pending.map((r) => (
            <div
              key={r.docId}
              className="flex items-start justify-between gap-3 p-3 rounded-lg bg-error-container/40 border border-status-red/30"
            >
              <div>
                <p className="text-body-base text-on-surface font-medium">
                  {docLabel(r.docId)}
                  <span className="ml-2 text-mono-eyebrow text-status-red uppercase">Re-upload requested</span>
                </p>
                <p className="text-metadata text-on-surface-variant">
                  {r.reason} · {r.team} · {r.at}
                </p>
              </div>
              <button
                onClick={() => resolveReupload(r.ref, r.docId)}
                className="text-metadata font-semibold text-secondary hover:text-status-red shrink-0"
              >
                Cancel
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-col gap-3">
        <SelectField
          id="reupload-doc"
          label="Document"
          value={docId}
          onChange={(e) => setDocId(e.target.value)}
          options={DOC_TYPES.map((d) => ({ value: d.id, label: d.label }))}
        />
        <TextAreaField
          id="reupload-reason"
          label="Reason (shown to the supplier)"
          rows={2}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="e.g. The scan is blurry / the address doesn't match the GST record."
        />
        <div>
          <Button variant="secondary" icon="send" className="text-status-amber border-status-amber" onClick={submit}>
            Request re-upload
          </Button>
        </div>
      </div>
    </Card>
  );
}

/** Final Decision: Legal sends the drafted vendor agreement to the supplier for
 *  signature. Once the supplier e-signs, ERP issues the Vendor ID (shown here). */
function ContractActionCard() {
  const { role } = useRole();
  const record = useRecordData();
  const { getContract, sendContract } = useOnboarding();
  const contract = getContract(record.ref);
  // Legal owns the agreement; the director/admin can also issue it.
  const canSend = role === 'legal' || role === 'director' || role === 'admin';
  const reviewer = ROLE_DEFS[role].persona;

  return (
    <Card className="p-6 border-l-4 border-l-primary-container">
      <h3 className="text-headline-md text-on-surface mb-1 flex items-center gap-2">
        <Icon name="draw" className="text-primary" />
        Vendor agreement
      </h3>
      {!contract && (
        <>
          <p className="text-metadata text-text-faint mb-4">
            When reviews are clearing, Legal sends the drafted agreement to the supplier’s signatory for e-signature.
          </p>
          {canSend ? (
            <Button variant="secondary" icon="send" onClick={() => sendContract(record.ref, `Legal · ${reviewer}`)}>
              Send agreement for signature
            </Button>
          ) : (
            <p className="text-metadata text-text-faint">Legal issues the agreement at Final Decision.</p>
          )}
        </>
      )}
      {contract?.status === 'awaiting_signature' && (
        <div className="flex items-start gap-2 p-3 rounded-lg bg-secondary-container/50 border border-secondary-container">
          <Icon name="hourglass_empty" className="text-primary mt-0.5" />
          <p className="text-body-base text-on-surface-variant">
            Sent for signature{contract.sentBy ? ` by ${contract.sentBy}` : ''} · {contract.sentAt}. Awaiting the
            supplier’s signatory.
          </p>
        </div>
      )}
      {contract?.status === 'signed' && (
        <div className="flex items-start gap-2 p-3 rounded-lg bg-status-green/10 border border-status-green/30">
          <Icon name="check_circle" fill className="text-status-green mt-0.5" />
          <p className="text-body-base text-on-surface-variant">
            Signed by {contract.signedBy} · {contract.signedAt}. ERP issued Vendor ID{' '}
            <span className="font-semibold text-status-green tabular-nums">{contract.vendorId}</span>.
          </p>
        </div>
      )}
    </Card>
  );
}

function ReviewsPanel() {
  const { role } = useRole();
  const record = useRecordData();
  const view = recordView(role, record);
  const myTrack = ROLE_DEFS[role].track;
  const roleLabel = ROLE_DEFS[role].label;
  return (
    <>
      <Card as="section">
        <div className="px-6 py-4 border-b border-border-hairline">
          <h3 className="text-headline-md text-on-surface">Review decisions</h3>
          <p className="text-metadata text-text-faint mt-1">Sign-off from each reviewing team — worked in parallel.</p>
        </div>
        <div className="divide-y divide-border-hairline">
          {record.reviewNotes.map((r) => {
            const isMine = myTrack === r.team;
            return (
              <div key={r.team} className={`px-6 py-4 ${isMine ? 'bg-secondary-container/40' : ''}`}>
                <div className="flex items-center justify-between gap-3 mb-1">
                  <span className="text-body-base font-semibold text-on-surface flex items-center gap-2">
                    {r.team} · <span className="font-normal text-on-surface-variant">{r.reviewer}</span>
                    {isMine && <span className="text-mono-eyebrow text-primary uppercase">Your track</span>}
                  </span>
                  <Badge tone={DECISION_TONE[r.decision]}>{r.decision}</Badge>
                </div>
                <p className="text-body-base text-on-surface-variant">{r.note}</p>
                <p className="text-metadata text-text-faint mt-1 tabular-nums">{r.at}</p>
              </div>
            );
          })}
        </div>
      </Card>

      {view.canReview ? (
        <Card className="p-6">
          <h3 className="text-headline-md text-on-surface mb-1">Add a review note</h3>
          <p className="text-metadata text-text-faint mb-3">
            Recording as <span className="font-semibold text-on-surface">{roleLabel}</span>
            {myTrack ? ` · ${myTrack} track` : ''}
          </p>
          <TextAreaField label="Notes" id="review-note" rows={3} placeholder="Record your decision rationale..." />
          <div className="flex flex-wrap gap-2 mt-4">
            <Button variant="primary">Approve{myTrack ? ` ${myTrack.toLowerCase()}` : ''}</Button>
            <Button variant="secondary" className="text-status-amber border-status-amber">
              Approve w/ conditions
            </Button>
            <Button variant="secondary" className="text-status-red border-status-red">
              Block
            </Button>
          </div>
        </Card>
      ) : null}

      {view.canReview && !record.approved && <ReuploadRequestCard />}
      {view.canReview && !record.approved && <ContractActionCard />}

      {!view.canReview && (
        <Card className="p-6 flex items-start gap-3">
          <Icon name="workspace_premium" className="text-primary mt-0.5" />
          <div>
            <h3 className="text-headline-md text-on-surface mb-1">{record.approved ? 'Onboarding approved' : 'Final sign-off'}</h3>
            <p className="text-body-base text-on-surface-variant">
              {record.approved
                ? `This vendor is approved and active. Vendor ID ${record.vendorId} has been issued for purchase orders.`
                : `As ${roleLabel}, you don’t review an individual track — you approve the vendor once IT/Security, Finance and Legal are all green. Use Approve Vendor in the header; it unlocks when every track is cleared.`}
            </p>
          </div>
        </Card>
      )}
    </>
  );
}

const TEAM_TONE: Record<TrackLabel, BadgeTone> = {
  'IT/Security': 'info',
  Finance: 'success',
  Legal: 'warning',
};

function CommunicationsPanel() {
  const record = useRecordData();
  return (
    <Card as="section" className="flex flex-col">
      <div className="px-6 py-4 border-b border-border-hairline">
        <h3 className="text-headline-md text-on-surface">Internal notes</h3>
        <p className="text-metadata text-text-faint mt-1">
          Staff-only discussion between the reviewing teams. The supplier can’t see this.
        </p>
      </div>

      {/* Vendor communication is handled elsewhere — the ticketing system. */}
      <div className="mx-6 mt-4 rounded-lg bg-surface-container-low border border-border-hairline p-3 flex items-start gap-2.5">
        <Icon name="lock" className="text-outline text-[18px] mt-0.5 shrink-0" />
        <p className="text-metadata text-on-surface-variant">
          Internal only. To communicate with the supplier, use the <strong>Support</strong> tab — all vendor
          communication runs through the ticketing system.
        </p>
      </div>

      <div className="p-6 space-y-4">
        {record.messages.map((m, i) => (
          <div key={i} className="rounded-lg p-4 bg-surface-container-low border border-border-hairline">
            <div className="flex items-center justify-between gap-4 mb-1">
              <span className="flex items-center gap-2">
                <Badge tone={TEAM_TONE[m.team]}>{m.team}</Badge>
                <span className="text-metadata font-semibold text-on-surface">{m.name}</span>
              </span>
              <span className="text-metadata text-text-faint tabular-nums">{m.at}</span>
            </div>
            <p className="text-body-base text-on-surface">{m.body}</p>
          </div>
        ))}
      </div>

      <div className="px-6 pb-6">
        <TextAreaField label="Add an internal note" id="comm-reply" rows={2} placeholder="Note for the other reviewers (not visible to the supplier)…" />
        <div className="flex justify-end mt-3">
          <Button variant="primary" icon="send">
            Post note
          </Button>
        </div>
      </div>
    </Card>
  );
}

function SupportPanel() {
  const record = useRecordData();
  return (
    <Card as="section">
      <div className="px-6 py-4 border-b border-border-hairline">
        <h3 className="text-headline-md text-on-surface">Support tickets</h3>
        <p className="text-metadata text-text-faint mt-1">
          All communication with the supplier runs through here — tickets they raise, and how we respond.
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-border-hairline bg-surface-container-lowest">
              {['Ticket', 'Subject', 'Status', 'Updated'].map((h) => (
                <th key={h} className="px-6 py-3 text-metadata text-text-faint uppercase font-semibold">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="text-body-base text-on-surface">
            {record.supportTickets.map((t) => (
              <tr
                key={t.id}
                className="border-b border-border-hairline last:border-0 hover:bg-surface-container-lowest transition-colors"
              >
                <td className="px-6 py-3 tabular-nums text-tabular-mono text-primary">{t.id}</td>
                <td className="px-6 py-3">{t.subject}</td>
                <td className="px-6 py-3">
                  <Badge tone={TICKET_TONE[t.status]}>{t.status}</Badge>
                </td>
                <td className="px-6 py-3 tabular-nums text-text-faint">{t.updated}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function EvidencePanel() {
  const record = useRecordData();
  return (
    <Card as="section">
      <div className="px-6 py-4 border-b border-border-hairline">
        <h3 className="text-headline-md text-on-surface">Evidence</h3>
        <p className="text-metadata text-text-faint mt-1">Reports and artifacts collected during verification.</p>
      </div>
      <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
        {record.evidence.map((e) => (
          <div
            key={e.label}
            className="flex items-start gap-3 p-4 border border-border-hairline rounded-lg bg-surface-container-low"
          >
            <div className="w-10 h-10 rounded bg-surface-pure border border-border-hairline flex items-center justify-center flex-shrink-0">
              <Icon name={e.icon} className="text-secondary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-body-base font-medium text-on-surface truncate">{e.label}</p>
              <p className="text-metadata text-text-faint">
                {e.kind} · {e.source} · {e.date}
              </p>
              <button className="text-primary text-metadata font-semibold hover:underline mt-1">View</button>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

function HistoryPanel() {
  const record = useRecordData();
  const { escalations } = useOnboarding();
  const manual = escalations
    .filter((e) => e.ref === record.ref)
    .slice()
    .reverse()
    .map((e) => ({ at: 'Just now', actor: e.actor, event: `${e.detail} — ${e.team} track` }));
  const history = [...manual, ...record.history];
  return (
    <Card as="section" className="p-6">
      <h3 className="text-headline-md text-on-surface mb-6">Full history</h3>
      <div className="relative border-l border-border-hairline ml-3 space-y-6">
        {history.map((h, i) => (
          <div key={i} className="relative pl-6">
            <div
              className={`absolute left-[-5px] top-1.5 w-2.5 h-2.5 rounded-full border-2 border-background ${
                i === 0 ? 'bg-primary' : 'bg-border-strong'
              }`}
            />
            <p className="text-metadata text-text-faint tabular-nums">{h.at}</p>
            <p className="text-body-base text-on-surface">{h.event}</p>
            <p className="text-metadata text-secondary">by {h.actor}</p>
          </div>
        ))}
      </div>
    </Card>
  );
}

/** Maps the active tab to its panel. */
function TabPanel({ tab }: { tab: string }) {
  switch (tab) {
    case 'Overview':
      return <OverviewPanel />;
    case 'Profile & documents':
      return <ProfileDocumentsPanel />;
    case 'Verification':
      return <VerificationPanel />;
    case 'Reviews':
      return <ReviewsPanel />;
    case 'Internal notes':
      return <CommunicationsPanel />;
    case 'Support':
      return <SupportPanel />;
    case 'Evidence':
      return <EvidencePanel />;
    case 'History':
      return <HistoryPanel />;
    default:
      return <OverviewPanel />;
  }
}

// --- Screen ---------------------------------------------------------------

export default function RecordDetailCompliance() {
  const { role } = useRole();
  const { ref } = useParams();
  const record = (ref && RECORDS[ref]) || DEFAULT_RECORD;

  const [activeTab, setActiveTab] = useState('Overview');
  const visibleTabs = TABS.filter((t) => canSeeTab(role, t));
  const currentTab = visibleTabs.includes(activeTab) ? activeTab : visibleTabs[0];

  return (
    <RecordContext.Provider value={record}>
      <AppShell activeNav="Suppliers" gate={false}>
        <RecordHeader />

        {record.blocker && (
          <div className="px-gutter pt-4 max-w-7xl mx-auto w-full">
            <BlockedBanner />
          </div>
        )}

        <div className="flex-1 flex flex-col lg:flex-row">
          <div className="flex-1 flex flex-col min-w-0 bg-background">
            <nav className="flex px-gutter border-b border-border-hairline bg-surface-pure flex-shrink-0 overflow-x-auto">
              {visibleTabs.map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-4 py-3 text-body-base whitespace-nowrap transition-colors ${
                    currentTab === tab
                      ? 'text-primary border-b-2 border-primary font-semibold'
                      : 'text-secondary hover:text-primary'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </nav>

            <div className="flex-1 p-gutter">
              <div className="max-w-4xl mx-auto space-y-gutter">
                <TabPanel tab={currentTab} />
              </div>
            </div>
          </div>

          <aside className="w-full lg:w-96 bg-background border-t lg:border-t-0 lg:border-l border-border-hairline flex-shrink-0">
            <div className="p-6 space-y-8">
              <AiSummaryCard />
              <ApprovalsModule />
              <TimelineModule />
            </div>
          </aside>
        </div>
      </AppShell>
    </RecordContext.Provider>
  );
}
