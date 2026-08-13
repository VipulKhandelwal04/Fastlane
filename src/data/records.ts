import type { BadgeTone } from '../components/Badge';
import { ROLE_DEFS, type AppRole } from './roles';

/**
 * Supplier onboarding records — the single source of truth for a record's
 * full internal-review state (documents, verification, review tracks,
 * blockers). Shared between the record detail screen and any fleet-wide view
 * (e.g. the Escalations queue) that needs to know which records are blocked,
 * so a stalled track reads the same everywhere instead of two disconnected
 * mock datasets telling different stories about the same supplier.
 */

// --- Types ------------------------------------------------------------

export type DocStatus = 'Verified' | 'In Review' | 'Missing';
export type StageState = 'done' | 'current' | 'upcoming';
export type TrackState = 'approved' | 'in_review' | 'pending' | 'stalled';
export type TrackLabel = 'IT/Security' | 'Finance' | 'Legal';

export interface DocumentRow {
  type: string;
  icon: string;
  uploaded: string;
  status: DocStatus;
}

export interface BankField {
  label: string;
  value: string;
  mono?: boolean;
}

export type CheckStatus = 'Verified' | 'Failed' | 'Pending';
export interface VerificationCheck {
  label: string;
  method: string;
  status: CheckStatus;
  checkedAt: string;
}

export type ReviewDecision = 'Approved' | 'Pending' | 'Blocked';
export interface ReviewNote {
  team: TrackLabel;
  reviewer: string;
  decision: ReviewDecision;
  note: string;
  at: string;
}

/**
 * Internal note — staff-to-staff discussion on a record, scoped to the reviewing
 * teams. This is NOT vendor-facing: all communication WITH the supplier happens in
 * the Support section via the ticketing system.
 */
export interface CommMessage {
  team: TrackLabel;
  name: string;
  at: string;
  body: string;
}

export type TicketStatus = 'Open' | 'Answered' | 'Closed';
export interface SupportTicket {
  id: string;
  subject: string;
  status: TicketStatus;
  updated: string;
}

export interface EvidenceItem {
  label: string;
  kind: string;
  source: string;
  date: string;
  icon: string;
}

export interface HistoryEntry {
  at: string;
  actor: string;
  event: string;
}

export type AgreementStatus = 'Not sent' | 'Awaiting signature' | 'Signed';

/** The vendor agreement's own lifecycle — separate from the Legal track's
 *  approve/block state, since a track can be "in review" while the agreement
 *  itself hasn't been drafted yet (see GlobeTrek: held on an upstream query). */
export interface AgreementInfo {
  status: AgreementStatus;
  version: string;
  signatory: string;
  sentOn?: string; // set once sent for signature
  daysOutstanding?: number; // only while 'Awaiting signature'
  signedOn?: string; // only once 'Signed'
  expiresOn?: string; // renewal date, only once 'Signed'
  expiresInDays?: number; // only once 'Signed' — drives the "Expiring Soon" bucket
}

export type SecurityCheckStatus = 'Passed' | 'Failed' | 'Pending';

/** One document in IT/Security's security & data-access set — ISO/IEC 27001,
 *  the DPDP Act data processing agreement, and the security questionnaire
 *  (see src/data/documents.ts for why these and not SOC 2/a GDPR-style DPA).
 *  Carries its own expiry so it can feed the same Expired/≤14d/≤60d bucket
 *  tracker the signed vendor agreement already does (see Overview.tsx). */
export interface SecurityDocument {
  docId: string; // matches a DOC_TYPES id in data/documents.ts
  check: string;
  status: SecurityCheckStatus;
  expiresOn?: string; // only once 'Passed' with a validity window
  expiresInDays?: number; // only once 'Passed' with a validity window
}

export type SecurityReviewStatus = 'Not started' | 'In review' | 'Cleared';

/** IT/Security's security & data-access review — separate from the
 *  statutory-registration documents below (GST/PAN/incorporation), since a
 *  supplier can be statutorily clear while its security paperwork is still
 *  outstanding, or vice versa. */
export interface SecurityReview {
  status: SecurityReviewStatus;
  documents: SecurityDocument[];
}

/** A review track stalled past its SLA and was escalated — surfaced as a
 *  blocking banner on the record until the escalation is resolved. */
export interface Blocker {
  team: TrackLabel;
  owner: string;
  reason: string;
  slaRemainingMinutes: number;
  slaTotalMinutes: number;
  systemAction: string;
  systemActionAt: string;
  nextAction: string;
}

/** Everything that varies from one supplier's record to another. */
export interface RecordData {
  ref: string;
  name: string;
  legalName: string;
  status: string;
  statusTone: BadgeTone;
  approved: boolean;
  vendorId: string | null;
  gstin: string;
  pan: string;
  category: string;
  turnoverBand: string;
  raisedOn: string;
  /** Onboarding duration: submitted→approved for approved records, else elapsed. */
  onboarding: { label: string; value: string };
  /** Who on Procurement sent this supplier's invitation — drives Overview's
   *  Blocked by Track rollup, so a Procurement stakeholder sees suppliers they
   *  personally invited, not the whole org's pipeline. */
  invitedBy: string;
  reviewer: { name: string; avatar?: string };
  tracks: Record<TrackLabel, TrackState>;
  blocker?: Blocker;
  agreement: AgreementInfo;
  securityReview: SecurityReview;
  identityMatch: string;
  bankFields: BankField[];
  documents: DocumentRow[];
  verificationChecks: VerificationCheck[];
  reviewNotes: ReviewNote[];
  messages: CommMessage[];
  supportTickets: SupportTicket[];
  evidence: EvidenceItem[];
  history: HistoryEntry[];
  overviewKpis: { label: string; value: string }[];
  aiSummary: string;
}

export const TRACK_ORDER: TrackLabel[] = ['IT/Security', 'Finance', 'Legal'];

