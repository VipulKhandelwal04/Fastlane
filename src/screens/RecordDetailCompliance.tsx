import { createContext, useContext, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ROLE_DEFS, useRole, canSeeTab, canSeeBankDetails, type AppRole } from '../data/roles';
import { useOnboarding } from '../data/onboardingProgress';
import { DOC_TYPES, docLabel } from '../data/documents';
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
 * Review stage worked as three PARALLEL tracks — Compliance (statutory), Finance
 * (bank) and Legal (agreement); final approval needs all three, and once granted
 * a Vendor ID is issued for ERP/PO. The phase spine, tracks, approvals, actions
 * and onboarding duration all derive from the record's state, so an Approved
 * supplier reads as done rather than mid-review.
 */

// --- Types ----------------------------------------------------------------

type DocStatus = 'Verified' | 'In Review' | 'Missing';
type ApprovalState = 'done' | 'current' | 'locked';
type StageState = 'done' | 'current' | 'upcoming';
type TrackState = 'approved' | 'in_review' | 'pending';
type TrackLabel = 'Compliance' | 'Finance' | 'Legal';

interface DocumentRow {
  type: string;
  icon: string;
  uploaded: string;
  status: DocStatus;
}

interface BankField {
  label: string;
  value: string;
  mono?: boolean;
}

type CheckStatus = 'Verified' | 'Failed' | 'Pending';
interface VerificationCheck {
  label: string;
  method: string;
  status: CheckStatus;
  checkedAt: string;
}

