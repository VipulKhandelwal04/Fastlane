import { createContext, useContext, useState, type ReactNode } from 'react';

/**
 * Onboarding progress store — the single source of truth for which onboarding
 * steps a supplier has completed and the data they've entered, so they never
 * re-key details and can jump between completed steps. Persisted to localStorage
 * so it survives navigation and refresh.
 *
 * Completion is tracked by step path (matching ONBOARDING_STEPS). Each input-heavy
 * step gets a typed data slice; the Stepper ticks completed steps and lets the
 * supplier jump to any completed step (backward or forward).
 */

export interface CompanyDetails {
  legalName: string;
  tradeName: string;
  constitution: string;
  pan: string;
  taxpayerType: string;
  registeredOn: string;
  status: string;
  address: string;
}

export interface CompanySlice {
  gstin: string;
  address: string;
  fetched: boolean;
  details: CompanyDetails | null;
}
export interface DocumentsSlice {
  /** IDs of documents that have been uploaded. */
  uploaded: string[];
}
export interface BankingSlice {
  ifsc: string;
  accountNumber: string;
  accountHolder: string;
}
export interface SignatoriesSlice {
  name: string;
  designation: string;
  email: string;
}

/**
 * A re-upload request raised by an internal review team against one of a
 * supplier's documents. Cross-actor: written from the internal record screen,
 * read on the supplier's Documents step so they can re-upload.
 */
export interface ReuploadRequest {
  ref: string; // application ref this pertains to
  docId: string; // gst | pan | incorporation | msme
  team: string; // IT/Security | Finance | Legal
  reason: string;
  at: string;
}

/**
 * Vendor agreement issued to a supplier at Final Decision. Legal sends it for
 * signature; the supplier's signatory e-signs; on signing, onboarding completes
 * and ERP issues the Vendor ID. Cross-actor: internal writes `sent`, supplier
 * writes `signed`, and the issued Vendor ID flows back to both sides.
 */
export type ContractStatus = 'awaiting_signature' | 'signed';
export interface ContractRecord {
  ref: string;
  status: ContractStatus;
  sentBy?: string; // e.g. "Legal · Rahul Menon"
  sentAt?: string;
  signedBy?: string; // signatory name
  signedAt?: string;
  vendorId?: string; // issued by ERP on signing
}

/**
 * A manual escalation action taken on a blocked review track — the fallback
 * path when the automatic SLA-breach escalation (derived from the track's
 * 'stalled' state, see data/records.ts) isn't enough on its own. Cross-actor:
 * written from the record detail screen, read there and on the fleet-wide
 * Escalations queue so a manual action shows up in both places immediately.
 */
export type EscalationAction = 'escalated' | 'reassigned';
export interface EscalationLogEntry {
  ref: string; // application ref, e.g. "APP-2024-08924"
  team: string; // IT/Security | Finance | Legal
  action: EscalationAction;
  actor: string; // who took the action
  detail: string; // e.g. "Escalated to IT/Security Director" / "Reassigned to Priya Nair"
  at: string;
}

interface ProgressState {
  completed: string[];
  company: CompanySlice;
  documents: DocumentsSlice;
  banking: BankingSlice;
  signatories: SignatoriesSlice;
  reuploadRequests: ReuploadRequest[];
  contracts: ContractRecord[];
  escalations: EscalationLogEntry[];
}

const EMPTY: ProgressState = {
  completed: [],
  company: { gstin: '', address: '', fetched: false, details: null },
  documents: { uploaded: [] },
  banking: { ifsc: '', accountNumber: '', accountHolder: '' },
  signatories: { name: '', designation: '', email: '' },
  reuploadRequests: [],
  contracts: [],
  escalations: [],
};

const STORAGE_KEY = 'nw-onboarding-progress';

