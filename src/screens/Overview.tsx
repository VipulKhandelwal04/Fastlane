import { useNavigate } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { Card } from '../components/Card';
import { Badge, type BadgeTone } from '../components/Badge';
import { AiCard } from '../components/AiCard';
import { AppShell } from '../components/shells/AppShell';
import { useRole, ROLE_DEFS, type AppRole } from '../data/roles';
import { PRODUCT_REQUESTS } from '../data/requests';
import { useOnboarding } from '../data/onboardingProgress';
import { docLabel } from '../data/documents';
import { RECORDS, TRACK_ORDER, type TrackState } from '../data/records';
import { LIVE_INVITATIONS } from '../data/invitations';
import { INTEGRATIONS } from './Integrations';
import { REJECTED_COUNT } from './WebhookLog';
import { POLICY_DECISIONS } from './Configuration';

/**
 * Overview — the internal dashboard, scoped to the signed-in stakeholder.
 * "What needs you today" changes by role: each stakeholder sees the work assigned
 * to them, the outcome they're waiting on, and role-appropriate panels. The
 * requestor, notably, sees their own requests and the Vendor ID they need to
 * raise a PO downstream. (app-shell + AI "your day" summary + KPI tiles + panels).
 */

// --- Types ----------------------------------------------------------------

type StatTone = 'faint' | 'success' | 'warning';

interface Stat {
  label: string;
  value: string;
  caption: string;
  captionTone: StatTone;
}

interface DayItem {
  node: React.ReactNode;
  source: string;
}

interface Exception {
  id: string;
  issue: string;
  status: string;
  statusTone: BadgeTone;
  statusIcon: string;
}

interface RequestRow {
  ref: string;
  scope: string;
  status: string;
  statusTone: BadgeTone;
  vendorId: string | null;
  /** Application ref used to open the record detail — null until onboarding starts. */
  recordRef: string | null;
}

type MainPanel = 'requests' | 'exceptions';

/** The second card in the 'exceptions' panel — defaults to the (currently
 *  always-empty) Expiring Invitations placeholder. Roles with a live,
 *  VendorVault-derived rollup of their own swap it in here instead. */
type ExtraCard = 'blockedByTrack' | 'awaitingSignature' | 'approvalQueue';

/** Full-width rows below the main panel, in order — for content too specific
 *  to a single role to fight over the shared second-card slot above. */
type ExtraRow = 'expiringDocs' | 'expiringInvitations' | 'ownRequests' | 'platformHealth' | 'workflowHealth';

interface RoleOverview {
  dayItems: DayItem[];
  rationale: string;
  stats: Stat[];
  panel: MainPanel;
  extraCard?: ExtraCard;
  extraRows?: ExtraRow[];
}

// Live, record-derived figures — computed once from the shared RECORDS
// dataset (src/data/records.ts) so Overview's stats can never drift from what
// Reviewer Panel and the record detail screen are showing for the same data.
const AWAITING_SIGNATURE = Object.values(RECORDS).filter((r) => r.agreement.status === 'Awaiting signature');

/** Fully cleared on every track but not yet approved — the Director's actual
 *  action queue. Adapted from VendorVault's DepartmentOverview "Pending
 *  tasks" pattern (no matching role in VV to port literally, since a
 *  supplier there activates the moment all tracks clear with no separate
 *  human sign-off step). */
const READY_FOR_APPROVAL = Object.values(RECORDS).filter(
  (r) => !r.approved && TRACK_ORDER.every((t) => r.tracks[t] === 'approved'),
);

/** VendorVault's DocsExpiring bucketing (Expired / ≤14 days / ≤60 days),
 *  applied to every renewable artifact Fastlane's record model tracks: the
 *  signed vendor agreement (Legal) and the ISO 27001 / DPDP DPA / security
 *  questionnaire set (IT/Security) — anything else (GST, PAN, incorporation)
 *  doesn't carry a validity window, so it never appears here. `null` = not
 *  expiring soon. */
type ExpiryBucket = 'Expired' | '≤14 days' | '≤60 days';
function expiryBucket(days: number): ExpiryBucket | null {
  if (days < 0) return 'Expired';
  if (days <= 14) return '≤14 days';
  if (days <= 60) return '≤60 days';
  return null;
}

interface ExpiringItem {
  ref: string;
  name: string;
  /** What's expiring — the vendor agreement, or which security document. */
  kind: string;
  expiresOn: string;
  days: number;
  bucket: ExpiryBucket;
}

const EXPIRING_SOON: ExpiringItem[] = Object.values(RECORDS)
  .flatMap((r): ExpiringItem[] => {
    const items: ExpiringItem[] = [];
    if (r.agreement.status === 'Signed' && r.agreement.expiresInDays !== undefined) {
      const bucket = expiryBucket(r.agreement.expiresInDays);
      if (bucket) {
        items.push({ ref: r.ref, name: r.name, kind: 'Vendor agreement', expiresOn: r.agreement.expiresOn as string, days: r.agreement.expiresInDays, bucket });
      }
    }
    for (const doc of r.securityReview.documents) {
      if (doc.expiresInDays === undefined) continue;
      const bucket = expiryBucket(doc.expiresInDays);
      if (!bucket) continue;
      items.push({ ref: r.ref, name: r.name, kind: docLabel(doc.docId), expiresOn: doc.expiresOn as string, days: doc.expiresInDays, bucket });
    }
    return items;
  })
  .sort((a, b) => a.days - b.days);
