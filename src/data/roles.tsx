import { createContext, useContext, useState, type ReactNode } from 'react';

/**
 * App-wide role / persona model — the single source of truth for role-based
 * access. A "persona" is switched from the sidebar; it gates what's visible in
 * three places:
 *   1. SideNav      — nav items are filtered by `nav`.
 *   2. AppShell     — a screen's section (its `activeNav`) is checked against `nav`.
 *   3. Record detail — its tabs are filtered by `recordTabs`.
 *
 * This is soft, view-level RBAC for the prototype (hides what you can't use); it
 * is not a hardened auth layer. Adding a stakeholder is a single entry here.
 */

export type AppRole =
  | 'requestor'
  | 'procurement_head'
  | 'it_security'
  | 'finance'
  | 'legal'
  | 'director'
  | 'admin';

/** The review track a role owns on a supplier record (null = owns no single track). */
export type TrackLabel = 'IT/Security' | 'Finance' | 'Legal';

export interface RoleDef {
  id: AppRole;
  label: string; // "Procurement Head"
  persona: string; // the demo person, e.g. "Anita Rao"
  initials: string;
  icon: string;
  blurb: string; // what this stakeholder does in onboarding
  /** Allowed nav labels — sections AND leaves. '*' = everything. */
  nav: '*' | string[];
  /** Allowed record-detail tabs. '*' = every tab. */
  recordTabs: '*' | string[];
  /** The review track this role signs off (drives the record's "YOU" marker). */
  track: TrackLabel | null;
}

/** Onboarding-flow order: requestor first … approver last, admin as the catch-all. */
export const ROLE_ORDER: AppRole[] = [
  'requestor',
  'procurement_head',
  'it_security',
  'finance',
  'legal',
  'director',
  'admin',
];

export const ROLE_DEFS: Record<AppRole, RoleDef> = {
  requestor: {
    id: 'requestor',
    label: 'Requestor',
    persona: 'Rohan Gupta',
    initials: 'RG',
    icon: 'edit_note',
    blurb: 'Raises product requests and tracks their progress through sourcing.',
    nav: ['Dashboard', 'Overview', 'Suppliers', 'My Requests', 'New Product Request', 'Support', 'Support Centre'],
    recordTabs: ['Overview', 'Internal notes', 'History'],
    track: null,
  },
  procurement_head: {
    id: 'procurement_head',
    label: 'Procurement Head',
    persona: 'Anita Rao',
    initials: 'AR',
    icon: 'shopping_cart_checkout',
    blurb: 'Approves the request, invites the supplier and owns the onboarding.',
    nav: [
      'Dashboard',
      'Overview',
      'Suppliers',
      'My Requests',
      'New Product Request',
      'Send Invitation',
      'Invitations Management',
      'Support',
      'Support Queue',
      'Support Centre',
    ],
    recordTabs: ['Overview', 'Profile & documents', 'Internal notes', 'Support', 'History'],
    track: null,
  },
  it_security: {
    id: 'it_security',
    label: 'IT/Security Approver',
    persona: 'Sarah Jenkins',
    initials: 'SJ',
    icon: 'verified_user',
    blurb: 'Verifies statutory registration — GSTIN, PAN, incorporation docs — and signs off on system-integration and data-access risk.',
    nav: [
      'Dashboard',
      'Overview',
      'Suppliers',
      'Assessments',
      'Queue',
      'Escalations',
      'Reviewer Panel',
      'Name-match Review',
    ],
    recordTabs: ['Overview', 'Profile & documents', 'Verification', 'Reviews', 'Internal notes', 'Evidence', 'History'],
    track: 'IT/Security',
  },
  finance: {
    id: 'finance',
    label: 'Finance Reviewer',
    persona: 'Michael Chen',
    initials: 'MC',
    icon: 'account_balance',
    blurb: 'Verifies the supplier bank account before payout is possible.',
    nav: ['Dashboard', 'Overview', 'Assessments', 'Queue', 'Reviewer Panel', 'Name-match Review', 'Performance', 'Analytics'],
    recordTabs: ['Overview', 'Profile & documents', 'Verification', 'Reviews', 'Evidence', 'History'],
    track: 'Finance',
  },
  legal: {
    id: 'legal',
    label: 'Legal Reviewer',
    persona: 'Rahul Menon',
    initials: 'RM',
    icon: 'gavel',
    blurb: 'Issues and clears the signed vendor agreement.',
    nav: ['Dashboard', 'Overview', 'Assessments', 'Queue', 'Reviewer Panel', 'Escalations'],
    recordTabs: ['Overview', 'Profile & documents', 'Reviews', 'Internal notes', 'History'],
    track: 'Legal',
  },
  director: {
    id: 'director',
    label: 'Director · Approver',
    persona: 'Deepa Iyer',
    initials: 'DI',
    icon: 'workspace_premium',
    blurb: 'Gives final vendor approval once all tracks are cleared.',
    nav: [
      'Dashboard',
      'Overview',
      'Suppliers',
      'My Requests',
      'Assessments',
      'Queue',
      'Escalations',
      'Reviewer Panel',
      'Name-match Review',
      'Performance',
      'Analytics',
      'Support',
      'Support Queue',
      'Support Centre',
    ],
    recordTabs: '*',
    track: null,
  },
  admin: {
    id: 'admin',
    label: 'Platform Admin',
    persona: 'Vikram Singh',
    initials: 'VS',
    icon: 'admin_panel_settings',
    blurb: 'Full platform access, including settings and integrations.',
    nav: '*',
    recordTabs: '*',
    track: null,
  },
};