// Demo seed: Contoso's incorporation document is flagged for re-upload by
// IT/Security, so the "needs re-upload" supplier is visible out of the box (on
// their status page, Documents step, and the internal directory). Applied only
// on the very first load; a reset clears it.
const SEED_REUPLOAD: ReuploadRequest = {
  ref: 'APP-2024-08924',
  docId: 'incorporation',
  team: 'IT/Security',
  reason: 'The registered address on the incorporation certificate does not match your GST record.',
  at: 'Apr 27, 2026 · 11:15',
};

// GlobeTrek has reached Final Decision — Legal has sent the vendor agreement and
// it awaits the signatory's e-signature. Visible out of the box.
const SEED_CONTRACT: ContractRecord = {
  ref: 'APP-2024-08841',
  status: 'awaiting_signature',
  sentBy: 'Legal · Rahul Menon',
  sentAt: 'Jun 14, 2026 · 16:20',
};

function load(): ProgressState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...EMPTY, reuploadRequests: [SEED_REUPLOAD], contracts: [SEED_CONTRACT] };
    const parsed = JSON.parse(raw) as Partial<ProgressState>;
    return { ...EMPTY, ...parsed, ...{
      company: { ...EMPTY.company, ...parsed.company },
      documents: { ...EMPTY.documents, ...parsed.documents },
      banking: { ...EMPTY.banking, ...parsed.banking },
      signatories: { ...EMPTY.signatories, ...parsed.signatories },
      completed: parsed.completed ?? [],
      reuploadRequests: parsed.reuploadRequests ?? [],
      contracts: parsed.contracts ?? [],
      escalations: parsed.escalations ?? [],
    } };
  } catch {
    return EMPTY;
  }
}

interface OnboardingContextValue {
  completed: string[];
  isComplete: (path: string) => boolean;
  markComplete: (path: string) => void;
  company: CompanySlice;
  documents: DocumentsSlice;
  banking: BankingSlice;
  signatories: SignatoriesSlice;
  setCompany: (patch: Partial<CompanySlice>) => void;
  setDocuments: (patch: Partial<DocumentsSlice>) => void;
  setBanking: (patch: Partial<BankingSlice>) => void;
  setSignatories: (patch: Partial<SignatoriesSlice>) => void;
  /** Re-upload requests (cross-actor: internal writes, supplier reads). */
  reuploadRequests: ReuploadRequest[];
  requestReupload: (req: ReuploadRequest) => void;
  resolveReupload: (ref: string, docId: string) => void;
  /** Vendor agreements (cross-actor: Legal sends, supplier signs, ERP issues ID). */
  contracts: ContractRecord[];
  getContract: (ref: string) => ContractRecord | undefined;
  /** Legal sends the drafted contract to the supplier for signature. */
  sendContract: (ref: string, sentBy: string) => void;
  /** Supplier's signatory e-signs; onboarding completes and ERP issues the Vendor ID. */
  signContract: (ref: string, signedBy: string) => void;
  /** The Vendor ID issued once a contract is signed, if any. */
  issuedVendorId: (ref: string) => string | undefined;
  /** Manual escalation actions (fallback to the automatic SLA-breach escalation). */
  escalations: EscalationLogEntry[];
  escalationsFor: (ref: string, team: string) => EscalationLogEntry[];
  /** Bumps a stalled review track back up the chain — e.g. to the team's director. */
  escalateNow: (ref: string, team: string, actor: string, escalatedTo: string) => void;
  /** Hands a stalled review off to a different named reviewer on the same team. */
  reassignBlocker: (ref: string, team: string, actor: string, newOwner: string) => void;
  /**
   * Clear one applicant's onboarding FORM progress (completed steps + entered
   * company/documents/banking/signatories) for a fresh registration, while keeping
   * cross-actor state (re-upload requests, contracts) that belongs to other vendors.
   */
  resetProgress: () => void;
  reset: () => void;
}

/** ERP-issued Vendor ID, derived deterministically from the application ref. */
function issueVendorId(ref: string): string {
  return `V-2${ref.replace(/\D/g, '').slice(-5)}`;
}

const OnboardingContext = createContext<OnboardingContextValue | null>(null);