type ReviewDecision = 'Approved' | 'Pending' | 'Blocked';
interface ReviewNote {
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
interface CommMessage {
  team: TrackLabel;
  name: string;
  at: string;
  body: string;
}

type TicketStatus = 'Open' | 'Answered' | 'Closed';
interface SupportTicket {
  id: string;
  subject: string;
  status: TicketStatus;
  updated: string;
}

interface EvidenceItem {
  label: string;
  kind: string;
  source: string;
  date: string;
  icon: string;
}

interface HistoryEntry {
  at: string;
  actor: string;
  event: string;
}

interface TimelineEvent {
  time: string;
  text: string;
  current?: boolean;
}

/** Everything that varies from one supplier's record to another. */
interface RecordData {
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
  reviewer: { name: string; avatar?: string };
  tracks: Record<TrackLabel, TrackState>;
  identityMatch: string;
  bankFields: BankField[];
  documents: DocumentRow[];
  verificationChecks: VerificationCheck[];
  reviewNotes: ReviewNote[];
  messages: CommMessage[];
  supportTickets: SupportTicket[];
  evidence: EvidenceItem[];
  history: HistoryEntry[];
  timeline: TimelineEvent[];
  overviewKpis: { label: string; value: string }[];
  aiSummary: string;
}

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
  raisedOn: 'Oct 24, 2024',
  onboarding: { label: 'In review', value: '14 days' },
  reviewer: { name: 'Sarah Jenkins', avatar: REVIEWER_AVATAR },
  tracks: { Compliance: 'in_review', Finance: 'approved', Legal: 'in_review' },
  identityMatch: '98%',
  bankFields: [
    { label: 'Bank Name', value: 'HDFC Bank' },
    { label: 'IFSC Code', value: 'HDFC0001234', mono: true },
    { label: 'Account Number', value: 'XXXXXX4420', mono: true },
    { label: 'Account Holder', value: 'Contoso Heavy Industries Pvt Ltd' },
  ],
  documents: [
    { type: 'GST Certificate', icon: 'description', uploaded: 'Oct 24, 2024', status: 'Verified' },
    { type: 'PAN Card', icon: 'badge', uploaded: 'Oct 24, 2024', status: 'Verified' },
    { type: 'Incorporation Documents', icon: 'corporate_fare', uploaded: 'Oct 24, 2024', status: 'In Review' },
  ],
  verificationChecks: [
    { label: 'GSTIN registration', method: 'GST Network lookup', status: 'Verified', checkedAt: 'Oct 24, 10:05' },
    { label: 'PAN', method: 'Derived from GSTIN', status: 'Verified', checkedAt: 'Oct 24, 10:05' },
    { label: 'Bank account', method: 'Account name-match (NPCI)', status: 'Verified', checkedAt: 'Oct 24, 10:12' },
    { label: 'Legal name match', method: 'GST Network & MCA registry', status: 'Verified', checkedAt: 'Oct 24, 10:06' },
    { label: 'Incorporation document', method: 'Manual document review', status: 'Pending', checkedAt: '—' },
  ],
  reviewNotes: [
    {
      team: 'Compliance',
      reviewer: 'Sarah Jenkins',
      decision: 'Pending',
      note: 'GSTIN, PAN and legal name verified. The incorporation document is the only open item on the compliance track before it clears.',
      at: 'Today, 10:42 AM',
    },
    {
      team: 'Finance',
      reviewer: 'Michael Chen',
      decision: 'Approved',
      note: 'Bank account confirmed via NPCI name-match. Account holder name matches the registered legal name.',
      at: 'Oct 24, 4:10 PM',
    },
    {
      team: 'Legal',
      reviewer: 'Rahul Menon',
      decision: 'Pending',
      note: 'Vendor agreement issued for e-signature. Awaiting the supplier’s signature — running in parallel with the compliance and finance tracks.',
      at: 'Today, 9:20 AM',
    },
  ],
  messages: [
    {
      team: 'Finance',
      name: 'Michael Chen',
      at: 'Oct 24, 11:00 AM',
      body: 'Bank account cleared via NPCI name-match — no exceptions. Finance track approved.',
    },
    {
      team: 'Compliance',
      name: 'Priya Nair',
      at: 'Oct 24, 2:30 PM',
      body: 'Incorporation document is with me for review. Queried the supplier for a clearer scan via Support (TIC-4471); holding compliance sign-off until it lands.',
    },
  ],
  supportTickets: [
    { id: 'TIC-4471', subject: 'Trouble uploading incorporation document', status: 'Closed', updated: 'Oct 24' },
    { id: 'TIC-4468', subject: 'GSTIN shows pending verification', status: 'Closed', updated: 'Oct 24' },
  ],
  evidence: [
    { label: 'GST Network lookup response', kind: 'Verification report', source: 'GST Network', date: 'Oct 24', icon: 'verified' },
    { label: 'Bank account validation response', kind: 'Name-match report', source: 'NPCI', date: 'Oct 24', icon: 'account_balance' },
    { label: 'GST Certificate.pdf', kind: 'Uploaded document', source: 'Supplier', date: 'Oct 24', icon: 'description' },
    { label: 'Identity match report', kind: 'KYC report', source: 'Stripe Identity', date: 'Oct 24', icon: 'fingerprint' },
  ],
  history: [
    { at: 'Today, 10:42 AM', actor: 'Sarah Jenkins', event: 'Compliance reviewing incorporation document' },
    { at: 'Today, 9:20 AM', actor: 'Rahul Menon', event: 'Legal issued vendor agreement for e-signature' },
    { at: 'Oct 24, 4:10 PM', actor: 'Michael Chen', event: 'Finance approved bank account verification' },
    { at: 'Oct 24, 3:15 PM', actor: 'Supplier', event: 'Incorporation document uploaded' },
    { at: 'Oct 24, 10:12 AM', actor: 'System', event: 'Bank account verified via NPCI name-match' },
    { at: 'Oct 24, 10:05 AM', actor: 'System', event: 'GSTIN and PAN verified against GST Network' },
    { at: 'Oct 24, 9:02 AM', actor: 'System', event: 'Entered Review — compliance, finance and legal tracks opened' },
    { at: 'Oct 24, 9:00 AM', actor: 'System', event: 'Onboarding application received' },
  ],
  timeline: [
    { time: 'Today, 10:42 AM', text: 'Compliance is reviewing the incorporation document', current: true },
    { time: 'Today, 9:20 AM', text: 'Legal issued the vendor agreement for e-signature' },
    { time: 'Oct 24, 4:10 PM', text: 'Finance approved the bank account' },
  ],
  overviewKpis: [
    { label: 'Current stage', value: 'Review' },
    { label: 'Review tracks', value: '1 / 3 approved' },
    { label: 'Identity match', value: '98%' },
    { label: 'Days in review', value: '14' },
  ],
  aiSummary:
    'Contoso Heavy Industries is a large industrial-manufacturing supplier currently under review. Finance has approved the bank account. Two tracks remain in parallel: compliance is reviewing the incorporation document, and legal is awaiting the signed vendor agreement. Final approval is gated on all three.',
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
  raisedOn: 'Oct 15, 2024',
  onboarding: { label: 'Onboarded in', value: '9 days' },
  reviewer: { name: 'Sarah Jenkins', avatar: REVIEWER_AVATAR },
  tracks: { Compliance: 'approved', Finance: 'approved', Legal: 'approved' },
  identityMatch: '99%',
  bankFields: [
    { label: 'Bank Name', value: 'ICICI Bank' },
    { label: 'IFSC Code', value: 'ICIC0000456', mono: true },
    { label: 'Account Number', value: 'XXXXXX7781', mono: true },
    { label: 'Account Holder', value: 'TechNova Solutions Ltd' },
  ],
  documents: [
    { type: 'GST Certificate', icon: 'description', uploaded: 'Oct 15, 2024', status: 'Verified' },
    { type: 'PAN Card', icon: 'badge', uploaded: 'Oct 15, 2024', status: 'Verified' },
    { type: 'Incorporation Documents', icon: 'corporate_fare', uploaded: 'Oct 16, 2024', status: 'Verified' },
  ],
  verificationChecks: [
    { label: 'GSTIN registration', method: 'GST Network lookup', status: 'Verified', checkedAt: 'Oct 16, 09:40' },
    { label: 'PAN', method: 'Derived from GSTIN', status: 'Verified', checkedAt: 'Oct 16, 09:40' },
    { label: 'Bank account', method: 'Account name-match (NPCI)', status: 'Verified', checkedAt: 'Oct 17, 11:20' },
    { label: 'Legal name match', method: 'GST Network & MCA registry', status: 'Verified', checkedAt: 'Oct 16, 09:41' },
    { label: 'Incorporation document', method: 'Manual document review', status: 'Verified', checkedAt: 'Oct 20, 15:05' },
  ],
  reviewNotes: [
    {
      team: 'Compliance',
      reviewer: 'Sarah Jenkins',
      decision: 'Approved',
      note: 'All statutory documents verified. GSTIN, PAN, legal name and incorporation all clear.',
      at: 'Oct 20, 3:10 PM',
    },
    {
      team: 'Finance',
      reviewer: 'Michael Chen',
      decision: 'Approved',
      note: 'Bank account confirmed via NPCI name-match. No adverse findings.',
      at: 'Oct 17, 11:30 AM',
    },
    {
      team: 'Legal',
      reviewer: 'Rahul Menon',
      decision: 'Approved',
      note: 'Vendor agreement signed and countersigned. Filed to the contract registry.',
      at: 'Oct 23, 5:45 PM',
    },
  ],
  messages: [
    {
      team: 'Legal',
      name: 'Rahul Menon',
      at: 'Oct 23, 5:45 PM',
      body: 'Signed vendor agreement reviewed and filed to the contract registry. Legal track approved.',
    },
    {
      team: 'Compliance',
      name: 'Deepa Iyer',
      at: 'Oct 24, 9:30 AM',
      body: 'All three tracks cleared. Approving the vendor — Vendor ID V-100482 issued to ERP.',
    },
  ],
  supportTickets: [
    { id: 'TIC-4402', subject: 'Confirming IFSC on file', status: 'Closed', updated: 'Oct 17' },
  ],
  evidence: [
    { label: 'GST Network lookup response', kind: 'Verification report', source: 'GST Network', date: 'Oct 16', icon: 'verified' },
    { label: 'Bank account validation response', kind: 'Name-match report', source: 'NPCI', date: 'Oct 17', icon: 'account_balance' },
    { label: 'Signed vendor agreement.pdf', kind: 'Executed agreement', source: 'DocuSign', date: 'Oct 23', icon: 'gavel' },
    { label: 'Approval certificate.pdf', kind: 'Onboarding approval', source: 'Northwind', date: 'Oct 24', icon: 'workspace_premium' },
  ],
  history: [
    { at: 'Oct 24, 9:30 AM', actor: 'Deepa Iyer', event: 'Vendor approved — Vendor ID V-100482 issued' },
    { at: 'Oct 23, 5:45 PM', actor: 'Rahul Menon', event: 'Legal approved signed vendor agreement' },
    { at: 'Oct 20, 3:10 PM', actor: 'Sarah Jenkins', event: 'Compliance approved statutory documents' },
    { at: 'Oct 17, 11:30 AM', actor: 'Michael Chen', event: 'Finance approved bank account verification' },
    { at: 'Oct 16, 9:40 AM', actor: 'System', event: 'GSTIN and PAN verified against GST Network' },
    { at: 'Oct 15, 9:00 AM', actor: 'System', event: 'Onboarding application received' },
  ],
  timeline: [
    { time: 'Oct 24, 9:30 AM', text: 'Vendor approved — Vendor ID V-100482 issued', current: true },
    { time: 'Oct 23, 5:45 PM', text: 'Legal approved the signed agreement' },
    { time: 'Oct 20, 3:10 PM', text: 'Compliance cleared statutory documents' },
  ],
  overviewKpis: [
    { label: 'Current stage', value: 'Approved' },
    { label: 'Review tracks', value: '3 / 3 approved' },
    { label: 'Identity match', value: '99%' },
    { label: 'Onboarded in', value: '9 days' },
  ],
  aiSummary:
    'TechNova Solutions is an approved, active IT supplier. All three tracks — compliance, finance and legal — are signed off, and Vendor ID V-100482 has been issued for purchase orders. Onboarding completed in 9 days.',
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
  raisedOn: 'Nov 02, 2024',
  onboarding: { label: 'In review', value: '6 days' },
  reviewer: { name: 'Sarah Jenkins', avatar: REVIEWER_AVATAR },
  tracks: { Compliance: 'in_review', Finance: 'approved', Legal: 'pending' },
  identityMatch: '95%',
  bankFields: [
    { label: 'Bank Name', value: 'Axis Bank' },
    { label: 'IFSC Code', value: 'UTIB0002210', mono: true },
    { label: 'Account Number', value: 'XXXXXX3092', mono: true },
    { label: 'Account Holder', value: 'GlobeTrek Logistics Pvt Ltd' },
  ],
  documents: [
    { type: 'GST Certificate', icon: 'description', uploaded: 'Nov 02, 2024', status: 'Verified' },
    { type: 'PAN Card', icon: 'badge', uploaded: 'Nov 02, 2024', status: 'Verified' },
    { type: 'Incorporation Documents', icon: 'corporate_fare', uploaded: 'Nov 03, 2024', status: 'In Review' },
  ],
  verificationChecks: [
    { label: 'GSTIN registration', method: 'GST Network lookup', status: 'Verified', checkedAt: 'Nov 02, 14:20' },
    { label: 'PAN', method: 'Derived from GSTIN', status: 'Verified', checkedAt: 'Nov 02, 14:20' },
    { label: 'Bank account', method: 'Account name-match (NPCI)', status: 'Verified', checkedAt: 'Nov 03, 10:05' },
    { label: 'Legal name match', method: 'GST Network & MCA registry', status: 'Verified', checkedAt: 'Nov 02, 14:22' },
    { label: 'Incorporation document', method: 'Manual document review', status: 'Pending', checkedAt: '—' },
  ],
  reviewNotes: [
    {
      team: 'Compliance',
      reviewer: 'Sarah Jenkins',
      decision: 'Pending',
      note: 'Incorporation certificate is legible but the registered address differs from the GST record — querying the supplier before clearing.',
      at: 'Nov 05, 11:15 AM',
    },
    {
      team: 'Finance',
      reviewer: 'Michael Chen',
      decision: 'Approved',
      note: 'Bank account confirmed via NPCI name-match. Account holder matches the legal name.',
      at: 'Nov 03, 10:20 AM',
    },
    {
      team: 'Legal',
      reviewer: 'Unassigned',
      decision: 'Pending',
      note: 'Vendor agreement not yet issued — held until Compliance resolves the address discrepancy.',
      at: '—',
    },
  ],
  messages: [
    {
      team: 'Finance',
      name: 'Michael Chen',
      at: 'Nov 03, 3:10 PM',
      body: 'Bank account name-match passed. Finance track approved.',
    },
    {
      team: 'Compliance',
      name: 'Priya Nair',
      at: 'Nov 05, 11:20 AM',
      body: 'Registered address on the incorporation certificate differs from the GST record. Raised a query to the supplier via Support (TIC-4490) and requested a re-upload; holding compliance sign-off until resolved. Legal track not opened yet.',
    },
  ],
  supportTickets: [
    { id: 'TIC-4490', subject: 'Which address should the certificate show?', status: 'Answered', updated: 'Nov 05' },
  ],
  evidence: [
    { label: 'GST Network lookup response', kind: 'Verification report', source: 'GST Network', date: 'Nov 02', icon: 'verified' },
    { label: 'Bank account validation response', kind: 'Name-match report', source: 'NPCI', date: 'Nov 03', icon: 'account_balance' },
    { label: 'Incorporation certificate.pdf', kind: 'Uploaded document', source: 'Supplier', date: 'Nov 03', icon: 'description' },
  ],
  history: [
    { at: 'Nov 05, 11:15 AM', actor: 'Sarah Jenkins', event: 'Compliance queried address discrepancy' },
    { at: 'Nov 03, 10:20 AM', actor: 'Michael Chen', event: 'Finance approved bank account verification' },
    { at: 'Nov 03, 10:05 AM', actor: 'System', event: 'Bank account verified via NPCI name-match' },
    { at: 'Nov 02, 2:20 PM', actor: 'System', event: 'GSTIN and PAN verified against GST Network' },
    { at: 'Nov 02, 9:10 AM', actor: 'System', event: 'Entered Review — compliance and finance tracks opened' },
    { at: 'Nov 02, 9:00 AM', actor: 'System', event: 'Onboarding application received' },
  ],
  timeline: [
    { time: 'Nov 05, 11:15 AM', text: 'Compliance queried an address discrepancy', current: true },
    { time: 'Nov 03, 10:20 AM', text: 'Finance approved the bank account' },
    { time: 'Nov 02, 2:20 PM', text: 'GSTIN and PAN verified' },
  ],
  overviewKpis: [
    { label: 'Current stage', value: 'Review' },
    { label: 'Review tracks', value: '1 / 3 approved' },
    { label: 'Identity match', value: '95%' },
    { label: 'Days in review', value: '6' },
  ],
  aiSummary:
    'GlobeTrek Logistics is a freight & logistics supplier under review. Finance has approved the bank account. Compliance has queried an address mismatch on the incorporation certificate; the legal track has not opened yet. Final approval is gated on all three.',
};

