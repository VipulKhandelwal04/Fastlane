import { createContext, useContext, useState, type ReactNode } from 'react';

/**
 * Supplier portal session — a signed-in supplier account, separate from the staff
 * RBAC roles. A supplier signs in and sees their own application status. Demo
 * accounts populate the meaningful resting stages (Submission is transient — an
 * application clears it the moment it's submitted):
 *   1 Verification & Compliance — Aster (clean, in checks) and Contoso (a document
 *                                 re-upload was requested)
 *   2 Contract Review       — GlobeTrek: reviews cleared, agreement awaiting signature
 *   3 Onboarding Successful — TechNova: signed & active
 * Three more accounts cover the pre-submission / terminal invitation states, which
 * route somewhere other than the application status page:
 *   onboarding — Meridian Foods: mid-registration, resumes the onboarding flow
 *   declined   — Pinnacle Auto Parts: declined the invitation
 *   expired    — Orbit Freight: the invitation link expired
 * (A vendor that has only been *requested* internally has no portal account yet —
 * it lives in My Requests.)
 *
 * Persisted to localStorage so the session survives navigation/refresh.
 */

export type SupplierState = 'in_review' | 'action_needed' | 'approved' | 'onboarding' | 'declined' | 'expired';

/** States where the supplier has SUBMITTED their application (so they have a status
 * to track). Everything else is pre-submission or terminal and routes elsewhere. */
export const SUBMITTED_STATES: SupplierState[] = ['in_review', 'action_needed', 'approved'];
export function hasSubmitted(state: SupplierState): boolean {
  return SUBMITTED_STATES.includes(state);
}

export interface SupplierDetail {
  label: string;
  value: string;
  mono?: boolean;
}

export interface SupplierAccount {
  id: string;
  company: string;
  email: string;
  initials: string;
  applicationRef: string;
  submittedOn: string;
  state: SupplierState;
  /** Index into the Track-application stages (0-based; 3 = Onboarding Successful). */
  stageIndex: number;
  vendorId: string | null;
  blurb: string; // one-liner shown on the sign-in picker
  details: SupplierDetail[];
}

export const SUPPLIER_ACCOUNTS: SupplierAccount[] = [
  {
    id: 'aster',
    company: 'Aster Chemicals',
    email: 'admin@asterchem.co.in',
    initials: 'AC',
    applicationRef: 'APP-2024-08972',
    submittedOn: 'Nov 08, 2024',
    state: 'in_review',
    stageIndex: 1, // submission done — now in Verification & Compliance
    vendorId: null,
    blurb: 'Submission done — in verification & compliance',
    details: [
      { label: 'Legal name', value: 'Aster Chemicals Pvt Ltd' },
      { label: 'PAN', value: 'AAECA5521P', mono: true },
      { label: 'GSTIN', value: '24AAECA5521P1Z9', mono: true },
      { label: 'Bank account', value: 'XXXXXX 6613', mono: true },
      { label: 'Primary signatory', value: 'Kavya Iyer · Director' },
    ],
  },
  {
    id: 'contoso',
    company: 'Contoso Heavy Industries',
    email: 'procurement@contoso-heavy.co.in',
    initials: 'CH',
    applicationRef: 'APP-2024-08924',
    submittedOn: 'Oct 24, 2024',
    state: 'action_needed',
    stageIndex: 1, // Verification & Compliance — a document re-upload was requested
    vendorId: null,
    blurb: 'Action needed — document re-upload',
    details: [
      { label: 'Legal name', value: 'Contoso Heavy Industries Pvt Ltd' },
      { label: 'PAN', value: 'AABCC1234M', mono: true },
      { label: 'GSTIN', value: '27AABCC1234M1Z8', mono: true },
      { label: 'Bank account', value: 'XXXXXX 4420', mono: true },
      { label: 'Primary signatory', value: 'Meera Rao · Director' },
    ],
  },
  {
    id: 'globetrek',
    company: 'GlobeTrek Logistics',
    email: 'admin@globetrek.co.in',
    initials: 'GL',
    applicationRef: 'APP-2024-08841',
    submittedOn: 'Nov 02, 2024',
    state: 'in_review',
    stageIndex: 2, // Contract Review — reviews cleared, agreement awaiting signature
    vendorId: null,
    blurb: 'Contract ready to sign',
    details: [
      { label: 'Legal name', value: 'GlobeTrek Logistics Pvt Ltd' },
      { label: 'PAN', value: 'AABCG1234K', mono: true },
      { label: 'GSTIN', value: '29AABCG1234K1Z2', mono: true },
      { label: 'Bank account', value: 'XXXXXX 3092', mono: true },
      { label: 'Primary signatory', value: 'Arjun Nair · Director' },
    ],
  },
  {
    id: 'technova',
    company: 'TechNova Solutions',
    email: 'onboarding@technova.io',
    initials: 'TN',
    applicationRef: 'APP-2024-08815',
    submittedOn: 'Oct 15, 2024',
    state: 'approved',
    stageIndex: 3, // Onboarding Successful — all stages complete
    vendorId: 'V-100482',
    blurb: 'Approved & active',
    details: [
      { label: 'Legal name', value: 'TechNova Solutions Ltd' },
      { label: 'PAN', value: 'AAACT2727Q', mono: true },
      { label: 'GSTIN', value: '27AAACT2727Q1Z7', mono: true },
      { label: 'Bank account', value: 'XXXXXX 7781', mono: true },
      { label: 'Primary signatory', value: 'David Park · CEO' },
    ],
  },
  {
    id: 'meridian',
    company: 'Meridian Foods',
    email: 'admin@meridianfoods.co.in',
    initials: 'MF',
    applicationRef: 'APP-2024-08990', // draft — not yet submitted
    submittedOn: 'Not submitted',
    state: 'onboarding',
    stageIndex: 0,
    vendorId: null,
    blurb: 'Resume your onboarding',
    details: [
      { label: 'Legal name', value: 'Meridian Foods Private Limited' },
      { label: 'PAN', value: 'AABCM4567P', mono: true },
      { label: 'GSTIN', value: '27AABCM4567P1Z3', mono: true },
      { label: 'Bank account', value: 'Not added yet' },
      { label: 'Primary signatory', value: 'Not added yet' },
    ],
  },
  {
    id: 'pinnacle',
    company: 'Pinnacle Auto Parts',
    email: 'contact@pinnacleauto.co.in',
    initials: 'PA',
    applicationRef: 'INV-2024-8993', // invitation reference (no application raised)
    submittedOn: 'Declined',
    state: 'declined',
    stageIndex: 0,
    vendorId: null,
    blurb: 'Invitation declined',
    details: [
      { label: 'Legal name', value: 'Pinnacle Auto Parts Private Limited' },
      { label: 'GSTIN', value: '29AABCP7788Q1Z6', mono: true },
    ],
  },
  {
    id: 'orbit',
    company: 'Orbit Freight',
    email: 'ops@orbitfreight.co.in',
    initials: 'OF',
    applicationRef: 'INV-2024-8994', // invitation reference (expired)
    submittedOn: 'Invitation expired',
    state: 'expired',
    stageIndex: 0,
    vendorId: null,
    blurb: 'Invitation expired',
    details: [
      { label: 'Legal name', value: 'Orbit Freight Systems Private Limited' },
      { label: 'GSTIN', value: '06AABCO3344R1Z2', mono: true },
    ],
  },
];

