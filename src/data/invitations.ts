import type { BadgeTone } from '../components/Badge';
import { SUPPLIER_ACCOUNTS, invitationRef, type SupplierAccount, type SupplierState } from './supplier';
import { INVITATION } from './invitation';

/**
 * Sent supplier invitations — the single source of truth for both Invitations
 * Management's table and Overview's "Expiring Invitations" card, so Procurement
 * never sees a different count in one place than the other.
 *
 * DERIVED from the same SUPPLIER_ACCOUNTS roster the supplier sign-in lists
 * (plus Acme, the one pending invite): every account maps to exactly one
 * invitation whose state mirrors its onboarding lifecycle, so the two can't
 * show different vendors.
 */

export type InvitationState = 'Live' | 'Used' | 'Expired' | 'Superseded' | 'Declined';

export interface Invitation {
  ref: string;
  sentTo: string;
  purpose: string;
  state: InvitationState;
  sentAt: string;
  relative: string;
  relativeTone: string; // per-row: not derivable from state alone
}

export const STATE_TONE: Record<InvitationState, { tone: BadgeTone; icon: string }> = {
  Live: { tone: 'warning', icon: 'schedule' },
  Used: { tone: 'success', icon: 'check' },
  Expired: { tone: 'error', icon: 'close' },
  Superseded: { tone: 'neutral', icon: 'sync' },
  Declined: { tone: 'neutral', icon: 'cancel' },
};

/** Every account came from an invitation — map its onboarding state to the invitation's. */
const LIST_STATE: Record<SupplierState, InvitationState> = {
  in_review: 'Used',
  action_needed: 'Used',
  approved: 'Used',
  onboarding: 'Used', // link consumed, onboarding still in progress
  expired: 'Expired',
  declined: 'Declined',
};

/** The "Expires" cell — only Live/Expired have a meaningful expiry; Used shows when it
 *  was exercised, and onboarding/declined have no date to show. */
function expiryCell(a: SupplierAccount): Pick<Invitation, 'sentAt' | 'relative' | 'relativeTone'> {
  switch (a.state) {
    case 'in_review':
    case 'action_needed':
    case 'approved':
      return { sentAt: a.submittedOn, relative: 'exercised', relativeTone: 'text-text-faint' };
    case 'onboarding':
      return { sentAt: '—', relative: 'in progress', relativeTone: 'text-text-faint' };
    case 'expired':
      return { sentAt: 'Oct 27, 2024 · 17:00', relative: 'expired', relativeTone: 'text-status-red' };
    case 'declined':
      return { sentAt: '—', relative: 'declined', relativeTone: 'text-text-faint' };
  }
}

const STATE_ORDER: Record<InvitationState, number> = {
  Live: 0,
  Used: 1,
  Expired: 2,
  Declined: 3,
  Superseded: 4,
};

// Acme — the one live, not-yet-accepted invite (mirrors /invitation).
const ACME_INVITE: Invitation = {
  ref: INVITATION.reference,
  sentTo: INVITATION.email,
  purpose: 'Supplier onboarding',
  state: 'Live',
  sentAt: 'Oct 25, 2024 · 14:00',
  relative: 'in 3 days',
  relativeTone: 'text-status-amber',
};

// Derived from the account roster (+ Acme's pending invite) so it always lists the
// same vendors as the supplier sign-in. Grouped by state, otherwise roster order.
export const INVITATIONS: Invitation[] = [
  ACME_INVITE,
  ...SUPPLIER_ACCOUNTS.map(
    (a): Invitation => ({
      ref: invitationRef(a),
      sentTo: a.email,
      purpose: 'Supplier onboarding',
      state: LIST_STATE[a.state],
      ...expiryCell(a),
    }),
  ),
].sort((x, y) => STATE_ORDER[x.state] - STATE_ORDER[y.state]);

/** Still awaiting a supplier response — what Overview's Expiring Invitations
 *  card (Procurement's own gap: invitations they sent, not yet exercised or
 *  lapsed) needs, without re-deriving the roster mapping a second time. */
export const LIVE_INVITATIONS = INVITATIONS.filter((i) => i.state === 'Live');