export function OnboardingProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ProgressState>(() =>
    typeof localStorage !== 'undefined' ? load() : EMPTY,
  );

  // Functional update so multiple writes in the same handler compose rather than
  // clobbering each other from a stale snapshot; persists the computed next state.
  const update = (updater: (prev: ProgressState) => ProgressState) => {
    setState((prev) => {
      const next = updater(prev);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        /* storage may be unavailable; progress still works in-session */
      }
      return next;
    });
  };

  const value: OnboardingContextValue = {
    completed: state.completed,
    isComplete: (path) => state.completed.includes(path),
    markComplete: (path) =>
      update((p) => (p.completed.includes(path) ? p : { ...p, completed: [...p.completed, path] })),
    company: state.company,
    documents: state.documents,
    banking: state.banking,
    signatories: state.signatories,
    setCompany: (patch) => update((p) => ({ ...p, company: { ...p.company, ...patch } })),
    setDocuments: (patch) => update((p) => ({ ...p, documents: { ...p.documents, ...patch } })),
    setBanking: (patch) => update((p) => ({ ...p, banking: { ...p.banking, ...patch } })),
    setSignatories: (patch) => update((p) => ({ ...p, signatories: { ...p.signatories, ...patch } })),
    reuploadRequests: state.reuploadRequests,
    requestReupload: (req) =>
      update((p) => ({
        ...p,
        // One active request per (ref, docId); a new one replaces any prior.
        reuploadRequests: [...p.reuploadRequests.filter((r) => !(r.ref === req.ref && r.docId === req.docId)), req],
      })),
    resolveReupload: (ref, docId) =>
      update((p) => ({
        ...p,
        reuploadRequests: p.reuploadRequests.filter((r) => !(r.ref === ref && r.docId === docId)),
      })),
    contracts: state.contracts,
    getContract: (ref) => state.contracts.find((c) => c.ref === ref),
    sendContract: (ref, sentBy) =>
      update((p) => ({
        ...p,
        contracts: [
          ...p.contracts.filter((c) => c.ref !== ref),
          { ref, status: 'awaiting_signature', sentBy, sentAt: 'Just now' },
        ],
      })),
    signContract: (ref, signedBy) =>
      update((p) => {
        const prior = p.contracts.find((c) => c.ref === ref);
        return {
          ...p,
          contracts: [
            ...p.contracts.filter((c) => c.ref !== ref),
            {
              ...prior,
              ref,
              status: 'signed',
              signedBy,
              signedAt: 'Just now',
              vendorId: issueVendorId(ref),
            },
          ],
        };
      }),
    issuedVendorId: (ref) => state.contracts.find((c) => c.ref === ref && c.status === 'signed')?.vendorId,
    escalations: state.escalations,
    escalationsFor: (ref, team) => state.escalations.filter((e) => e.ref === ref && e.team === team),
    escalateNow: (ref, team, actor, escalatedTo) =>
      update((p) => ({
        ...p,
        escalations: [
          ...p.escalations,
          { ref, team, action: 'escalated', actor, detail: `Escalated to ${escalatedTo}`, at: 'Just now' },
        ],
      })),
    reassignBlocker: (ref, team, actor, newOwner) =>
      update((p) => ({
        ...p,
        escalations: [
          ...p.escalations,
          { ref, team, action: 'reassigned', actor, detail: `Reassigned to ${newOwner}`, at: 'Just now' },
        ],
      })),
    resetProgress: () =>
      update((p) => ({
        ...EMPTY,
        // Keep cross-actor state — it belongs to other vendors' records, not this form.
        reuploadRequests: p.reuploadRequests,
        contracts: p.contracts,
        escalations: p.escalations,
      })),
    reset: () => update(() => EMPTY),
  };

  return <OnboardingContext.Provider value={value}>{children}</OnboardingContext.Provider>;
}

export function useOnboarding(): OnboardingContextValue {
  const ctx = useContext(OnboardingContext);
  if (!ctx) throw new Error('useOnboarding must be used within an OnboardingProvider');
  return ctx;
}