const RECORDS: Record<string, RecordData> = {
  [CONTOSO.ref]: CONTOSO,
  [TECHNOVA.ref]: TECHNOVA,
  [GLOBETREK.ref]: GLOBETREK,
};

const DEFAULT_RECORD = CONTOSO;

// --- Record context -------------------------------------------------------

const RecordContext = createContext<RecordData>(DEFAULT_RECORD);
const useRecordData = () => useContext(RecordContext);

// --- Derivations from record state ----------------------------------------

const TRACK_ORDER: TrackLabel[] = ['Compliance', 'Finance', 'Legal'];

const allTracksApproved = (r: RecordData) => TRACK_ORDER.every((t) => r.tracks[t] === 'approved');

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

interface Phase {
  icon: string;
  label: string;
  state: StageState;
  to?: string;
}
function phasesFor(r: RecordData): Phase[] {
  return [
    { icon: 'how_to_reg', label: 'Intake', state: 'done', to: '/queue' },
    { icon: 'fact_check', label: 'Review', state: r.approved ? 'done' : 'current' },
    { icon: 'verified', label: 'Approved', state: r.approved ? 'done' : 'upcoming' },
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
};
function approvalsFor(r: RecordData): Approval[] {
  const rows: Approval[] = TRACK_ORDER.map((t) => {
    const st = r.tracks[t];
    return {
      icon: st === 'approved' ? 'check' : st === 'in_review' ? 'hourglass_empty' : 'schedule',
      label: t,
      caption: TRACK_CAPTION[st],
      state: st === 'approved' ? 'done' : 'current',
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
    case 'compliance': {
      const clear = r.tracks.Compliance === 'approved';
      return {
        attention: clear
          ? { title: 'Your track is clear', tone: 'green', body: 'You have signed off the compliance track. Nothing is pending from you.' }
          : { title: 'Needs your attention', tone: 'amber', body: 'The compliance track is open — review the pending statutory documents before clearing.' },
        actions: clear ? [] : [
          { label: 'Request changes', variant: 'secondary' },
          { label: 'Approve compliance', variant: 'primary', icon: 'check' },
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
                ? 'The legal track has not opened yet — it starts once compliance clears.'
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

function ReviewProgressStrip() {
  const record = useRecordData();
  const phaseChip: Record<StageState, string> = {
    done: 'bg-surface-container-low border-border-hairline text-on-surface-variant',
    current: 'bg-secondary-container border-secondary-container text-primary font-semibold',
    upcoming: 'bg-surface-pure border-border-hairline border-dashed text-text-faint',
  };
  const trackChip: Record<TrackState, string> = {
    approved: 'bg-status-green/10 border-status-green/30 text-on-surface',
    in_review: 'bg-secondary-container border-secondary-container text-primary',
    pending: 'bg-surface-pure border-border-hairline border-dashed text-text-faint',
  };
  const trackMeta: Record<TrackState, { icon: string; iconClass: string; label: string }> = {
    approved: { icon: 'check_circle', iconClass: 'text-status-green', label: 'Approved' },
    in_review: { icon: 'hourglass_empty', iconClass: 'text-primary', label: 'In review' },
    pending: { icon: 'schedule', iconClass: 'text-text-faint', label: 'Awaiting' },
  };

  const navigate = useNavigate();
  const { role } = useRole();
  const myTrack = ROLE_DEFS[role].track;
  const phases = phasesFor(record);

  return (
    <div className="flex flex-col gap-3">
      {/* Phase spine — the record's overall position. Intake links to the staff queue. */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {phases.map((phase, i) => {
          const chip = (
            <div
              className={`flex items-center gap-2 px-3 py-1.5 border rounded-full text-metadata ${phaseChip[phase.state]} ${
                phase.to ? 'cursor-pointer hover:border-primary hover:text-primary transition-colors' : ''
              }`}
            >
              <Icon name={phase.icon} className={`text-[16px] ${phase.state === 'done' ? 'text-status-green' : ''}`} />
              {phase.label}
              {phase.to && <Icon name="open_in_new" className="text-[14px]" />}
            </div>
          );
          return (
            <div key={phase.label} className="flex items-center gap-2">
              {phase.to ? (
                <button
                  type="button"
                  onClick={() => navigate(phase.to!)}
                  aria-label={`Open ${phase.label} — review this onboarding application in the queue`}
                >
                  {chip}
                </button>
              ) : (
                chip
              )}
              {i < phases.length - 1 && <div className="w-4 h-px bg-border-strong" />}
            </div>
          );
        })}
      </div>

      {/* The three review tracks — worked in parallel. The current viewer's track is ringed. */}
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-mono-eyebrow text-text-faint uppercase tracking-widest mr-1">Review · in parallel</span>
        {TRACK_ORDER.map((label) => {
          const state = record.tracks[label];
          const m = trackMeta[state];
          const isMine = myTrack === label;
          return (
            <div
              key={label}
              className={`flex items-center gap-1.5 px-3 py-1 border rounded-full text-metadata ${trackChip[state]} ${
                isMine ? 'ring-2 ring-primary/40' : ''
              }`}
            >
              <Icon name={m.icon} className={`text-[14px] ${m.iconClass}`} />
              <span className="font-medium">{label}</span>
              <span className="text-text-faint">·</span>
              <span>{m.label}</span>
              {isMine && <span className="ml-1 text-mono-eyebrow text-primary uppercase">You</span>}
            </div>
          );
        })}
      </div>
    </div>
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

        <ReviewProgressStrip />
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
  return (
    <div>
      <h4 className="text-mono-eyebrow text-text-faint uppercase mb-4 tracking-widest">Recent Activity</h4>
      <div className="relative border-l border-border-hairline ml-3 space-y-6 pb-4">
        {record.timeline.map((event, i) => (
          <div key={i} className="relative pl-6">
            <div
              className={`absolute left-[-5px] top-1 w-2.5 h-2.5 rounded-full border-2 border-background ${
                event.current ? 'bg-primary' : 'bg-border-strong'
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

/** Any review team (Compliance / Finance / Legal) can ask the supplier to re-upload
 *  a document. The request is written to the shared store and surfaces on the
 *  supplier's Documents step. */
function ReuploadRequestCard() {
  const { role } = useRole();
  const record = useRecordData();
  const { requestReupload, resolveReupload, reuploadRequests } = useOnboarding();
  const team = ROLE_DEFS[role].track ?? 'Compliance';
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
                : `As ${roleLabel}, you don’t review an individual track — you approve the vendor once Compliance, Finance and Legal are all green. Use Approve Vendor in the header; it unlocks when every track is cleared.`}
            </p>
          </div>
        </Card>
      )}
    </>
  );
}

const TEAM_TONE: Record<TrackLabel, BadgeTone> = {
  Compliance: 'info',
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
  return (
    <Card as="section" className="p-6">
      <h3 className="text-headline-md text-on-surface mb-6">Full history</h3>
      <div className="relative border-l border-border-hairline ml-3 space-y-6">
        {record.history.map((h, i) => (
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