/** Renders an SLA overdue amount (minutes) as "Xh Ym over" — shared by the
 *  record detail's BlockedBanner and the fleet-wide Escalations queue so both
 *  read the same clock the same way. */
export function formatOverdue(minutes: number): string {
  const abs = Math.abs(minutes);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export const allTracksApproved = (r: RecordData) => TRACK_ORDER.every((t) => r.tracks[t] === 'approved');

/** A track is only "actionable" once work has actually started on it — a
 *  'pending' track (not yet opened, or blocked upstream on another track)
 *  has nothing yet for its owner to decide. */
const ACTIONABLE_STATES = ['in_review', 'stalled'] as const;

/** Which records are actionable for a role right now — the single source for
 *  both Reviewer Panel's queue and the Queue screen, so a role's "how many do
 *  I have to do" can't disagree between the two. */
export function queueForRole(role: AppRole): RecordData[] {
  const track = ROLE_DEFS[role].track;
  const records = Object.values(RECORDS);
  if (!track) {
    // No single track (e.g. Director) — full-oversight view: anything not yet
    // fully approved.
    return records.filter((r) => !r.approved);
  }
  return records.filter((r) => (ACTIONABLE_STATES as readonly string[]).includes(r.tracks[track]));
}

/** One security document from a record's set, by DOC_TYPES id. */
export function securityDoc(r: RecordData, docId: string): SecurityDocument | undefined {
  return r.securityReview.documents.find((d) => d.docId === docId);
}

/** Compact status string for a security document — used on Reviewer Panel's
 *  IT/Security card, where there's room for a label but not a full table. */
export function securityDocSummary(doc: SecurityDocument | undefined): string {
  if (!doc || doc.status === 'Pending') return 'Pending';
  if (doc.expiresInDays === undefined) return doc.status;
  return doc.expiresInDays < 0
    ? `${doc.status} · expired ${-doc.expiresInDays}d ago`
    : `${doc.status} · expires in ${doc.expiresInDays}d`;
}

/** Named reviewers per track — used to populate the "Reassign" picker on a
 *  blocked record with plausible alternates to the current owner. */
export const TEAM_MEMBERS: Record<TrackLabel, string[]> = {
  'IT/Security': ['Sarah Jenkins', 'Priya Nair'],
  Finance: ['Michael Chen', 'Ananya Kapoor'],
  Legal: ['Rahul Menon', 'Vikram Oberoi'],
};

export interface EscalationLevel {
  level: 'L1' | 'L2';
  title: string;
  name: string;
}

/**
 * Manual escalation chain per track, one rung above the automatic Lead
 * escalation already baked into a record's `blocker.systemAction`. "Escalate
 * now" climbs to L1 (the team's Director) on its first two clicks; a third
 * click without a response skips straight to L2 (the team's executive) —
 * there's no point re-escalating to the same person a third time, so this is
 * also the hard ceiling: once at L2 there's nowhere further to escalate to.
 */
export const ESCALATION_CHAIN: Record<TrackLabel, EscalationLevel[]> = {
  'IT/Security': [
    { level: 'L1', title: 'IT/Security Director', name: 'Rohan Malik' },
    { level: 'L2', title: 'Chief Information Security Officer', name: 'Ritu Sharma' },
  ],
  Finance: [
    { level: 'L1', title: 'Finance Director', name: 'Karan Bhatt' },
    { level: 'L2', title: 'Chief Financial Officer', name: 'Meera Iyer' },
  ],
  Legal: [
    { level: 'L1', title: 'Legal Director', name: 'Farah Khan' },
    { level: 'L2', title: 'General Counsel', name: 'Arjun Nair' },
  ],
};

/** Which level a manual "Escalate now" click lands on, given how many manual
 *  escalations already happened on this track (0 = none yet). */
export function escalationLevelFor(team: TrackLabel, priorEscalations: number): EscalationLevel {
  const chain = ESCALATION_CHAIN[team];
  return priorEscalations + 1 >= 3 ? chain[1] : chain[0];
}

const REVIEWER_AVATAR =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuCkuWFXO2LU5Q5zgW8KNgsRfEMYFRRIdjnzrx0YsfuKrVEtLdcRzh578KXpnXX6Z5Inpds2qeopoMdip5zcBKZzlptzI1qqK_Xv_nbI4vlGTb0-5ftmL0OkR3M8EWK7ZoKwRu3JmCNxcZqKLDymgIXa6zcpWnWxIFpBLkjosoceHTKsjedRNdey-1nuuGlilTTWGZilZIz5Qb2lpwfWmh9291AAZ6QyrUioz3v4i4CNgrQEkCK5wSuj';

// --- Records dataset (would come from your API layer) ---------------------

const CONTOSO: RecordData = {
  ref: 'APP-2024-08924',
  name: 'Contoso Heavy Industries',
  legalName: 'Contoso Heavy Industries Pvt Ltd',
  status: 'In Review',
  statusTone: 'info',
  approved: false,
  vendorId: null,
  gstin: '27AABCC1234M1Z8',
  pan: 'AABCC1234M',
  category: 'Industrial Mfg',
  turnoverBand: 'Large (>₹250 Cr)',
  raisedOn: 'Jul 15, 2026',
  onboarding: { label: 'In review', value: '14 days' },
  invitedBy: 'Anita Rao',
  reviewer: { name: 'Sarah Jenkins', avatar: REVIEWER_AVATAR },
  tracks: { 'IT/Security': 'stalled', Finance: 'approved', Legal: 'in_review' },
  blocker: {
    team: 'IT/Security',
    owner: 'Sarah Jenkins',
    reason: 'IT/Security review has breached its SLA. No response after two reminders.',
    slaRemainingMinutes: -37,
    slaTotalMinutes: 240,
    systemAction: 'Escalated to IT/Security Lead — Priya Nair',
    systemActionAt: '12 minutes ago',
    nextAction: 'Awaiting IT/Security Lead response',
  },
  agreement: {
    status: 'Awaiting signature',
    version: 'v1',
    signatory: 'Contoso Heavy Industries Pvt Ltd — Authorized Signatory',
    sentOn: 'Today, 9:20 AM',
    daysOutstanding: 1,
  },
  securityReview: {
    status: 'In review',
    documents: [
      { docId: 'iso27001', check: 'Certificate active, issued by accredited body', status: 'Failed', expiresOn: 'Aug 07, 2026', expiresInDays: -6 },
      { docId: 'dpdp_dpa', check: 'Signed by authorized signatory', status: 'Pending' },
      { docId: 'security_questionnaire', check: 'CERT-In breach-reporting acknowledgement on file', status: 'Passed' },
    ],
  },
  identityMatch: '98%',
  bankFields: [
    { label: 'Bank Name', value: 'HDFC Bank' },
    { label: 'IFSC Code', value: 'HDFC0001234', mono: true },
    { label: 'Account Number', value: 'XXXXXX4420', mono: true },
    { label: 'Account Holder', value: 'Contoso Heavy Industries Pvt Ltd' },
  ],
  documents: [
    { type: 'GST Certificate', icon: 'description', uploaded: 'Jul 15, 2026', status: 'Verified' },
    { type: 'PAN Card', icon: 'badge', uploaded: 'Jul 15, 2026', status: 'Verified' },
    { type: 'Incorporation Documents', icon: 'corporate_fare', uploaded: 'Jul 15, 2026', status: 'In Review' },
    { type: 'ISO/IEC 27001 Certificate', icon: 'verified_user', uploaded: 'Jul 15, 2026', status: 'In Review' },
    { type: 'DPDP Act DPA', icon: 'privacy_tip', uploaded: 'Not yet uploaded', status: 'Missing' },
    { type: 'Security Questionnaire', icon: 'checklist', uploaded: 'Jul 16, 2026', status: 'Verified' },
  ],
  verificationChecks: [
    { label: 'GSTIN registration', method: 'GST Network lookup', status: 'Verified', checkedAt: 'Jul 15, 10:05' },
    { label: 'PAN', method: 'Derived from GSTIN', status: 'Verified', checkedAt: 'Jul 15, 10:05' },
    { label: 'Bank account', method: 'Account name-match (NPCI)', status: 'Verified', checkedAt: 'Jul 15, 10:12' },
    { label: 'Legal name match', method: 'GST Network & MCA registry', status: 'Verified', checkedAt: 'Jul 15, 10:06' },
    { label: 'Incorporation document', method: 'Manual document review', status: 'Pending', checkedAt: '—' },
    { label: 'ISO/IEC 27001 certificate', method: 'Certificate registry check', status: 'Failed', checkedAt: 'Aug 13, 09:00' },
    { label: 'DPDP Act data processing agreement', method: 'Signatory verification', status: 'Pending', checkedAt: '—' },
    { label: 'Security questionnaire', method: 'CERT-In breach-reporting acknowledgement', status: 'Verified', checkedAt: 'Jul 16, 11:30' },
  ],
  reviewNotes: [
    {
      team: 'IT/Security',
      reviewer: 'Sarah Jenkins',
      decision: 'Blocked',
      note: 'GSTIN, PAN and legal name verified. The incorporation document review has gone unanswered past its SLA — escalated to the IT/Security Lead. Separately, their ISO/IEC 27001 certificate expired Aug 7 and needs renewal before sign-off.',
      at: 'Today, 10:42 AM',
    },
    {
      team: 'Finance',
      reviewer: 'Michael Chen',
      decision: 'Approved',
      note: 'Bank account confirmed via NPCI name-match. Account holder name matches the registered legal name.',
      at: 'Jul 15, 4:10 PM',
    },
    {
      team: 'Legal',
      reviewer: 'Rahul Menon',
      decision: 'Pending',
      note: 'Vendor agreement (v1) issued for e-signature. Awaiting the supplier’s signature — 1 day outstanding.',
      at: 'Today, 9:20 AM',
    },
  ],
  messages: [
    {
      team: 'Finance',
      name: 'Michael Chen',
      at: 'Jul 15, 11:00 AM',
      body: 'Bank account cleared via NPCI name-match — no exceptions. Finance track approved.',
    },
    {
      team: 'IT/Security',
      name: 'Priya Nair',
      at: 'Jul 15, 2:30 PM',
      body: 'Incorporation document is with me for review. Queried the supplier for a clearer scan via Support (TIC-4471); holding IT/Security sign-off until it lands.',
    },
  ],
  supportTickets: [
    { id: 'TIC-4471', subject: 'Trouble uploading incorporation document', status: 'Closed', updated: 'Jul 15' },
    { id: 'TIC-4468', subject: 'GSTIN shows pending verification', status: 'Closed', updated: 'Jul 15' },
  ],
  evidence: [
    { label: 'GST Network lookup response', kind: 'Verification report', source: 'GST Network', date: 'Jul 15', icon: 'verified' },
    { label: 'Bank account validation response', kind: 'Name-match report', source: 'NPCI', date: 'Jul 15', icon: 'account_balance' },
    { label: 'GST Certificate.pdf', kind: 'Uploaded document', source: 'Supplier', date: 'Jul 15', icon: 'description' },
    { label: 'Identity match report', kind: 'KYC report', source: 'Stripe Identity', date: 'Jul 15', icon: 'fingerprint' },
  ],
  history: [
    { at: '12 minutes ago', actor: 'System', event: 'SLA breached — escalated to IT/Security Lead Priya Nair' },
    { at: 'Today, 10:42 AM', actor: 'Sarah Jenkins', event: 'IT/Security reviewing incorporation document' },
    { at: 'Today, 9:20 AM', actor: 'Rahul Menon', event: 'Legal issued vendor agreement for e-signature' },
    { at: 'Jul 15, 4:10 PM', actor: 'Michael Chen', event: 'Finance approved bank account verification' },
    { at: 'Jul 15, 3:15 PM', actor: 'Supplier', event: 'Incorporation document uploaded' },
    { at: 'Jul 15, 10:12 AM', actor: 'System', event: 'Bank account verified via NPCI name-match' },
    { at: 'Jul 15, 10:05 AM', actor: 'System', event: 'GSTIN and PAN verified against GST Network' },
    { at: 'Jul 15, 9:02 AM', actor: 'System', event: 'Entered Review — IT/Security, finance and legal tracks opened' },
    { at: 'Jul 15, 9:00 AM', actor: 'System', event: 'Onboarding application received' },
    { at: 'Jul 15, 3:40 PM', actor: 'Anita Rao', event: 'Invitation sent to Contoso Heavy Industries' },
    { at: 'Jul 15, 11:20 AM', actor: 'Anita Rao', event: 'Sourcing picked up the request' },
    { at: 'Jul 15, 9:00 AM', actor: 'Rohan Gupta', event: 'Product request PR-8924 raised' },
  ],
  overviewKpis: [
    { label: 'Current stage', value: 'Review' },
    { label: 'Review tracks', value: '1 / 3 approved' },
    { label: 'Identity match', value: '98%' },
    { label: 'Days in review', value: '14' },
  ],
  aiSummary:
    'Contoso Heavy Industries is a large industrial-manufacturing supplier currently under review. Finance has approved the bank account. IT/Security has breached its SLA on the incorporation document and was auto-escalated to the IT/Security Lead; legal is awaiting the signed vendor agreement in parallel. Final approval is gated on all three.',
};

const TECHNOVA: RecordData = {
  ref: 'APP-2024-08815',
  name: 'TechNova Solutions',
  legalName: 'TechNova Solutions Ltd',
  status: 'Active',
  statusTone: 'success',
  approved: true,
  vendorId: 'V-100482',
  gstin: '27AAACT2727Q1Z7',
  pan: 'AAACT2727Q',
  category: 'Information Technology',
  turnoverBand: 'Mid (₹50–250 Cr)',
  raisedOn: 'Sep 07, 2025',
  onboarding: { label: 'Onboarded in', value: '9 days' },
  invitedBy: 'Anita Rao',
  reviewer: { name: 'Sarah Jenkins', avatar: REVIEWER_AVATAR },
  tracks: { 'IT/Security': 'approved', Finance: 'approved', Legal: 'approved' },
  agreement: {
    status: 'Signed',
    version: 'v2 (Final)',
    signatory: 'TechNova Solutions Ltd — Authorized Signatory',
    signedOn: 'Sep 15, 2025',
    expiresOn: 'Sep 15, 2026', // annual renewal — recomputed relative to today, not shifted from the original 46-day gap
    expiresInDays: 33,
  },
  securityReview: {
    status: 'Cleared',
    documents: [
      { docId: 'iso27001', check: 'Certificate active, issued by accredited body', status: 'Passed', expiresOn: 'Jun 18, 2027', expiresInDays: 309 },
      { docId: 'dpdp_dpa', check: 'Signed by authorized signatory', status: 'Passed' },
      { docId: 'security_questionnaire', check: 'CERT-In breach-reporting acknowledgement on file', status: 'Passed' },
    ],
  },
  identityMatch: '99%',
  bankFields: [
    { label: 'Bank Name', value: 'ICICI Bank' },
    { label: 'IFSC Code', value: 'ICIC0000456', mono: true },
    { label: 'Account Number', value: 'XXXXXX7781', mono: true },
    { label: 'Account Holder', value: 'TechNova Solutions Ltd' },
  ],
  documents: [
    { type: 'GST Certificate', icon: 'description', uploaded: 'Sep 07, 2025', status: 'Verified' },
    { type: 'PAN Card', icon: 'badge', uploaded: 'Sep 07, 2025', status: 'Verified' },
    { type: 'Incorporation Documents', icon: 'corporate_fare', uploaded: 'Sep 08, 2025', status: 'Verified' },
    { type: 'ISO/IEC 27001 Certificate', icon: 'verified_user', uploaded: 'Sep 10, 2025', status: 'Verified' },
    { type: 'DPDP Act DPA', icon: 'privacy_tip', uploaded: 'Sep 11, 2025', status: 'Verified' },
    { type: 'Security Questionnaire', icon: 'checklist', uploaded: 'Sep 08, 2025', status: 'Verified' },
  ],
  verificationChecks: [
    { label: 'GSTIN registration', method: 'GST Network lookup', status: 'Verified', checkedAt: 'Sep 08, 09:40' },
    { label: 'PAN', method: 'Derived from GSTIN', status: 'Verified', checkedAt: 'Sep 08, 09:40' },
    { label: 'Bank account', method: 'Account name-match (NPCI)', status: 'Verified', checkedAt: 'Sep 09, 11:20' },
    { label: 'Legal name match', method: 'GST Network & MCA registry', status: 'Verified', checkedAt: 'Sep 08, 09:41' },
    { label: 'Incorporation document', method: 'Manual document review', status: 'Verified', checkedAt: 'Sep 12, 15:05' },
    { label: 'ISO/IEC 27001 certificate', method: 'Certificate registry check', status: 'Verified', checkedAt: 'Sep 10, 10:00' },
    { label: 'DPDP Act data processing agreement', method: 'Signatory verification', status: 'Verified', checkedAt: 'Sep 11, 14:30' },
    { label: 'Security questionnaire', method: 'CERT-In breach-reporting acknowledgement', status: 'Verified', checkedAt: 'Sep 08, 16:00' },
  ],
  reviewNotes: [
    {
      team: 'IT/Security',
      reviewer: 'Sarah Jenkins',
      decision: 'Approved',
      note: 'All statutory documents verified. GSTIN, PAN, legal name and incorporation all clear.',
      at: 'Sep 12, 3:10 PM',
    },
    {
      team: 'Finance',
      reviewer: 'Michael Chen',
      decision: 'Approved',
      note: 'Bank account confirmed via NPCI name-match. No adverse findings.',
      at: 'Sep 09, 11:30 AM',
    },
    {
      team: 'Legal',
      reviewer: 'Rahul Menon',
      decision: 'Approved',
      note: 'Vendor agreement signed and countersigned. Filed to the contract registry.',
      at: 'Sep 15, 5:45 PM',
    },
  ],
  messages: [
    {
      team: 'Legal',
      name: 'Rahul Menon',
      at: 'Sep 15, 5:45 PM',
      body: 'Signed vendor agreement reviewed and filed to the contract registry. Legal track approved.',
    },
    {
      team: 'IT/Security',
      name: 'Deepa Iyer',
      at: 'Sep 16, 9:30 AM',
      body: 'All three tracks cleared. Approving the vendor — Vendor ID V-100482 issued to ERP.',
    },
  ],
  supportTickets: [
    { id: 'TIC-4402', subject: 'Confirming IFSC on file', status: 'Closed', updated: 'Sep 09' },
  ],
  evidence: [
    { label: 'GST Network lookup response', kind: 'Verification report', source: 'GST Network', date: 'Sep 08', icon: 'verified' },
    { label: 'Bank account validation response', kind: 'Name-match report', source: 'NPCI', date: 'Sep 09', icon: 'account_balance' },
    { label: 'Signed vendor agreement.pdf', kind: 'Executed agreement', source: 'DocuSign', date: 'Sep 15', icon: 'gavel' },
    { label: 'Approval certificate.pdf', kind: 'Onboarding approval', source: 'Northwind', date: 'Sep 16', icon: 'workspace_premium' },
  ],
  history: [
    { at: 'Sep 16, 9:30 AM', actor: 'Deepa Iyer', event: 'Vendor approved — Vendor ID V-100482 issued' },
    { at: 'Sep 15, 5:45 PM', actor: 'Rahul Menon', event: 'Legal approved signed vendor agreement' },
    { at: 'Sep 12, 3:10 PM', actor: 'Sarah Jenkins', event: 'IT/Security approved statutory documents' },
    { at: 'Sep 09, 11:30 AM', actor: 'Michael Chen', event: 'Finance approved bank account verification' },
    { at: 'Sep 08, 9:40 AM', actor: 'System', event: 'GSTIN and PAN verified against GST Network' },
    { at: 'Sep 07, 9:00 AM', actor: 'System', event: 'Onboarding application received' },
    { at: 'Sep 08, 9:30 AM', actor: 'Anita Rao', event: 'Invitation sent to TechNova Solutions' },
    { at: 'Sep 07, 1:15 PM', actor: 'Anita Rao', event: 'Sourcing picked up the request' },
    { at: 'Sep 07, 10:00 AM', actor: 'Rohan Gupta', event: 'Product request PR-8710 raised' },
  ],
  overviewKpis: [
    { label: 'Current stage', value: 'Approved' },
    { label: 'Review tracks', value: '3 / 3 approved' },
    { label: 'Identity match', value: '99%' },
    { label: 'Onboarded in', value: '9 days' },
  ],
  aiSummary:
    'TechNova Solutions is an approved, active IT supplier. All three tracks — IT/Security, finance and legal — are signed off, and Vendor ID V-100482 has been issued for purchase orders. Onboarding completed in 9 days.',
};

const GLOBETREK: RecordData = {
  ref: 'APP-2024-08841',
  name: 'GlobeTrek Logistics',
  legalName: 'GlobeTrek Logistics Pvt Ltd',
  status: 'In Review',
  statusTone: 'info',
  approved: false,
  vendorId: null,
  gstin: '29AABCG1234K1Z2',
  pan: 'AABCG1234K',
  category: 'Freight & Logistics',
  turnoverBand: 'Small (<₹50 Cr)',
  raisedOn: 'Jul 27, 2026',
  onboarding: { label: 'In review', value: '6 days' },
  invitedBy: 'Kabir Desai',
  reviewer: { name: 'Sarah Jenkins', avatar: REVIEWER_AVATAR },
  tracks: { 'IT/Security': 'in_review', Finance: 'approved', Legal: 'pending' },
  agreement: {
    status: 'Not sent',
    version: '—',
    signatory: '—',
  },
  securityReview: {
    status: 'In review',
    documents: [
      { docId: 'iso27001', check: 'Certificate active, issued by accredited body', status: 'Pending' },
      { docId: 'dpdp_dpa', check: 'Signed by authorized signatory', status: 'Passed' },
      { docId: 'security_questionnaire', check: 'CERT-In breach-reporting acknowledgement on file', status: 'Pending' },
    ],
  },
  identityMatch: '95%',
  bankFields: [
    { label: 'Bank Name', value: 'Axis Bank' },
    { label: 'IFSC Code', value: 'UTIB0002210', mono: true },
    { label: 'Account Number', value: 'XXXXXX3092', mono: true },
    { label: 'Account Holder', value: 'GlobeTrek Logistics Pvt Ltd' },
  ],
  documents: [
    { type: 'GST Certificate', icon: 'description', uploaded: 'Jul 27, 2026', status: 'Verified' },
    { type: 'PAN Card', icon: 'badge', uploaded: 'Jul 27, 2026', status: 'Verified' },
    { type: 'Incorporation Documents', icon: 'corporate_fare', uploaded: 'Jul 28, 2026', status: 'In Review' },
    { type: 'ISO/IEC 27001 Certificate', icon: 'verified_user', uploaded: 'Not yet uploaded', status: 'Missing' },
    { type: 'DPDP Act DPA', icon: 'privacy_tip', uploaded: 'Jul 29, 2026', status: 'Verified' },
    { type: 'Security Questionnaire', icon: 'checklist', uploaded: 'Not yet uploaded', status: 'Missing' },
  ],
  verificationChecks: [
    { label: 'GSTIN registration', method: 'GST Network lookup', status: 'Verified', checkedAt: 'Jul 27, 14:20' },
    { label: 'PAN', method: 'Derived from GSTIN', status: 'Verified', checkedAt: 'Jul 27, 14:20' },
    { label: 'Bank account', method: 'Account name-match (NPCI)', status: 'Verified', checkedAt: 'Jul 28, 10:05' },
    { label: 'Legal name match', method: 'GST Network & MCA registry', status: 'Verified', checkedAt: 'Jul 27, 14:22' },
    { label: 'Incorporation document', method: 'Manual document review', status: 'Pending', checkedAt: '—' },
    { label: 'ISO/IEC 27001 certificate', method: 'Certificate registry check', status: 'Pending', checkedAt: '—' },
    { label: 'DPDP Act data processing agreement', method: 'Signatory verification', status: 'Verified', checkedAt: 'Jul 29, 09:15' },
    { label: 'Security questionnaire', method: 'CERT-In breach-reporting acknowledgement', status: 'Pending', checkedAt: '—' },
  ],
  reviewNotes: [
    {
      team: 'IT/Security',
      reviewer: 'Sarah Jenkins',
      decision: 'Pending',
      note: 'Incorporation certificate is legible but the registered address differs from the GST record — querying the supplier before clearing.',
      at: 'Jul 30, 11:15 AM',
    },
    {
      team: 'Finance',
      reviewer: 'Michael Chen',
      decision: 'Approved',
      note: 'Bank account confirmed via NPCI name-match. Account holder matches the legal name.',
      at: 'Jul 28, 10:20 AM',
    },
    {
      team: 'Legal',
      reviewer: 'Unassigned',
      decision: 'Pending',
      note: 'Vendor agreement not yet issued — held until IT/Security resolves the address discrepancy.',
      at: '—',
    },
  ],
  messages: [
    {
      team: 'Finance',
      name: 'Michael Chen',
      at: 'Jul 28, 3:10 PM',
      body: 'Bank account name-match passed. Finance track approved.',
    },
    {
      team: 'IT/Security',
      name: 'Priya Nair',
      at: 'Jul 30, 11:20 AM',
      body: 'Registered address on the incorporation certificate differs from the GST record. Raised a query to the supplier via Support (TIC-4490) and requested a re-upload; holding IT/Security sign-off until resolved. Legal track not opened yet.',
    },
  ],
  supportTickets: [
    { id: 'TIC-4490', subject: 'Which address should the certificate show?', status: 'Answered', updated: 'Jul 30' },
  ],
  evidence: [
    { label: 'GST Network lookup response', kind: 'Verification report', source: 'GST Network', date: 'Jul 27', icon: 'verified' },
    { label: 'Bank account validation response', kind: 'Name-match report', source: 'NPCI', date: 'Jul 28', icon: 'account_balance' },
    { label: 'Incorporation certificate.pdf', kind: 'Uploaded document', source: 'Supplier', date: 'Jul 28', icon: 'description' },
  ],
  history: [
    { at: 'Jul 30, 11:15 AM', actor: 'Sarah Jenkins', event: 'IT/Security queried address discrepancy' },
    { at: 'Jul 28, 10:20 AM', actor: 'Michael Chen', event: 'Finance approved bank account verification' },
    { at: 'Jul 28, 10:05 AM', actor: 'System', event: 'Bank account verified via NPCI name-match' },
    { at: 'Jul 27, 2:20 PM', actor: 'System', event: 'GSTIN and PAN verified against GST Network' },
    { at: 'Jul 27, 9:10 AM', actor: 'System', event: 'Entered Review — IT/Security and finance tracks opened' },
    { at: 'Jul 27, 9:00 AM', actor: 'System', event: 'Onboarding application received' },
    { at: 'Jul 24, 9:30 AM', actor: 'Kabir Desai', event: 'Invitation sent to GlobeTrek Logistics' },
    { at: 'Jul 22, 4:10 PM', actor: 'Kabir Desai', event: 'Sourcing picked up the request' },
    { at: 'Jul 22, 11:00 AM', actor: 'Rohan Gupta', event: 'Product request PR-8842 raised' },
  ],
  overviewKpis: [
    { label: 'Current stage', value: 'Review' },
    { label: 'Review tracks', value: '1 / 3 approved' },
    { label: 'Identity match', value: '95%' },
    { label: 'Days in review', value: '6' },
  ],
  aiSummary:
    'GlobeTrek Logistics is a freight & logistics supplier under review. Finance has approved the bank account. IT/Security has queried an address mismatch on the incorporation certificate; the legal track has not opened yet. Final approval is gated on all three.',
};

const ASTER: RecordData = {
  ref: 'APP-2024-08972',
  name: 'Aster Chemicals',
  legalName: 'Aster Chemicals Pvt Ltd',
  status: 'In Review',
  statusTone: 'info',
  approved: false,
  vendorId: null,
  gstin: '24AAECA5521P1Z9',
  pan: 'AAECA5521P',
  category: 'Chemicals & Materials',
  turnoverBand: 'Mid (₹50–250 Cr)',
  raisedOn: 'Aug 02, 2026',
  onboarding: { label: 'In review', value: '2 days' },
  invitedBy: 'Anita Rao',
  reviewer: { name: 'Sarah Jenkins', avatar: REVIEWER_AVATAR },
  tracks: { 'IT/Security': 'in_review', Finance: 'approved', Legal: 'pending' },
  agreement: {
    status: 'Not sent',
    version: '—',
    signatory: '—',
  },
  securityReview: {
    status: 'In review',
    documents: [
      { docId: 'iso27001', check: 'Certificate active, issued by accredited body', status: 'Passed', expiresOn: 'Sep 20, 2026', expiresInDays: 38 },
      { docId: 'dpdp_dpa', check: 'Signed by authorized signatory', status: 'Passed' },
      { docId: 'security_questionnaire', check: 'CERT-In breach-reporting acknowledgement on file', status: 'Pending' },
    ],
  },
  identityMatch: '97%',
  bankFields: [
    { label: 'Bank Name', value: 'Kotak Mahindra Bank' },
    { label: 'IFSC Code', value: 'KKBK0001234', mono: true },
    { label: 'Account Number', value: 'XXXXXX6613', mono: true },
    { label: 'Account Holder', value: 'Aster Chemicals Pvt Ltd' },
  ],
  documents: [
    { type: 'GST Certificate', icon: 'description', uploaded: 'Aug 02, 2026', status: 'Verified' },
    { type: 'PAN Card', icon: 'badge', uploaded: 'Aug 02, 2026', status: 'Verified' },
    { type: 'Incorporation Documents', icon: 'corporate_fare', uploaded: 'Aug 02, 2026', status: 'In Review' },
    { type: 'ISO/IEC 27001 Certificate', icon: 'verified_user', uploaded: 'Aug 02, 2026', status: 'Verified' },
    { type: 'DPDP Act DPA', icon: 'privacy_tip', uploaded: 'Aug 03, 2026', status: 'Verified' },
    { type: 'Security Questionnaire', icon: 'checklist', uploaded: 'Not yet uploaded', status: 'Missing' },
  ],
  verificationChecks: [
    { label: 'GSTIN registration', method: 'GST Network lookup', status: 'Verified', checkedAt: 'Aug 02, 10:15' },
    { label: 'PAN', method: 'Derived from GSTIN', status: 'Verified', checkedAt: 'Aug 02, 10:15' },
    { label: 'Bank account', method: 'Account name-match (NPCI)', status: 'Verified', checkedAt: 'Aug 02, 11:02' },
    { label: 'Legal name match', method: 'GST Network & MCA registry', status: 'Verified', checkedAt: 'Aug 02, 10:16' },
    { label: 'Incorporation document', method: 'Manual document review', status: 'Pending', checkedAt: '—' },
    { label: 'ISO/IEC 27001 certificate', method: 'Certificate registry check', status: 'Verified', checkedAt: 'Aug 02, 12:00' },
    { label: 'DPDP Act data processing agreement', method: 'Signatory verification', status: 'Verified', checkedAt: 'Aug 03, 10:40' },
    { label: 'Security questionnaire', method: 'CERT-In breach-reporting acknowledgement', status: 'Pending', checkedAt: '—' },
  ],
  reviewNotes: [
    {
      team: 'IT/Security',
      reviewer: 'Sarah Jenkins',
      decision: 'Pending',
      note: 'GSTIN, PAN and legal name verified with no discrepancies. Incorporation document is in queue for manual review — nothing flagged so far.',
      at: 'Aug 03, 9:40 AM',
    },
    {
      team: 'Finance',
      reviewer: 'Michael Chen',
      decision: 'Approved',
      note: 'Bank account confirmed via NPCI name-match. Account holder name matches the registered legal name.',
      at: 'Aug 02, 3:20 PM',
    },
    {
      team: 'Legal',
      reviewer: 'Unassigned',
      decision: 'Pending',
      note: 'Vendor agreement not yet issued — held until IT/Security clears the incorporation document review.',
      at: '—',
    },
  ],
  messages: [
    {
      team: 'Finance',
      name: 'Michael Chen',
      at: 'Aug 02, 3:20 PM',
      body: 'Bank account name-match passed, no exceptions. Finance track approved.',
    },
  ],
  supportTickets: [],
  evidence: [
    { label: 'GST Network lookup response', kind: 'Verification report', source: 'GST Network', date: 'Aug 02', icon: 'verified' },
    { label: 'Bank account validation response', kind: 'Name-match report', source: 'NPCI', date: 'Aug 02', icon: 'account_balance' },
    { label: 'GST Certificate.pdf', kind: 'Uploaded document', source: 'Supplier', date: 'Aug 02', icon: 'description' },
  ],
  history: [
    { at: 'Aug 03, 9:40 AM', actor: 'Sarah Jenkins', event: 'IT/Security reviewing incorporation document' },
    { at: 'Aug 02, 3:20 PM', actor: 'Michael Chen', event: 'Finance approved bank account verification' },
    { at: 'Aug 02, 11:02 AM', actor: 'System', event: 'Bank account verified via NPCI name-match' },
    { at: 'Aug 02, 10:15 AM', actor: 'System', event: 'GSTIN and PAN verified against GST Network' },
    { at: 'Aug 02, 9:05 AM', actor: 'System', event: 'Entered Review — IT/Security and finance tracks opened' },
    { at: 'Aug 02, 9:00 AM', actor: 'System', event: 'Onboarding application received' },
    { at: 'Jul 29, 9:00 AM', actor: 'Anita Rao', event: 'Invitation sent to Aster Chemicals' },
    { at: 'Jul 26, 3:40 PM', actor: 'Anita Rao', event: 'Sourcing picked up the request' },
    { at: 'Jul 26, 10:00 AM', actor: 'Rohan Gupta', event: 'Product request PR-8901 raised' },
  ],
  overviewKpis: [
    { label: 'Current stage', value: 'Review' },
    { label: 'Review tracks', value: '1 / 3 approved' },
    { label: 'Identity match', value: '97%' },
    { label: 'Days in review', value: '2' },
  ],
  aiSummary:
    'Aster Chemicals is a chemicals & materials supplier under review. Finance has approved the bank account with no exceptions. IT/Security has verified GSTIN, PAN and legal name and is completing manual review of the incorporation document — nothing flagged so far. Legal has not opened yet, pending IT/Security sign-off.',
};

const MERIDIAN: RecordData = {
  ref: 'APP-2024-08990',
  name: 'Meridian Foods',
  legalName: 'Meridian Foods Private Limited',
  status: 'Onboarding',
  statusTone: 'warning',
  approved: false,
  vendorId: null,
  gstin: '27AABCM4567P1Z3',
  pan: 'AABCM4567P',
  category: 'Food & Beverage',
  turnoverBand: 'Small (<₹50 Cr)',
  raisedOn: 'Aug 07, 2026',
  onboarding: { label: 'In onboarding', value: '5 days' },
  invitedBy: 'Anita Rao',
  reviewer: { name: 'Sarah Jenkins', avatar: REVIEWER_AVATAR },
  tracks: { 'IT/Security': 'pending', Finance: 'pending', Legal: 'pending' },
  agreement: {
    status: 'Not sent',
    version: '—',
    signatory: '—',
  },
  securityReview: {
    status: 'Not started',
    documents: [
      { docId: 'iso27001', check: 'Certificate active, issued by accredited body', status: 'Pending' },
      { docId: 'dpdp_dpa', check: 'Signed by authorized signatory', status: 'Pending' },
      { docId: 'security_questionnaire', check: 'CERT-In breach-reporting acknowledgement on file', status: 'Pending' },
    ],
  },
  identityMatch: '—',
  bankFields: [
    { label: 'Bank Name', value: 'Not added yet' },
    { label: 'Account Holder', value: 'Not added yet' },
  ],
  documents: [
    { type: 'GST Certificate', icon: 'description', uploaded: 'Not yet uploaded', status: 'In Review' },
    { type: 'PAN Card', icon: 'badge', uploaded: 'Not yet uploaded', status: 'In Review' },
    { type: 'Incorporation Documents', icon: 'corporate_fare', uploaded: 'Not yet uploaded', status: 'In Review' },
    { type: 'ISO/IEC 27001 Certificate', icon: 'verified_user', uploaded: 'Not yet uploaded', status: 'Missing' },
    { type: 'DPDP Act DPA', icon: 'privacy_tip', uploaded: 'Not yet uploaded', status: 'Missing' },
    { type: 'Security Questionnaire', icon: 'checklist', uploaded: 'Not yet uploaded', status: 'Missing' },
  ],
  verificationChecks: [
    { label: 'GSTIN registration', method: 'GST Network lookup', status: 'Pending', checkedAt: '—' },
    { label: 'PAN', method: 'Derived from GSTIN', status: 'Pending', checkedAt: '—' },
    { label: 'Bank account', method: 'Account name-match (NPCI)', status: 'Pending', checkedAt: '—' },
  ],
  reviewNotes: [
    {
      team: 'IT/Security',
      reviewer: 'Unassigned',
      decision: 'Pending',
      note: 'Review not yet opened — awaiting the supplier to finish and submit their onboarding application.',
      at: '—',
    },
    {
      team: 'Finance',
      reviewer: 'Unassigned',
      decision: 'Pending',
      note: 'Review not yet opened — awaiting the supplier to finish and submit their onboarding application.',
      at: '—',
    },
    {
      team: 'Legal',
      reviewer: 'Unassigned',
      decision: 'Pending',
      note: 'Review not yet opened — awaiting the supplier to finish and submit their onboarding application.',
      at: '—',
    },
  ],
  messages: [],
  supportTickets: [],
  evidence: [
    { label: 'Company details step', kind: 'Onboarding step completed', source: 'Supplier', date: 'Aug 08', icon: 'domain' },
    { label: 'Rate card step', kind: 'Onboarding step completed', source: 'Supplier', date: 'Aug 08', icon: 'request_quote' },
  ],
  history: [
    { at: 'Aug 08, 2026 · 10:00 AM', actor: 'Meridian Foods', event: 'Completed the rate card step' },
    { at: 'Aug 08, 2026 · 9:15 AM', actor: 'Meridian Foods', event: 'Completed the company details step' },
    { at: 'Aug 07, 2026 · 9:30 AM', actor: 'Meridian Foods', event: 'Accepted the invitation and started onboarding' },
    { at: 'Aug 07, 2026 · 9:00 AM', actor: 'Anita Rao', event: 'Invitation sent to Meridian Foods' },
    { at: 'Aug 07, 2026 · 2:00 PM', actor: 'Anita Rao', event: 'Sourcing picked up the request' },
    { at: 'Aug 07, 2026 · 9:30 AM', actor: 'Rohan Gupta', event: 'Product request PR-8988 raised' },
  ],
  overviewKpis: [
    { label: 'Current stage', value: 'Onboarding' },
    { label: 'Review tracks', value: 'Not started' },
    { label: 'Identity match', value: '—' },
    { label: 'Days in onboarding', value: '5' },
  ],
  aiSummary:
    'Meridian Foods is mid-way through onboarding registration — company details and the rate card are done, but the application hasn’t been submitted yet. No review track has opened: IT/Security, finance and legal all start once the supplier submits their statutory documents.',
};

export const RECORDS: Record<string, RecordData> = {
  [CONTOSO.ref]: CONTOSO,
  [TECHNOVA.ref]: TECHNOVA,
  [GLOBETREK.ref]: GLOBETREK,
  [ASTER.ref]: ASTER,
  [MERIDIAN.ref]: MERIDIAN,
};

export const DEFAULT_RECORD = CONTOSO;