const NEAREST_EXPIRY = EXPIRING_SOON.length ? EXPIRING_SOON[0].days : null;

// --- Role-scoped content (would come from your API layer) -----------------

// The requestor's own requests — derived from the shared source so the Overview
// summary and the full My Requests screen never disagree. Compact view = the two
// most recent; the card links to the full list.
const MY_REQUESTS: RequestRow[] = PRODUCT_REQUESTS.slice(0, 2).map((r) => ({
  ref: r.ref,
  scope: `${r.preferredVendor} · ${r.category}`,
  status: r.status,
  statusTone: r.statusTone,
  vendorId: r.vendorId,
  recordRef: r.recordRef,
}));

const link = (text: string) => (
  <a className="text-primary hover:underline" href="#">
    {text}
  </a>
);

const OVERVIEW_BY_ROLE: Record<AppRole, RoleOverview> = {
  requestor: {
    dayItems: [
      {
        node: (
          <>
            Your request <span className="font-semibold text-text-near-black">PR-8924</span> for {link('Contoso Heavy Industries')} is
            in supplier onboarding. The <span className="font-semibold text-text-near-black">Vendor ID</span> is issued on
            approval — you’ll use it to raise the PO in ERP.
          </>
        ),
        source: 'My Requests',
      },
      {
        node: (
          <>
            <span className="font-semibold text-text-near-black">PR-8710</span> (TechNova) is approved — Vendor ID{' '}
            <span className="font-semibold text-text-near-black">V-100482</span> is ready for PO creation.
          </>
        ),
        source: 'My Requests',
      },
    ],
    rationale: 'You see only the requests you raised. Vendor IDs appear once onboarding is fully approved.',
    stats: [
      { label: 'My Requests', value: '4', caption: 'Last 90 days', captionTone: 'faint' },
      { label: 'Approved', value: '1', caption: 'Vendor ID issued', captionTone: 'success' },
      { label: 'In Progress', value: '2', caption: 'With Sourcing / onboarding', captionTone: 'warning' },
      { label: 'Awaiting Pickup', value: '1', caption: 'Not yet actioned', captionTone: 'faint' },
    ],
    panel: 'requests',
  },
  procurement_head: {
    dayItems: [
      {
        node: (
          <>
            <span className="font-semibold text-text-near-black">3 invitations</span> are awaiting supplier response.{' '}
            {link('Contoso Heavy Industries')} is mid-onboarding — finance cleared, IT/Security and legal still open.
          </>
        ),
        source: 'Invitations',
      },
      {
        node: (
          <>
            <span className="font-semibold text-text-near-black">1 vendor request</span> (VR-8924) is approved and awaiting
            an invitation to be sent.
          </>
        ),
        source: 'Vendor Requests',
      },
    ],
    rationale: 'Scoped to procurement: open requests, invitations and suppliers you own end to end.',
    stats: [
      { label: 'Open Requests', value: '4', caption: '1 needs invite', captionTone: 'warning' },
      { label: 'Invitations Sent', value: '12', caption: '3 awaiting reply', captionTone: 'faint' },
      { label: 'In Onboarding', value: '3', caption: 'Across all tracks', captionTone: 'faint' },
      { label: 'Active Suppliers', value: '28', caption: 'Registry total', captionTone: 'success' },
    ],
    panel: 'exceptions',
    extraCard: 'blockedByTrack',
    extraRows: ['expiringInvitations', 'ownRequests'],
  },
  it_security: {
    dayItems: [
      {
        node: (
          <>
            <span className="font-semibold text-text-near-black">1 record on your IT/Security track:</span>{' '}
            {link('Contoso Heavy Industries')} — the incorporation document is awaiting your review.
          </>
        ),
        source: 'IT/Security Queue',
      },
      {
        node: (
          <>
            <span className="font-semibold text-text-near-black">APP-2024-08924</span> has an incorporation document
            re-upload outstanding with the supplier before it can clear.
          </>
        ),
        source: 'Onboarding Exceptions',
      },
      {
        node: (
          <>
            {link('Contoso Heavy Industries')}’s <span className="font-semibold text-text-near-black">ISO/IEC 27001 certificate expired</span>{' '}
            6 days ago — renewal needed before their security/data-access sign-off can clear.
          </>
        ),
        source: 'Expiring Soon',
      },
    ],
    rationale: 'Scoped to the IT/Security track — statutory registration, document checks, and system-access risk.',
    stats: [
      { label: 'My Queue', value: '5', caption: '3 pending review', captionTone: 'faint' },
      { label: 'Pending Review', value: '3', caption: '1 over SLA', captionTone: 'warning' },
      { label: 'Escalations', value: '1', caption: 'Needs attention', captionTone: 'warning' },
      { label: 'Cleared Today', value: '2', caption: 'On track', captionTone: 'success' },
    ],
    panel: 'exceptions',
    extraRows: ['expiringDocs'],
  },
  finance: {
    dayItems: [
      {
        node: (
          <>
            <span className="font-semibold text-text-near-black">No bank verifications pending.</span> You cleared{' '}
            {link('Contoso Heavy Industries')} via NPCI name-match on Oct 24.
          </>
        ),
        source: 'Finance Queue',
      },
      {
        node: (
          <>
            <span className="font-semibold text-text-near-black">2 accounts</span> are queued for verification from
            today’s new applications.
          </>
        ),
        source: 'Bank Verification',
      },
    ],
    rationale: 'Scoped to the finance track — bank account verification only.',
    stats: [
      { label: 'Checks Queued', value: '2', caption: 'From new applications', captionTone: 'faint' },
      { label: 'Verified (7d)', value: '9', caption: 'NPCI name-match', captionTone: 'success' },
      { label: 'Failed', value: '0', caption: 'None to reopen', captionTone: 'success' },
      { label: 'Avg. Turnaround', value: '4h', caption: 'Within SLA', captionTone: 'faint' },
    ],
    panel: 'exceptions',
  },
  legal: {
    dayItems: [
      {
        node: (
          <>
            <span className="font-semibold text-text-near-black">1 agreement out for e-signature:</span>{' '}
            {link('Contoso Heavy Industries')} — awaiting the supplier’s signature.
          </>
        ),
        source: 'Legal Queue',
      },
      {
        node: (
          <>
            <span className="font-semibold text-text-near-black">2 more agreements</span> will move to drafting once
            their IT/Security track clears — none are ready yet.
          </>
        ),
        source: 'Agreements',
      },
    ],
    rationale: 'Scoped to the legal track — vendor agreements and e-signature.',
    stats: [
      {
        label: 'Out for Signature',
        value: String(AWAITING_SIGNATURE.length),
        caption: AWAITING_SIGNATURE.length ? 'Awaiting supplier' : 'None outstanding',
        captionTone: AWAITING_SIGNATURE.length ? 'warning' : 'success',
      },
      { label: 'To Draft', value: '2', caption: 'IT/Security cleared', captionTone: 'faint' },
      { label: 'Signed (7d)', value: '5', caption: 'Completed', captionTone: 'success' },
      {
        label: 'Expiring Soon',
        value: String(EXPIRING_SOON.length),
        caption:
          NEAREST_EXPIRY === null ? 'None' : NEAREST_EXPIRY < 0 ? `${-NEAREST_EXPIRY}d overdue` : `Nearest in ${NEAREST_EXPIRY}d`,
        captionTone: EXPIRING_SOON.length ? 'warning' : 'faint',
      },
    ],
    panel: 'exceptions',
    extraCard: 'awaitingSignature',
    extraRows: ['expiringDocs'],
  },
  director: {
    dayItems: [
      {
        node: (
          <>
            <span className="font-semibold text-text-near-black">0 vendors ready for final approval.</span>{' '}
            {link('Contoso Heavy Industries')} is 1 track short — IT/Security and legal still open.
          </>
        ),
        source: 'Approvals',
      },
      {
        node: (
          <>
            <span className="font-semibold text-text-near-black">2 records</span> have exceptions that may need a director
            override.
          </>
        ),
        source: 'Onboarding Exceptions',
      },
    ],
    rationale: 'Full oversight — you see every track; final approval unlocks when all three clear.',
    stats: [
      {
        label: 'Awaiting Approval',
        value: String(READY_FOR_APPROVAL.length),
        caption: READY_FOR_APPROVAL.length ? 'Ready for your sign-off' : 'None ready yet',
        captionTone: READY_FOR_APPROVAL.length ? 'warning' : 'faint',
      },
      { label: 'Approved (30d)', value: '6', caption: 'Vendor IDs issued', captionTone: 'success' },
      { label: 'Exceptions', value: '2', caption: 'May need override', captionTone: 'warning' },
      { label: 'Active Suppliers', value: '28', caption: 'Registry total', captionTone: 'faint' },
    ],
    panel: 'exceptions',
    extraCard: 'approvalQueue',
  },
  admin: {
    dayItems: [
      {
        node: (
          <>
            <span className="font-semibold text-text-near-black">All systems nominal.</span> 3 applications are moving
            through review; {link('Contoso Heavy Industries')} is the oldest in-stage.
          </>
        ),
        source: 'System',
      },
      {
        node: (
          <>
            <span className="font-semibold text-text-near-black">2 onboarding exceptions</span> are open across the
            platform.
          </>
        ),
        source: 'Onboarding Exceptions',
      },
    ],
    rationale: 'Full platform access — every section, every record, every track.',
    stats: [
      { label: 'Pending Reviews', value: '12', caption: '4 high priority', captionTone: 'faint' },
      { label: 'Docs to Verify', value: '5', caption: 'Across 3 suppliers', captionTone: 'faint' },
      { label: 'New Suppliers', value: '8', caption: 'Awaiting onboarding', captionTone: 'faint' },
      { label: 'System Alerts', value: '0', caption: 'All systems nominal', captionTone: 'success' },
    ],
    panel: 'exceptions',
    extraRows: ['platformHealth', 'workflowHealth'],
  },
};