/** Seed data used to "resume" the onboarding vendor: their in-progress details so
 * the flow genuinely picks up mid-way rather than on a blank form. */
export const RESUME_ONBOARDING = {
  accountId: 'meridian',
  gstin: '27AABCM4567P1Z3',
  address: '5th Floor, Nariman Point, Mumbai, Maharashtra 400021',
  details: {
    legalName: 'Meridian Foods Private Limited',
    tradeName: 'Meridian Foods',
    constitution: 'Private Limited Company',
    pan: 'AABCM4567P',
    taxpayerType: 'Regular',
    registeredOn: '12 Mar 2019',
    status: 'Active',
    address: '5th Floor, Nariman Point, Mumbai, Maharashtra 400021',
  },
  /** Steps already completed before they left off. */
  completedSteps: ['/onboarding/company', '/onboarding/rate-card'],
};

/** Normalize an email for identity comparison (trim + lowercase). Used by the
 *  email-first sign-in so the account lookup and the invitation check agree. */
export const normalizeEmail = (email: string): string => email.trim().toLowerCase();

/** Find a supplier account by email (normalized). The email-first sign-in resolves
 *  who is signing in from just their address. */
export function findSupplierByEmail(email: string): SupplierAccount | undefined {
  const norm = normalizeEmail(email);
  return SUPPLIER_ACCOUNTS.find((s) => normalizeEmail(s.email) === norm);
}

/** The invitation reference an account was created from. Accounts that never got
 *  past the invite (declined/expired) already carry an `INV-` applicationRef;
 *  the rest derive theirs from the onboarding ref so the staff Invitations screen
 *  and its detail view key off the same value and can't drift. */
export function invitationRef(account: SupplierAccount): string {
  return account.applicationRef.startsWith('INV')
    ? account.applicationRef
    : account.applicationRef.replace('APP-2024-0', 'INV-2024-');
}

const STORAGE_KEY = 'nw-supplier-session';

interface SupplierContextValue {
  /** The signed-in supplier, or null when no supplier session is active. */
  supplier: SupplierAccount | null;
  signIn: (id: string) => void;
  signOut: () => void;
}

const SupplierContext = createContext<SupplierContextValue>({
  supplier: null,
  signIn: () => {},
  signOut: () => {},
});

export function SupplierProvider({ children }: { children: ReactNode }) {
  const [id, setId] = useState<string | null>(() => {
    const stored = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
    return stored && SUPPLIER_ACCOUNTS.some((s) => s.id === stored) ? stored : null;
  });

  const signIn = (next: string) => {
    setId(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* storage may be unavailable; session still works in-memory */
    }
  };
  const signOut = () => {
    setId(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
  };

  const supplier = SUPPLIER_ACCOUNTS.find((s) => s.id === id) ?? null;
  return <SupplierContext.Provider value={{ supplier, signIn, signOut }}>{children}</SupplierContext.Provider>;
}

export function useSupplier(): SupplierContextValue {
  return useContext(SupplierContext);
}