// --- Access helpers --------------------------------------------------------

export function canSeeNav(role: AppRole, label: string): boolean {
  const def = ROLE_DEFS[role];
  return def.nav === '*' || def.nav.includes(label);
}

/** A screen's `activeNav` is its section label — reuse the nav whitelist. */
export function canSeeSection(role: AppRole, section: string): boolean {
  return canSeeNav(role, section);
}

// The audit trail is visible to every stakeholder — transparency of *what
// happened* is not privileged, even where the underlying detail is.
const ALWAYS_VISIBLE_TABS = ['History'];

export function canSeeTab(role: AppRole, tab: string): boolean {
  if (ALWAYS_VISIBLE_TABS.includes(tab)) return true;
  const def = ROLE_DEFS[role];
  return def.recordTabs === '*' || def.recordTabs.includes(tab);
}

// Depth gate: everyone on the record may see that a bank account exists and its
// verification status, but only finance (its reviewers), the director and admin
// may reveal the account/IFSC digits. Scope decides which tabs you see; depth
// decides how far into the sensitive fields you can go.
const BANK_DETAIL_ROLES: AppRole[] = ['finance', 'director', 'admin'];
export function canSeeBankDetails(role: AppRole): boolean {
  return BANK_DETAIL_ROLES.includes(role);
}

// Action gate: inviting a supplier is Procurement's job. Deliberately tied to
// the 'Send Invitation' nav leaf rather than a separate role list, so the
// sidebar entry and every in-screen invite shortcut can never disagree. Call
// this instead of matching the nav label at each call site.
const INVITE_NAV_LABEL = 'Send Invitation';
export function canInviteSupplier(role: AppRole): boolean {
  return canSeeNav(role, INVITE_NAV_LABEL);
}

// --- Context ---------------------------------------------------------------

interface RoleContextValue {
  /** The EFFECTIVE role the app renders as. Normally the signed-in identity, but
   *  when a Platform Admin is previewing the platform as another stakeholder this
   *  is the impersonated role — so all gating (nav, sections, tabs, content)
   *  follows the preview with no extra wiring. Valid whenever `authed`. */
  role: AppRole;
  /** The true signed-in identity, independent of any admin preview. Use this for
   *  the "Signed in as" display and to decide who may impersonate. */
  identityRole: AppRole;
  /** True when a Platform Admin is previewing the platform as another role. */
  isImpersonating: boolean;
  /** Whether a session is established (a stakeholder has signed in). */
  authed: boolean;
  /** Establish a session as the given role (called from the sign-in screen). */
  signIn: (role: AppRole) => void;
  /** End the session and return to a signed-out state. */
  signOut: () => void;
  /** Admin-only: preview the platform as `role`, or pass null to return to admin.
   *  A no-op for any identity other than Platform Admin. */
  viewAs: (role: AppRole | null) => void;
}

const STORAGE_KEY = 'nw-session-role';
const VIEW_AS_KEY = 'nw-view-as';
// A placeholder role used only while signed out; never rendered, because AppShell
// redirects to sign-in before any gated screen reads it.
const SIGNED_OUT_PLACEHOLDER: AppRole = 'requestor';

const RoleContext = createContext<RoleContextValue>({
  role: SIGNED_OUT_PLACEHOLDER,
  identityRole: SIGNED_OUT_PLACEHOLDER,
  isImpersonating: false,
  authed: false,
  signIn: () => {},
  signOut: () => {},
  viewAs: () => {},
});

const readStored = (key: string): AppRole | null => {
  const stored = typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null;
  return stored && stored in ROLE_DEFS ? (stored as AppRole) : null;
};

export function RoleProvider({ children }: { children: ReactNode }) {
  // The signed-in identity (null = signed out). RBAC is bound to this, not a free switch.
  const [identity, setIdentity] = useState<AppRole | null>(() => readStored(STORAGE_KEY));
  // Admin-only preview overlay. Only restored from storage if the identity is admin.
  const [impersonating, setImpersonating] = useState<AppRole | null>(() =>
    readStored(STORAGE_KEY) === 'admin' ? readStored(VIEW_AS_KEY) : null,
  );

  const signIn = (next: AppRole) => {
    setIdentity(next);
    setImpersonating(null);
    try {
      localStorage.setItem(STORAGE_KEY, next);
      localStorage.removeItem(VIEW_AS_KEY);
    } catch {
      /* storage may be unavailable (private mode); session still works in-memory */
    }
  };

  const signOut = () => {
    setIdentity(null);
    setImpersonating(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(VIEW_AS_KEY);
    } catch {
      /* ignore */
    }
  };

  const viewAs = (next: AppRole | null) => {
    // Only a Platform Admin may preview other roles.
    if (identity !== 'admin') return;
    const target = next && next !== 'admin' ? next : null;
    setImpersonating(target);
    try {
      if (target) localStorage.setItem(VIEW_AS_KEY, target);
      else localStorage.removeItem(VIEW_AS_KEY);
    } catch {
      /* ignore */
    }
  };

  const effective = impersonating ?? identity;
  const value: RoleContextValue = {
    role: effective ?? SIGNED_OUT_PLACEHOLDER,
    identityRole: identity ?? SIGNED_OUT_PLACEHOLDER,
    isImpersonating: impersonating !== null,
    authed: identity !== null,
    signIn,
    signOut,
    viewAs,
  };
  return <RoleContext.Provider value={value}>{children}</RoleContext.Provider>;
}

export function useRole(): RoleContextValue {
  return useContext(RoleContext);
}