// --- Regions --------------------------------------------------------------

function DayCard({ items, rationale }: { items: DayItem[]; rationale: string }) {
  return (
    <AiCard
      title="Your day"
      actions={
        <button aria-label="Dismiss AI summary" className="text-text-faint hover:text-on-surface transition-colors">
          <Icon name="close" className="text-[18px]" />
        </button>
      }
    >
      <ul className="space-y-3 text-body-base text-on-surface">
        {items.map((item, i) => (
          <li key={i}>
            {item.node}
            <div className="text-metadata text-text-faint mt-0.5">Source: {item.source}</div>
          </li>
        ))}
      </ul>
      <div className="text-metadata text-text-faint mt-4 pt-3 border-t border-border-hairline">{rationale}</div>
    </AiCard>
  );
}

const STAT_CAPTION_CLASS: Record<StatTone, string> = {
  success: 'text-status-green',
  warning: 'text-status-amber',
  faint: 'text-text-faint',
};

function StatTile({ stat }: { stat: Stat }) {
  return (
    <Card className="p-5">
      <div className="text-mono-eyebrow text-text-faint uppercase mb-2">{stat.label}</div>
      <div className="tabular-nums text-display-h1 text-text-near-black">{stat.value}</div>
      <div className={`text-metadata mt-1 ${STAT_CAPTION_CLASS[stat.captionTone]}`}>{stat.caption}</div>
    </Card>
  );
}

