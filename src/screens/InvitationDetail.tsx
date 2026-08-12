import { useState, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { Card } from '../components/Card';
import { Badge, type BadgeTone } from '../components/Badge';
import { Button } from '../components/Button';
import { AiCard } from '../components/AiCard';
import { AppShell } from '../components/shells/AppShell';
import { SUPPLIER_ACCOUNTS, invitationRef } from '../data/supplier';
import { INVITATION } from '../data/invitation';

/**
 * Invitation Detail — the record an invitation row opens to. One data-driven
 * screen that branches on invitation state:
 *   Live      → waiting on the supplier (resend / extend / revoke)
 *   Expired   → link lapsed unused (resend / edit / cancel)
 *   Revoked   → link manually killed (issue new link / view audit)
 *   Used      → supplier onboarded (open their record)
 *   Superseded→ replaced by a newer invitation
 *
 * The Revoke CTA on a Live invitation transitions it to the Revoked branch
 * in place, so the same screen demonstrates the lifecycle without a round trip.
 */

// --- Types & data (would come from your API layer) ------------------------

type InvState = 'Live' | 'Used' | 'Expired' | 'Revoked' | 'Superseded' | 'Declined';

interface LifecycleEvent {
  label: string;
  at: string;
  detail?: string;
  tone?: 'normal' | 'active' | 'danger' | 'muted';
}

interface InvitationRecord {
  ref: string;
  company: string;
  sentTo: string;
  contactName: string;
  purpose: string;
  createdOn: string;
  createdRel: string;
  expiresOn: string;
  expiresRel: string;
  expiresRelTone: string;
  budget: string;
  department: string;
  requestedBy: string;
  linkedPr: string;
  owner: string;
  state: InvState;
  aiInsight: string;
  aiRationale: string;
  /** Onboarding record ref, once the invitation has been used. */
  recordRef: string | null;
  lifecycle: LifecycleEvent[];
}

const STATE_BADGE: Record<InvState, { tone: BadgeTone; icon: string }> = {
  Live: { tone: 'warning', icon: 'schedule' },
  Used: { tone: 'success', icon: 'check_circle' },
  Expired: { tone: 'error', icon: 'timer_off' },
  Revoked: { tone: 'error', icon: 'block' },
  Superseded: { tone: 'neutral', icon: 'sync' },
  Declined: { tone: 'neutral', icon: 'cancel' },
};

/** Pull the canonical supplier account by id so invitee email + onboarding record
 *  mirror the Suppliers Directory and can't drift out of sync. */
const acct = (id: string) => SUPPLIER_ACCOUNTS.find((a) => a.id === id)!;

const INVITATIONS: Record<string, InvitationRecord> = {
  // Live — Acme is the same pending invite a supplier sees at /invitation.
  [INVITATION.reference]: {
    ref: INVITATION.reference, // INV-2024-8992
    company: INVITATION.company,
    sentTo: INVITATION.email,
    contactName: 'Purchasing Desk',
    purpose: 'Supplier onboarding',
    createdOn: 'Oct 18, 2024 · 14:00',
    createdRel: '2 days ago',
    expiresOn: 'Oct 25, 2024 · 14:00',
    expiresRel: 'in 3 days',
    expiresRelTone: 'text-status-amber',
    budget: '₹50,00,000',
    department: 'Industrial Procurement',
    requestedBy: 'Anjali Sharma',
    linkedPr: 'PR-2024-512',
    owner: 'Anita Rao',
    state: 'Live',
    aiInsight:
      'The supplier has viewed the invitation link but has not yet initiated the account creation process. No anomalies detected in access patterns.',
    aiRationale: 'Source: Access Logs · High confidence',
    recordRef: null,
    lifecycle: [
      { label: 'Link clicked', at: 'Oct 19, 2024 · 14:02', detail: 'IP 103.x.x.x · Mumbai, India', tone: 'active' },
      { label: 'Email delivered', at: 'Oct 18, 2024 · 14:15' },
      { label: 'Invitation issued', at: 'Oct 18, 2024 · 14:00', detail: 'by anita.rao@northwind.com' },
    ],
  },
  // Used — GlobeTrek: onboarded, now in contract review (see Suppliers Directory).
  [invitationRef(acct('globetrek'))]: {
    ref: invitationRef(acct('globetrek')), // INV-2024-8841
    company: 'GlobeTrek Logistics Pvt. Ltd.',
    sentTo: acct('globetrek').email,
    contactName: 'Arjun Nair',
    purpose: 'Supplier onboarding',
    createdOn: 'Oct 28, 2024 · 10:00',
    createdRel: '8 days ago',
    expiresOn: 'Nov 04, 2024 · 10:00',
    expiresRel: 'exercised',
    expiresRelTone: 'text-text-faint',
    budget: '₹1,20,00,000',
    department: 'Logistics Procurement',
    requestedBy: 'Rohan Gupta',
    linkedPr: 'PR-2024-508',
    owner: 'Anita Rao',
    state: 'Used',
    aiInsight:
      'The supplier accepted this invitation and completed account creation. Their onboarding record has cleared review and is awaiting contract signature — this invitation is fully exercised.',
    aiRationale: 'Source: Onboarding events · High confidence',
    recordRef: acct('globetrek').applicationRef,
    lifecycle: [
      { label: 'Invitation used', at: 'Nov 02, 2024 · 09:45', detail: 'Supplier account created · onboarding started', tone: 'active' },
      { label: 'Link clicked', at: 'Nov 02, 2024 · 09:40', detail: 'IP 49.x.x.x · Bengaluru, India' },
      { label: 'Email delivered', at: 'Oct 28, 2024 · 10:01' },
      { label: 'Invitation issued', at: 'Oct 28, 2024 · 10:00', detail: 'by anita.rao@northwind.com' },
    ],
  },
  // Used — Contoso: onboarded, a document re-upload was requested (see Suppliers Directory).
  [invitationRef(acct('contoso'))]: {
    ref: invitationRef(acct('contoso')), // INV-2024-8924
    company: 'Contoso Heavy Industries Pvt. Ltd.',
    sentTo: acct('contoso').email,
    contactName: 'Meera Rao',
    purpose: 'Supplier onboarding',
    createdOn: 'Oct 20, 2024 · 09:30',
    createdRel: '16 days ago',
    expiresOn: 'Oct 27, 2024 · 09:30',
    expiresRel: 'exercised',
    expiresRelTone: 'text-text-faint',
    budget: '₹2,50,00,000',
    department: 'Industrial Procurement',
    requestedBy: 'Rohan Gupta',
    linkedPr: 'PR-2024-503',
    owner: 'Anita Rao',
    state: 'Used',
    aiInsight:
      'The supplier accepted this invitation and completed account creation. Their onboarding record is in verification — this invitation is fully exercised.',
    aiRationale: 'Source: Onboarding events · High confidence',
    recordRef: acct('contoso').applicationRef,
    lifecycle: [
      { label: 'Invitation used', at: 'Oct 24, 2024 · 09:45', detail: 'Supplier account created · onboarding started', tone: 'active' },
      { label: 'Link clicked', at: 'Oct 24, 2024 · 09:40', detail: 'IP 49.x.x.x · Pune, India' },
      { label: 'Email delivered', at: 'Oct 20, 2024 · 09:31' },
      { label: 'Invitation issued', at: 'Oct 20, 2024 · 09:30', detail: 'by anita.rao@northwind.com' },
    ],
  },
  // Used — TechNova: onboarded, approved and active (see Suppliers Directory).
  [invitationRef(acct('technova'))]: {
    ref: invitationRef(acct('technova')), // INV-2024-8815
    company: 'TechNova Solutions Ltd.',
    sentTo: acct('technova').email,
    contactName: 'David Park',
    purpose: 'Supplier onboarding',
    createdOn: 'Oct 11, 2024 · 11:00',
    createdRel: '25 days ago',
    expiresOn: 'Oct 18, 2024 · 11:00',
    expiresRel: 'exercised',
    expiresRelTone: 'text-text-faint',
    budget: '₹80,00,000',
    department: 'IT Procurement',
    requestedBy: 'Anjali Sharma',
    linkedPr: 'PR-2024-498',
    owner: 'Anita Rao',
    state: 'Used',
    aiInsight:
      'The supplier accepted this invitation and completed onboarding. Their record is approved and active with a vendor ID issued — this invitation is fully exercised.',
    aiRationale: 'Source: Onboarding events · High confidence',
    recordRef: acct('technova').applicationRef,
    lifecycle: [
      { label: 'Invitation used', at: 'Oct 15, 2024 · 11:20', detail: 'Supplier account created · onboarding started', tone: 'active' },
      { label: 'Link clicked', at: 'Oct 15, 2024 · 11:15', detail: 'IP 103.x.x.x · Hyderabad, India' },
      { label: 'Email delivered', at: 'Oct 11, 2024 · 11:01' },
      { label: 'Invitation issued', at: 'Oct 11, 2024 · 11:00', detail: 'by anita.rao@northwind.com' },
    ],
  },
  // Expired — Orbit's link lapsed unused; correctly has no supplier record.
  [invitationRef(acct('orbit'))]: {
    ref: invitationRef(acct('orbit')), // INV-2024-8994
    company: 'Orbit Freight',
    sentTo: acct('orbit').email,
    contactName: 'Operations Desk',
    purpose: 'Supplier onboarding',
    createdOn: 'Oct 20, 2024 · 17:00',
    createdRel: '16 days ago',
    expiresOn: 'Oct 27, 2024 · 17:00',
    expiresRel: 'expired 9 days ago',
    expiresRelTone: 'text-status-red',
    budget: '₹40,00,000',
    department: 'Logistics Procurement',
    requestedBy: 'Anjali Sharma',
    linkedPr: 'PR-2024-495',
    owner: 'Anita Rao',
    state: 'Expired',
    aiInsight:
      'The vendor clicked the invitation link but did not complete onboarding before it expired. It is recommended to resend the invitation to re-engage the contact.',
    aiRationale: 'Rationale: interaction logs show link access without subsequent form submission.',
    recordRef: null,
    lifecycle: [
      { label: 'Link expired', at: 'Oct 27, 2024 · 17:00', detail: 'System marked invitation expired after 7 days.', tone: 'danger' },
      { label: 'Link clicked', at: 'Oct 22, 2024 · 14:32', detail: 'Vendor accessed the portal from IP 103.11.22.x' },
      { label: 'Invitation sent', at: 'Oct 20, 2024 · 17:00', detail: `Sent by Anita Rao to ${acct('orbit').email}` },
    ],
  },
  // Used — Aster: accepted, onboarding is in verification. Its full compliance record
  // isn't one of the samples wired into this environment, so "Open supplier record" is
  // disabled and the insight says why (rather than looking like a broken link).
  [invitationRef(acct('aster'))]: {
    ref: invitationRef(acct('aster')),
    company: acct('aster').company,
    sentTo: acct('aster').email,
    contactName: 'Kavya Iyer',
    purpose: 'Supplier onboarding',
    createdOn: 'Nov 01, 2024 · 10:00',
    createdRel: '5 days ago',
    expiresOn: 'Nov 08, 2024 · 10:00',
    expiresRel: 'exercised',
    expiresRelTone: 'text-text-faint',
    budget: '₹90,00,000',
    department: 'Industrial Procurement',
    requestedBy: 'Anjali Sharma',
    linkedPr: 'PR-2024-511',
    owner: 'Anita Rao',
    state: 'Used',
    aiInsight:
      'The supplier accepted this invitation and completed account creation. Their onboarding record is in verification & compliance — the full compliance view is not wired into this demo environment, so it cannot be opened here.',
    aiRationale: 'Source: Onboarding events · High confidence',
    recordRef: null,
    lifecycle: [
      { label: 'Invitation used', at: 'Nov 08, 2024 · 10:10', detail: 'Supplier account created · onboarding started', tone: 'active' },
      { label: 'Link clicked', at: 'Nov 08, 2024 · 10:05', detail: 'IP 49.x.x.x · Ahmedabad, India' },
      { label: 'Email delivered', at: 'Nov 01, 2024 · 10:01' },
      { label: 'Invitation issued', at: 'Nov 01, 2024 · 10:00', detail: 'by anita.rao@northwind.com' },
    ],
  },
  // Used — Meridian: link consumed, but onboarding is still in progress (nothing
  // submitted yet), so there is no supplier record to open.
  [invitationRef(acct('meridian'))]: {
    ref: invitationRef(acct('meridian')),
    company: acct('meridian').company,
    sentTo: acct('meridian').email,
    contactName: 'Onboarding contact',
    purpose: 'Supplier onboarding',
    createdOn: 'Nov 03, 2024 · 09:00',
    createdRel: '3 days ago',
    expiresOn: 'Nov 10, 2024 · 09:00',
    expiresRel: 'exercised',
    expiresRelTone: 'text-text-faint',
    budget: '₹60,00,000',
    department: 'FMCG Procurement',
    requestedBy: 'Rohan Gupta',
    linkedPr: 'PR-2024-510',
    owner: 'Anita Rao',
    state: 'Used',
    aiInsight:
      'The supplier accepted this invitation and started onboarding, but has not yet submitted their application. A supplier record will be available once they submit — there is nothing to open yet.',
    aiRationale: 'Source: Onboarding events · High confidence',
    recordRef: null,
    lifecycle: [
      { label: 'Invitation used', at: 'Nov 04, 2024 · 12:20', detail: 'Supplier account created · onboarding in progress', tone: 'active' },
      { label: 'Link clicked', at: 'Nov 04, 2024 · 12:15', detail: 'IP 103.x.x.x · Mumbai, India' },
      { label: 'Email delivered', at: 'Nov 03, 2024 · 09:01' },
      { label: 'Invitation issued', at: 'Nov 03, 2024 · 09:00', detail: 'by anita.rao@northwind.com' },
    ],
  },
  // Declined — Pinnacle turned the invitation down.
  [invitationRef(acct('pinnacle'))]: {
    ref: invitationRef(acct('pinnacle')),
    company: acct('pinnacle').company,
    sentTo: acct('pinnacle').email,
    contactName: 'Purchasing Desk',
    purpose: 'Supplier onboarding',
    createdOn: 'Oct 30, 2024 · 11:00',
    createdRel: '7 days ago',
    expiresOn: 'Nov 06, 2024 · 11:00',
    expiresRel: 'declined',
    expiresRelTone: 'text-text-faint',
    budget: '₹35,00,000',
    department: 'Automotive Procurement',
    requestedBy: 'Anjali Sharma',
    linkedPr: 'PR-2024-505',
    owner: 'Anita Rao',
    state: 'Declined',
    aiInsight:
      'The supplier reviewed the invitation and declined to proceed with onboarding. No further action is required unless re-engagement is warranted; issuing a new invitation would restart the process.',
    aiRationale: 'Source: Invitation ledger · High confidence',
    recordRef: null,
    lifecycle: [
      { label: 'Invitation declined', at: 'Nov 01, 2024 · 15:30', detail: 'Supplier declined via the invitation link.', tone: 'danger' },
      { label: 'Link clicked', at: 'Nov 01, 2024 · 15:22', detail: 'IP 106.x.x.x · Gurugram, India' },
      { label: 'Email delivered', at: 'Oct 30, 2024 · 11:01' },
      { label: 'Invitation issued', at: 'Oct 30, 2024 · 11:00', detail: 'by anita.rao@northwind.com' },
    ],
  },
};

const DEFAULT_REF = INVITATION.reference;

// --- Quick actions per state ----------------------------------------------

interface QuickAction {
  label: string;
  icon: string;
  variant: 'primary' | 'secondary';
  danger?: boolean;
  disabled?: boolean;
  kind: 'revoke' | 'resend' | 'issue' | 'record' | 'audit' | 'noop';
}

function quickActions(state: InvState, hasRecord: boolean): QuickAction[] {
  switch (state) {
    case 'Live':
      return [
        { label: 'Resend invitation email', icon: 'mail', variant: 'secondary', kind: 'resend' },
        { label: 'Extend expiry', icon: 'update', variant: 'secondary', kind: 'noop' },
        { label: 'Revoke link', icon: 'block', variant: 'secondary', danger: true, kind: 'revoke' },
      ];
    case 'Expired':
      return [
        { label: 'Resend invitation', icon: 'send', variant: 'primary', kind: 'resend' },
        { label: 'Edit details', icon: 'edit', variant: 'secondary', kind: 'noop' },
        { label: 'Cancel request', icon: 'cancel', variant: 'secondary', danger: true, kind: 'noop' },
      ];
    case 'Revoked':
      return [
        { label: 'Issue new link', icon: 'link', variant: 'primary', kind: 'issue' },
        { label: 'Revoke link', icon: 'block', variant: 'secondary', disabled: true, kind: 'noop' },
        { label: 'View audit log', icon: 'history', variant: 'secondary', kind: 'audit' },
      ];
    case 'Used':
      // Onboarding may still be in progress (no submitted record yet) — keep the
      // primary action visible but disabled rather than linking nowhere.
      return [
        { label: 'Open supplier record', icon: 'open_in_new', variant: 'primary', kind: 'record', disabled: !hasRecord },
        { label: 'View audit log', icon: 'history', variant: 'secondary', kind: 'audit' },
      ];
    case 'Superseded':
      return [
        { label: 'Go to active invitation', icon: 'arrow_forward', variant: 'primary', kind: 'issue' },
        { label: 'View audit log', icon: 'history', variant: 'secondary', kind: 'audit' },
      ];
    case 'Declined':
      return [
        { label: 'Issue new invitation', icon: 'send', variant: 'primary', kind: 'issue' },
        { label: 'View audit log', icon: 'history', variant: 'secondary', kind: 'audit' },
      ];
  }
}

// --- Regions --------------------------------------------------------------

function InfoField({ label, children, mono }: { label: string; children: ReactNode; mono?: boolean }) {
  return (
    <div>
      <div className="text-mono-eyebrow text-text-faint uppercase mb-1">{label}</div>
      <div className={`text-body-base text-on-surface ${mono ? 'tabular-nums text-tabular-mono' : ''}`}>{children}</div>
    </div>
  );
}

const EVENT_DOT: Record<NonNullable<LifecycleEvent['tone']>, string> = {
  normal: 'bg-border-strong',
  active: 'bg-status-amber',
  danger: 'bg-status-red',
  muted: 'bg-border-strong',
};

function LifecycleCard({ events }: { events: LifecycleEvent[] }) {
  return (
    <Card as="section" className="p-6">
      <h3 className="text-headline-md text-on-surface mb-5 flex items-center gap-2">
        <Icon name="history" className="text-secondary" />
        Lifecycle events
      </h3>
      <div className="relative border-l border-border-hairline ml-2 space-y-6">
        {events.map((e, i) => (
          <div key={i} className="relative pl-6">
            <div
              className={`absolute left-[-5px] top-1.5 w-2.5 h-2.5 rounded-full border-2 border-background ${
                EVENT_DOT[e.tone ?? 'normal']
              }`}
            />
            <div className="flex items-baseline justify-between gap-4 flex-wrap">
              <p
                className={`text-body-base font-semibold ${
                  e.tone === 'danger' ? 'text-status-red' : e.tone === 'active' ? 'text-status-amber' : 'text-on-surface'
                }`}
              >
                {e.label}
              </p>
              <span className="text-metadata text-text-faint tabular-nums">{e.at}</span>
            </div>
            {e.detail && <p className="text-metadata text-on-surface-variant mt-0.5">{e.detail}</p>}
          </div>
        ))}
      </div>
    </Card>
  );
}

// --- Screen ---------------------------------------------------------------

export default function InvitationDetail() {
  const navigate = useNavigate();
  const { ref } = useParams();
  const record = (ref && INVITATIONS[ref]) || INVITATIONS[DEFAULT_REF];

  // State can transition in-session (e.g. Revoke a Live invitation → Revoked branch).
  const [state, setState] = useState<InvState>(record.state);
  const [extraEvents, setExtraEvents] = useState<LifecycleEvent[]>([]);
  const badge = STATE_BADGE[state];
  const actions = quickActions(state, !!record.recordRef);
  const events = [...extraEvents, ...record.lifecycle];

  const onAction = (a: QuickAction) => {
    switch (a.kind) {
      case 'revoke':
        setExtraEvents([
          {
            label: 'Invitation revoked',
            at: 'Just now',
            detail: 'Manual revocation by procurement admin. Link neutralized — the supplier will see an “Expired link” error.',
            tone: 'danger',
          },
        ]);
        setState('Revoked');
        break;
      case 'resend':
      case 'issue':
        navigate('/send-invitation');
        break;
      case 'record':
        if (record.recordRef) navigate(`/record-compliance/${record.recordRef}`);
        break;
      case 'audit':
        navigate('/audit-log');
        break;
      default:
        break;
    }
  };

  const insightForState =
    state === 'Revoked' && record.state !== 'Revoked'
      ? 'This onboarding invitation link was manually revoked. The associated access tokens have been neutralized. The supplier will encounter an “Expired link” error if they attempt to use the previous URL.'
      : record.aiInsight;

  return (
    <AppShell activeNav="Suppliers">
      <div className="flex-grow p-margin-mobile md:p-margin-desktop max-w-7xl mx-auto w-full">
        {/* Breadcrumb + title */}
        <nav className="flex items-center gap-2 text-metadata text-on-surface-variant mb-3">
          <Link to="/suppliers" className="hover:text-primary transition-colors">
            Suppliers
          </Link>
          <Icon name="chevron_right" className="text-[16px] text-text-faint" />
          <Link to="/invitations-management" className="hover:text-primary transition-colors">
            Invitations
          </Link>
          <Icon name="chevron_right" className="text-[16px] text-text-faint" />
          <span className="text-on-surface">{record.ref}</span>
        </nav>

        <div className="flex items-start justify-between gap-4 flex-wrap mb-8">
          <div>
            <h1 className="text-display-h1-mobile md:text-display-h1 text-text-near-black flex items-center gap-3">
              {record.company}
              <Badge tone={badge.tone} icon={badge.icon}>
                {state}
              </Badge>
            </h1>
            <p className="text-body-base text-on-surface-variant mt-1">
              Invitation {record.ref} · {record.purpose}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-gutter">
          {/* Main column */}
          <div className="lg:col-span-2 space-y-gutter">
            <AiCard title="Invitation insight">
              <p className="text-body-base text-on-surface-variant leading-relaxed">{insightForState}</p>
              <p className="text-metadata text-text-faint border-t border-border-hairline mt-3 pt-3">
                {record.aiRationale}
              </p>
            </AiCard>

            <Card as="section" className="p-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <InfoField label="Sent to">
                  <span className="break-all">{record.sentTo}</span>
                </InfoField>
                <InfoField label="Contact name">{record.contactName}</InfoField>
                <InfoField label="Created" mono>
                  {record.createdOn}
                  <span className="block text-metadata text-text-faint">{record.createdRel}</span>
                </InfoField>
                <InfoField label="Expires" mono>
                  {record.expiresOn}
                  <span className={`block text-metadata ${record.expiresRelTone}`}>{record.expiresRel}</span>
                </InfoField>
              </div>
            </Card>

            <Card as="section" className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-headline-md text-on-surface flex items-center gap-2">
                  <Icon name="description" className="text-secondary" />
                  Linked purchase request
                </h3>
                <Link to="/my-requests" className="text-metadata font-semibold text-primary-container hover:underline">
                  {record.linkedPr}
                </Link>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
                <InfoField label="Amount" mono>
                  {record.budget}
                </InfoField>
                <InfoField label="Department">{record.department}</InfoField>
                <InfoField label="Requested by">{record.requestedBy}</InfoField>
                <InfoField label="Internal owner">{record.owner}</InfoField>
              </div>
            </Card>

            <LifecycleCard events={events} />
          </div>

          {/* Quick actions rail */}
          <aside className="space-y-gutter">
            <Card as="section" className="p-6">
              <h3 className="text-headline-md text-on-surface mb-4">Quick actions</h3>
              <div className="flex flex-col gap-3">
                {actions.map((a) => (
                  <Button
                    key={a.label}
                    variant={a.variant}
                    icon={a.icon}
                    fullWidth
                    disabled={a.disabled}
                    onClick={() => onAction(a)}
                    className={`justify-center ${a.disabled ? 'opacity-50 cursor-not-allowed' : ''} ${
                      a.danger && !a.disabled ? 'text-status-red border-status-red' : ''
                    }`}
                  >
                    {a.label}
                  </Button>
                ))}
              </div>
              <p className="text-metadata text-text-faint mt-4 pt-4 border-t border-border-hairline">
                Invitation links are bearer credentials and are never displayed. Resending issues a fresh link and
                invalidates this one.
              </p>
            </Card>

            {record.recordRef && (
              <Card as="section" className="p-6">
                <h4 className="text-mono-eyebrow text-text-faint uppercase mb-3 tracking-widest">Related</h4>
                <button
                  onClick={() => navigate(`/record-compliance/${record.recordRef}`)}
                  className="w-full flex items-center justify-between gap-3 p-3 rounded-lg border border-border-hairline hover:bg-surface-container-low transition-colors text-left"
                >
                  <span className="flex items-center gap-3">
                    <Icon name="policy" className="text-primary" />
                    <span>
                      <span className="block text-body-base text-on-surface">Onboarding record</span>
                      <span className="block text-metadata text-text-faint tabular-nums">{record.recordRef}</span>
                    </span>
                  </span>
                  <Icon name="arrow_forward" className="text-secondary" />
                </button>
              </Card>
            )}
          </aside>
        </div>
      </div>
    </AppShell>
  );
}