/** Requestor's own requests, with the Vendor ID used to raise POs in ERP. */
function MyRequestsCard() {
  const navigate = useNavigate();
  return (
    <Card as="section" className="flex flex-col lg:col-span-2">
      <div className="p-5 border-b border-border-hairline">
        <h3 className="text-headline-md text-text-near-black">My requests</h3>
        <p className="text-metadata text-text-faint mt-1">
          Track approval and pick up the Vendor ID to raise a purchase order in ERP.
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-border-hairline bg-surface-container-low">
              {['Request', 'Scope', 'Status', 'Vendor ID (ERP)'].map((h) => (
                <th key={h} className="px-5 py-3 text-mono-eyebrow text-text-faint uppercase font-semibold">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="text-body-base text-on-surface">
            {MY_REQUESTS.map((row) => (
              <tr
                key={row.ref}
                onClick={() => navigate(row.recordRef ? `/record-compliance/${row.recordRef}` : '/my-requests')}
                className="border-b border-border-hairline last:border-0 hover:bg-surface-container-lowest transition-colors cursor-pointer group"
              >
                <td className="px-5 py-3 tabular-nums text-text-faint group-hover:text-primary">{row.ref}</td>
                <td className="px-5 py-3">{row.scope}</td>
                <td className="px-5 py-3">
                  <Badge tone={row.statusTone}>{row.status}</Badge>
                </td>
                <td className="px-5 py-3">
                  {row.vendorId ? (
                    <span className="tabular-nums text-tabular-mono text-status-green font-semibold">{row.vendorId}</span>
                  ) : (
                    <span className="text-metadata text-text-faint">Issued on approval</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button
        onClick={() => navigate('/my-requests')}
        className="px-5 py-3 border-t border-border-hairline text-metadata font-semibold text-primary hover:underline flex items-center gap-1 justify-center"
      >
        View all {PRODUCT_REQUESTS.length} requests
        <Icon name="arrow_forward" className="text-[16px]" />
      </button>
    </Card>
  );
}

function ExceptionsCard() {
  const navigate = useNavigate();
  const { reuploadRequests } = useOnboarding();
  // Derived from the live re-upload requests raised on records, so an exception
  // here always corresponds to an actual document flagged on that vendor's record.
  const rows: Exception[] = reuploadRequests.map((r) => ({
    id: r.ref,
    issue: `${docLabel(r.docId)} needs re-upload (${r.team})`,
    status: 'Pending',
    statusTone: 'warning',
    statusIcon: 'schedule',
  }));

  return (
    <Card as="section" className="flex flex-col">
      <div className="p-5 border-b border-border-hairline">
        <h3 className="text-headline-md text-text-near-black">Recent Exceptions</h3>
        <p className="text-metadata text-text-faint mt-1">Items requiring manual review outside automated flows.</p>
      </div>
      {rows.length === 0 ? (
        <div className="p-8 flex-1 flex flex-col items-center justify-center text-center">
          <Icon name="check_circle" className="text-text-faint text-3xl mb-2" />
          <p className="text-body-base text-text-near-black font-semibold">No open exceptions</p>
          <p className="text-metadata text-text-faint mt-1">Flagged documents appear here when a review team requests a re-upload.</p>
        </div>
      ) : (
        <div className="overflow-x-auto flex-1">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border-hairline bg-surface-container-low">
                {['ID', 'Issue', 'Status'].map((h) => (
                  <th key={h} className="px-5 py-3 text-mono-eyebrow text-text-faint uppercase font-semibold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="text-body-base text-on-surface">
              {rows.map((row) => (
                <tr
                  key={`${row.id}-${row.issue}`}
                  onClick={() => navigate(`/record-compliance/${row.id}`)}
                  className="border-b border-border-hairline last:border-0 hover:bg-surface-container-lowest transition-colors cursor-pointer group"
                >
                  <td className="px-5 py-3 tabular-nums text-text-faint group-hover:text-primary">{row.id}</td>
                  <td className="px-5 py-3">{row.issue}</td>
                  <td className="px-5 py-3">
                    <Badge tone={row.statusTone} icon={row.statusIcon}>
                      {row.status}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

const TRACK_STATE_TONE: Record<TrackState, BadgeTone> = {
  approved: 'success',
  in_review: 'info',
  pending: 'neutral',
  stalled: 'error',
};
const TRACK_STATE_LABEL: Record<TrackState, string> = {
  approved: 'Approved',
  in_review: 'In review',
  pending: 'Not started',
  stalled: 'SLA breached',
};

/**
 * Ported from VendorVault's CommandCenter pipeline strip + DepartmentOverview's
 * live blocked/stalled counts: which track is holding up which supplier, at a
 * glance, instead of Procurement having to open each record to find out.
 * Scoped to suppliers the signed-in Procurement stakeholder personally
 * invited (`record.invitedBy`) — not the whole org's pipeline. A record
 * invited by someone else on the team (e.g. Kabir Desai's GlobeTrek) doesn't
 * show up on Anita's board, the same way it wouldn't land in her inbox.
 */
function BlockedByTrackCard() {
  const navigate = useNavigate();
  const { role } = useRole();
  const myPersona = ROLE_DEFS[role].persona;
  const rows = Object.values(RECORDS)
    .filter((r) => !r.approved && r.invitedBy === myPersona)
    .map((r) => {
      const blockingTrack = r.blocker?.team ?? TRACK_ORDER.find((t) => r.tracks[t] !== 'approved') ?? null;
      return { ref: r.ref, name: r.name, track: blockingTrack, state: blockingTrack ? r.tracks[blockingTrack] : 'approved' as TrackState };
    });

  return (
    <Card as="section" className="flex flex-col">
      <div className="p-5 border-b border-border-hairline">
        <h3 className="text-headline-md text-text-near-black">Blocked by Track</h3>
        <p className="text-metadata text-text-faint mt-1">Which track is holding up suppliers you invited, still in review.</p>
      </div>
      {rows.length === 0 ? (
        <div className="p-8 flex-1 flex flex-col items-center justify-center text-center">
          <Icon name="check_circle" className="text-status-green text-3xl mb-2" />
          <p className="text-body-base text-text-near-black font-semibold">Nothing blocked</p>
          <p className="text-metadata text-text-faint mt-1">Every supplier in review is moving.</p>
        </div>
      ) : (
        <div className="overflow-x-auto flex-1">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border-hairline bg-surface-container-low">
                {['Supplier', 'Track', 'State'].map((h) => (
                  <th key={h} className="px-5 py-3 text-mono-eyebrow text-text-faint uppercase font-semibold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="text-body-base text-on-surface">
              {rows.map((row) => (
                <tr
                  key={row.ref}
                  onClick={() => navigate(`/record-compliance/${row.ref}`)}
                  className="border-b border-border-hairline last:border-0 hover:bg-surface-container-lowest transition-colors cursor-pointer group"
                >
                  <td className="px-5 py-3 group-hover:text-primary">{row.name}</td>
                  <td className="px-5 py-3 text-text-faint">{row.track ?? '—'}</td>
                  <td className="px-5 py-3">
                    <Badge tone={TRACK_STATE_TONE[row.state]}>{TRACK_STATE_LABEL[row.state]}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

/**
 * Ported from VendorVault's Repository screen (per-vendor Contract/NDA
 * sent-and-signed badges), re-scoped from VV's admin-only audience to Legal
 * here — the live "awaiting signature" list Legal's Overview never had.
 */
function AwaitingSignatureCard() {
  const navigate = useNavigate();
  const rows = Object.values(RECORDS).filter((r) => r.agreement.status === 'Awaiting signature');

  return (
    <Card as="section" className="flex flex-col">
      <div className="p-5 border-b border-border-hairline">
        <h3 className="text-headline-md text-text-near-black">Awaiting Signature</h3>
        <p className="text-metadata text-text-faint mt-1">Agreements sent to the supplier, not yet countersigned.</p>
      </div>
      {rows.length === 0 ? (
        <div className="p-8 flex-1 flex flex-col items-center justify-center text-center">
          <Icon name="check_circle" className="text-status-green text-3xl mb-2" />
          <p className="text-body-base text-text-near-black font-semibold">Nothing outstanding</p>
          <p className="text-metadata text-text-faint mt-1">No agreements are waiting on a supplier signature.</p>
        </div>
      ) : (
        <div className="overflow-x-auto flex-1">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border-hairline bg-surface-container-low">
                {['Supplier', 'Version', 'Days Out'].map((h) => (
                  <th key={h} className="px-5 py-3 text-mono-eyebrow text-text-faint uppercase font-semibold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="text-body-base text-on-surface">
              {rows.map((row) => (
                <tr
                  key={row.ref}
                  onClick={() => navigate(`/record-compliance/${row.ref}`)}
                  className="border-b border-border-hairline last:border-0 hover:bg-surface-container-lowest transition-colors cursor-pointer group"
                >
                  <td className="px-5 py-3 group-hover:text-primary">{row.name}</td>
                  <td className="px-5 py-3 text-text-faint tabular-nums">{row.agreement.version}</td>
                  <td className="px-5 py-3 tabular-nums">
                    <Badge tone={(row.agreement.daysOutstanding ?? 0) > 0 ? 'warning' : 'neutral'}>
                      {row.agreement.daysOutstanding}d
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

/**
 * The Director's actual action queue — every record fully cleared on all
 * three tracks but still waiting on final sign-off. Previously the "Awaiting
 * Approval" stat tile was a hardcoded '1' that flatly contradicted the AI
 * day summary's own "0 vendors ready for final approval" — both now read
 * off the same `READY_FOR_APPROVAL` list, so they can't disagree again.
 */
function ApprovalQueueCard() {
  const navigate = useNavigate();

  return (
    <Card as="section" className="flex flex-col">
      <div className="p-5 border-b border-border-hairline">
        <h3 className="text-headline-md text-text-near-black">Ready for Final Approval</h3>
        <p className="text-metadata text-text-faint mt-1">Cleared on every track — waiting on your sign-off.</p>
      </div>
      {READY_FOR_APPROVAL.length === 0 ? (
        <div className="p-8 flex-1 flex flex-col items-center justify-center text-center">
          <Icon name="check_circle" className="text-status-green text-3xl mb-2" />
          <p className="text-body-base text-text-near-black font-semibold">Nothing awaiting your sign-off</p>
          <p className="text-metadata text-text-faint mt-1">Suppliers appear here the moment all three tracks clear.</p>
        </div>
      ) : (
        <div className="overflow-x-auto flex-1">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border-hairline bg-surface-container-low">
                {['Supplier', 'IT/Security', 'Finance', 'Legal'].map((h) => (
                  <th key={h} className="px-5 py-3 text-mono-eyebrow text-text-faint uppercase font-semibold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="text-body-base text-on-surface">
              {READY_FOR_APPROVAL.map((row) => (
                <tr
                  key={row.ref}
                  onClick={() => navigate(`/record-compliance/${row.ref}`)}
                  className="border-b border-border-hairline last:border-0 hover:bg-surface-container-lowest transition-colors cursor-pointer group"
                >
                  <td className="px-5 py-3 group-hover:text-primary">{row.name}</td>
                  {TRACK_ORDER.map((t) => (
                    <td key={t} className="px-5 py-3">
                      <Badge tone="success">Approved</Badge>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

const EXPIRY_BUCKET_TONE: Record<ExpiryBucket, BadgeTone> = {
  Expired: 'error',
  '≤14 days': 'warning',
  '≤60 days': 'info',
};

/**
 * Ported from VendorVault's DocsExpiring screen: Expired / ≤14 days / ≤60
 * days buckets. Originally scoped to just the signed vendor agreement's
 * renewal date, since that was the only expiring artifact Fastlane's record
 * model carried; now also pulls IT/Security's ISO 27001 / DPDP DPA /
 * security questionnaire expiries in from `EXPIRING_SOON`, so Legal and
 * IT/Security share one live tracker instead of each needing their own.
 * "Expiring Soon" was previously a hardcoded '0' with no data behind it.
 */
function ExpiringDocsCard() {
  const navigate = useNavigate();

  return (
    <Card as="section" className="flex flex-col">
      <div className="p-5 border-b border-border-hairline">
        <h3 className="text-headline-md text-text-near-black">Expiring Soon</h3>
        <p className="text-metadata text-text-faint mt-1">
          Signed agreements and security certifications up for renewal, bucketed by how urgent: Expired, ≤14 days, ≤60 days.
        </p>
      </div>
      {EXPIRING_SOON.length === 0 ? (
        <div className="p-8 flex-1 flex flex-col items-center justify-center text-center">
          <Icon name="check_circle" className="text-status-green text-3xl mb-2" />
          <p className="text-body-base text-text-near-black font-semibold">Nothing expiring within 60 days</p>
          <p className="text-metadata text-text-faint mt-1">Agreements and security documents will appear here as their renewal date approaches.</p>
        </div>
      ) : (
        <div className="overflow-x-auto flex-1">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border-hairline bg-surface-container-low">
                {['Supplier', 'Document', 'Renewal Date', 'Days', 'Bucket'].map((h) => (
                  <th key={h} className="px-5 py-3 text-mono-eyebrow text-text-faint uppercase font-semibold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="text-body-base text-on-surface">
              {EXPIRING_SOON.map((row) => (
                <tr
                  key={`${row.ref}-${row.kind}`}
                  onClick={() => navigate(`/record-compliance/${row.ref}`)}
                  className="border-b border-border-hairline last:border-0 hover:bg-surface-container-lowest transition-colors cursor-pointer group"
                >
                  <td className="px-5 py-3 group-hover:text-primary">{row.name}</td>
                  <td className="px-5 py-3 text-text-faint">{row.kind}</td>
                  <td className="px-5 py-3 text-text-faint">{row.expiresOn}</td>
                  <td className="px-5 py-3 tabular-nums">{row.days < 0 ? `${-row.days}d overdue` : `${row.days}d`}</td>
                  <td className="px-5 py-3">
                    <Badge tone={EXPIRY_BUCKET_TONE[row.bucket]}>{row.bucket}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

/**
 * Wired to `LIVE_INVITATIONS` (src/data/invitations.ts) — the same
 * roster-derived dataset Invitations Management's table shows, so this card
 * can never disagree with the screen it links to. Previously a permanent
 * empty placeholder with no data behind it at all.
 */
function ExpiringInvitationsCard() {
  const navigate = useNavigate();
  return (
    <Card as="section" className="flex flex-col">
      <div className="p-5 border-b border-border-hairline">
        <h3 className="text-headline-md text-text-near-black">Expiring Invitations</h3>
        <p className="text-metadata text-text-faint mt-1">Supplier invitations awaiting response in the next 7 days.</p>
      </div>
      {LIVE_INVITATIONS.length === 0 ? (
        <div className="p-8 flex-1 flex flex-col items-center justify-center text-center">
          <div className="w-12 h-12 rounded-full bg-surface-container flex items-center justify-center mb-3">
            <Icon name="check_circle" className="text-status-green text-[24px]" />
          </div>
          <h4 className="text-body-base font-semibold text-text-near-black mb-1">Nothing expiring this week</h4>
          <p className="text-metadata text-text-faint max-w-xs">Live invitations appear here as their 7-day window approaches.</p>
        </div>
      ) : (
        <div className="overflow-x-auto flex-1">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border-hairline bg-surface-container-low">
                {['Sent To', 'Sent', 'Expires'].map((h) => (
                  <th key={h} className="px-5 py-3 text-mono-eyebrow text-text-faint uppercase font-semibold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="text-body-base text-on-surface">
              {LIVE_INVITATIONS.map((inv) => (
                <tr
                  key={inv.ref}
                  onClick={() => navigate('/invitations-management')}
                  className="border-b border-border-hairline last:border-0 hover:bg-surface-container-lowest transition-colors cursor-pointer group"
                >
                  <td className="px-5 py-3 group-hover:text-primary">{inv.sentTo}</td>
                  <td className="px-5 py-3 text-text-faint">{inv.sentAt}</td>
                  <td className={`px-5 py-3 font-semibold ${inv.relativeTone}`}>{inv.relative}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

/**
 * Config drift, integration health and webhook rejections are each already
 * computed on their own screen (Configuration/Integrations/Webhook Log) but
 * were never summarized anywhere on Overview — this pulls all three into one
 * strip, no new data model needed.
 */
function PlatformHealthCard() {
  const navigate = useNavigate();
  const integrationIssues = INTEGRATIONS.filter((i) => i.status === 'Degraded' || i.status === 'Failing').length;
  const tiles: { label: string; value: string; caption: string; tone: StatTone; to: string }[] = [
    {
      label: 'Integrations',
      value: `${integrationIssues} / ${INTEGRATIONS.length}`,
      caption: integrationIssues ? 'degraded or failing' : 'all healthy',
      tone: integrationIssues ? 'warning' : 'success',
      to: '/integrations',
    },
    {
      label: 'Webhook Log',
      value: String(REJECTED_COUNT),
      caption: 'rejected signatures',
      tone: REJECTED_COUNT ? 'warning' : 'success',
      to: '/webhook-log',
    },
    {
      label: 'Configuration',
      value: String(POLICY_DECISIONS.length),
      caption: POLICY_DECISIONS.length === 1 ? 'policy tracked' : 'policies tracked',
      tone: 'faint',
      to: '/configuration',
    },
  ];
  return (
    <Card as="section" className="flex flex-col">
      <div className="p-5 border-b border-border-hairline">
        <h3 className="text-headline-md text-text-near-black">Platform Health</h3>
        <p className="text-metadata text-text-faint mt-1">Config, integrations and webhook delivery, in one place.</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-border-hairline">
        {tiles.map((t) => (
          <button
            key={t.label}
            onClick={() => navigate(t.to)}
            className="p-5 text-left hover:bg-surface-container-lowest transition-colors"
          >
            <div className="text-mono-eyebrow text-text-faint uppercase mb-2">{t.label}</div>
            <div className="tabular-nums text-display-h1 text-text-near-black">{t.value}</div>
            <div className={`text-metadata mt-1 ${STAT_CAPTION_CLASS[t.tone]}`}>{t.caption}</div>
          </button>
        ))}
      </div>
    </Card>
  );
}

/**
 * VendorVault's Insights screen computes real percentages (% blocked, % SLA
 * breach, % stalled) instead of flat counts — the item the audit flagged as
 * "not started." Each tile names its own denominator (`n of 5`) rather than
 * a bare percentage, the same rule `PlatformHealthCard` above already
 * follows: no number gets claimed without the count behind it visible next
 * to it.
 */
const BLOCKED_RECORDS = Object.values(RECORDS).filter((r) => r.blocker);
const NOT_STARTED_RECORDS = Object.values(RECORDS).filter((r) => TRACK_ORDER.every((t) => r.tracks[t] === 'pending'));

function WorkflowHealthCard() {
  const navigate = useNavigate();
  const total = Object.values(RECORDS).length;
  const tiles: { label: string; n: number; caption: string; tone: StatTone; to: string }[] = [
    {
      label: 'Blocked',
      n: BLOCKED_RECORDS.length,
      caption: `${BLOCKED_RECORDS.length} of ${total} (${Math.round((BLOCKED_RECORDS.length / total) * 100)}%) escalated`,
      tone: BLOCKED_RECORDS.length ? 'warning' : 'success',
      to: '/escalations',
    },
    {
      label: 'Not started',
      n: NOT_STARTED_RECORDS.length,
      caption: `${NOT_STARTED_RECORDS.length} of ${total} (${Math.round((NOT_STARTED_RECORDS.length / total) * 100)}%) review not opened`,
      tone: 'faint',
      to: '/suppliers',
    },
    {
      label: 'Ready for approval',
      n: READY_FOR_APPROVAL.length,
      caption: `${READY_FOR_APPROVAL.length} of ${total} (${Math.round((READY_FOR_APPROVAL.length / total) * 100)}%) all tracks cleared`,
      tone: READY_FOR_APPROVAL.length ? 'warning' : 'success',
      to: '/suppliers',
    },
  ];
  return (
    <Card as="section" className="flex flex-col">
      <div className="p-5 border-b border-border-hairline">
        <h3 className="text-headline-md text-text-near-black">Workflow Health</h3>
        <p className="text-metadata text-text-faint mt-1">Computed from the live record set, not a flat count — every percentage shows its denominator.</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-border-hairline">
        {tiles.map((t) => (
          <button
            key={t.label}
            onClick={() => navigate(t.to)}
            className="p-5 text-left hover:bg-surface-container-lowest transition-colors"
          >
            <div className="text-mono-eyebrow text-text-faint uppercase mb-2">{t.label}</div>
            <div className="tabular-nums text-display-h1 text-text-near-black">{t.n}</div>
            <div className={`text-metadata mt-1 ${STAT_CAPTION_CLASS[t.tone]}`}>{t.caption}</div>
          </button>
        ))}
      </div>
    </Card>
  );
}

// --- Screen ---------------------------------------------------------------

export default function Overview() {
  const { role } = useRole();
  const content = OVERVIEW_BY_ROLE[role];
  const roleLabel = ROLE_DEFS[role].label;

  return (
    <AppShell activeNav="Dashboard">
      <header className="sticky top-0 z-20 bg-surface/90 backdrop-blur-sm border-b border-border-hairline px-6 py-4 flex justify-between items-end gap-4">
        <div>
          <h1 className="text-display-h1 text-text-near-black">Overview</h1>
          <p className="text-secondary text-body-base mt-1">What needs you today, as {roleLabel}.</p>
        </div>
        <div className="text-right hidden sm:block shrink-0">
          <p className="text-metadata text-text-faint">Scoped to your role —</p>
          <p className="text-metadata text-text-faint">another stakeholder sees a different board here.</p>
        </div>
      </header>

      <div className="flex-1 p-margin-mobile md:p-margin-desktop xl:max-w-7xl mx-auto w-full">
        <div className="flex flex-col gap-gutter">
          <DayCard items={content.dayItems} rationale={content.rationale} />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {content.stats.map((stat) => (
              <StatTile key={stat.label} stat={stat} />
            ))}
          </div>

          {content.panel === 'requests' ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter">
              <MyRequestsCard />
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter">
              <ExceptionsCard />
              {content.extraCard === 'blockedByTrack' ? (
                <BlockedByTrackCard />
              ) : content.extraCard === 'awaitingSignature' ? (
                <AwaitingSignatureCard />
              ) : content.extraCard === 'approvalQueue' ? (
                <ApprovalQueueCard />
              ) : (
                <ExpiringInvitationsCard />
              )}
            </div>
          )}

          {content.extraRows?.includes('expiringDocs') && (
            <div className="grid grid-cols-1 gap-gutter">
              <ExpiringDocsCard />
            </div>
          )}

          {content.extraRows?.includes('expiringInvitations') && (
            <div className="grid grid-cols-1 gap-gutter">
              <ExpiringInvitationsCard />
            </div>
          )}

          {content.extraRows?.includes('ownRequests') && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter">
              <MyRequestsCard />
            </div>
          )}

          {content.extraRows?.includes('platformHealth') && (
            <div className="grid grid-cols-1 gap-gutter">
              <PlatformHealthCard />
            </div>
          )}

          {content.extraRows?.includes('workflowHealth') && (
            <div className="grid grid-cols-1 gap-gutter">
              <WorkflowHealthCard />
            </div>
          )}

          <footer className="mt-12 py-6 border-t border-border-hairline flex flex-col sm:flex-row justify-between items-center gap-4 w-full">
            <div className="text-metadata text-on-surface-variant font-semibold">
              © 2026 Northwind Traders. All rights reserved.
            </div>
            <div className="flex gap-4">
              {['Privacy Policy', 'Terms of Service', 'Compliance', 'Help Center'].map((l) => (
                <a
                  key={l}
                  href="#"
                  className="text-metadata text-on-surface-variant hover:text-primary hover:underline transition-opacity"
                >
                  {l}
                </a>
              ))}
            </div>
          </footer>
        </div>
      </div>
    </AppShell>
  );
}
