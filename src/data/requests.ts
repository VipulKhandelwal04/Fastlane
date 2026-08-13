import type { BadgeTone } from '../components/Badge';

/**
 * Product requests raised by a requestor — the single source of truth for both the
 * Overview "My requests" card and the dedicated My Requests screen.
 *
 * A request moves through a fixed sourcing lifecycle. `stageIndex` is how far it has
 * got; the tracker derives each step's state from it so a later step can never show
 * complete before an earlier one. The final step issues the Vendor ID used in ERP.
 */

export const REQUEST_STAGES = [
  { key: 'submitted', label: 'Request raised', shortLabel: 'Req Raised', icon: 'edit_note', hint: 'You submitted the product request' },
  { key: 'picked', label: 'Picked by Sourcing', shortLabel: 'With Sourcing', icon: 'assignment_ind', hint: 'Procurement picked it up' },
  { key: 'invited', label: 'Invitation sent', shortLabel: 'Invited', icon: 'send', hint: 'Vendor invited to onboard' },
  { key: 'onboarding', label: 'Supplier onboarding', shortLabel: 'Onboarding', icon: 'fact_check', hint: 'Vendor completing review' },
  { key: 'approved', label: 'Approved · Vendor ID', shortLabel: 'Approved', icon: 'verified', hint: 'Ready to raise the PO in ERP' },
] as const;

export type StageKey = (typeof REQUEST_STAGES)[number]['key'];

export interface ProductRequest {
  ref: string;
  product: string; // what was requested, in the requestor's words
  category: string;
  preferredVendor: string;
  budget: string; // formatted, e.g. "₹2.5 Cr"
  raisedOn: string; // display, e.g. "Oct 24, 2024"
  raisedAt: string; // ISO date for sorting + day-count, e.g. "2024-10-24"
  /** ISO date the Vendor ID was issued (final approval). Set only when complete. */
  approvedAt?: string;
  /** Index into REQUEST_STAGES of the current stage (0-based). */
  stageIndex: number;
  /** Timestamp per stage, aligned to REQUEST_STAGES. A reached stage has a
   *  timestamp; stages not yet reached are null. */
  stageDates: (string | null)[];
  /** True once the final stage is fully complete (vendor approved) — the last
   *  step then renders done rather than in-progress. */
  complete?: boolean;
  status: string;
  statusTone: BadgeTone;
  /** Who currently holds it / last actor, shown against the current stage. */
  handledBy: string;
  vendorId: string | null;
  /** Application ref of the resulting onboarding record, once one exists. */
  recordRef: string | null;
  /** Only set when recordRef is null — why there's nothing to view yet (or,
   *  for a declined/expired invitation, why there never will be). Shown in
   *  place of "View record" so the disabled state explains itself instead of
   *  looking like a broken link. */
  recordUnavailableReason?: string;
  /** Set when this request re-raises the same sourcing need after an earlier
   *  invitation on it fell through (declined/expired). Points at that original
   *  request's ref; shown as a subtext line linking the two so the history
   *  reads as "re-sourced", not as an unrelated duplicate. */
  parentRef?: string;
}

/** Whole days between two ISO dates (b − a). */
export function daysBetween(aIso: string, bIso: string): number {
  const ms = new Date(bIso).getTime() - new Date(aIso).getTime();
  return Math.round(ms / 86_400_000);
}

/**
 * Days from the request being raised to the Vendor ID being issued. Returns a
 * finished count once approved, or the days elapsed so far while still in flight.
 */
export function vendorIdDays(
  r: ProductRequest,
  todayIso = new Date().toISOString().slice(0, 10),
): { days: number; done: boolean } {
  const end = r.approvedAt ?? todayIso;
  return { days: daysBetween(r.raisedAt, end), done: !!r.approvedAt };
}

export const PRODUCT_REQUESTS: ProductRequest[] = ([
  {
    ref: 'PR-8924',
    product: 'Structural steel & heavy fabrication — new plant expansion',
    category: 'Industrial & Manufacturing',
    preferredVendor: 'Contoso Heavy Industries',
    budget: '₹2.5 Cr',
    raisedOn: 'Oct 24, 2024',
    raisedAt: '2024-10-24',
    stageIndex: 3, // in supplier onboarding
    stageDates: ['Oct 24, 2024 · 09:00', 'Oct 24, 2024 · 11:20', 'Oct 24, 2024 · 15:40', 'Oct 25, 2024 · 09:10', null],
    status: 'Onboarding in Progress',
    statusTone: 'warning',
    handledBy: 'Sarah Jenkins · IT/Security',
    vendorId: null,
    recordRef: 'APP-2024-08924',
  },
  {
    ref: 'PR-8710',
    product: '200 developer laptops & docking stations',
    category: 'IT & Hardware',
    preferredVendor: 'TechNova Solutions',
    budget: '₹1.8 Cr',
    raisedOn: 'Oct 15, 2024',
    raisedAt: '2024-10-15',
    approvedAt: '2024-10-24',
    stageIndex: 4, // approved
    stageDates: ['Oct 15, 2024 · 10:00', 'Oct 15, 2024 · 13:15', 'Oct 16, 2024 · 09:30', 'Oct 16, 2024 · 14:00', 'Oct 24, 2024 · 09:30'],
    complete: true,
    status: 'Approved',
    statusTone: 'success',
    handledBy: 'Deepa Iyer · Director',
    vendorId: 'V-100482',
    recordRef: 'APP-2024-08815',
  },
  {
    ref: 'PR-8951',
    product: 'Facility housekeeping & pantry services — Pune office',
    category: 'Facilities',
    preferredVendor: 'Not specified',
    budget: '₹40 L',
    raisedOn: 'Nov 06, 2024',
    raisedAt: '2024-11-06',
    stageIndex: 1, // picked by sourcing, not yet invited
    stageDates: ['Nov 06, 2024 · 14:30', 'Nov 07, 2024 · 10:05', null, null, null],
    status: 'With Sourcing',
    statusTone: 'info',
    handledBy: 'Anita Rao · Procurement',
    vendorId: null,
    recordRef: null,
    recordUnavailableReason: 'Awaiting supplier invite',
  },
  {
    ref: 'PR-8963',
    product: 'Annual cybersecurity audit & pen-testing retainer',
    category: 'Professional Services',
    preferredVendor: 'Not specified',
    budget: '₹65 L',
    raisedOn: 'Nov 08, 2024',
    raisedAt: '2024-11-08',
    stageIndex: 0, // just submitted
    stageDates: ['Nov 08, 2024 · 09:12', null, null, null, null],
    status: 'Submitted',
    statusTone: 'neutral',
    handledBy: 'Awaiting Sourcing pickup',
    vendorId: null,
    recordRef: null,
    recordUnavailableReason: 'Awaiting Sourcing pickup',
  },
  // --- Reconciled against the supplier portal's SUPPLIER_ACCOUNTS roster
  // (src/data/supplier.tsx) — every supplier with a live account traces back
  // to a request here, so "every product request you've raised" is actually
  // true instead of silently dropping the ones that reached invitation.
  {
    ref: 'PR-8901',
    product: 'Specialty industrial chemicals & solvents supply',
    category: 'Chemicals & Materials',
    preferredVendor: 'Aster Chemicals',
    budget: '₹1.2 Cr',
    raisedOn: 'Nov 01, 2024',
    raisedAt: '2024-11-01',
    stageIndex: 3, // in supplier onboarding — application submitted Nov 08, now under review
    stageDates: ['Nov 01, 2024 · 10:00', 'Nov 01, 2024 · 15:40', 'Nov 04, 2024 · 09:00', 'Nov 08, 2024 · 09:00', null],
    status: 'Onboarding in Progress',
    statusTone: 'warning',
    handledBy: 'Sarah Jenkins · IT/Security',
    vendorId: null,
    recordRef: 'APP-2024-08972',
  },
  {
    ref: 'PR-8842',
    product: 'Freight & logistics services — Mumbai/Pune regional lanes',
    category: 'Freight & Logistics',
    preferredVendor: 'GlobeTrek Logistics',
    budget: '₹85 L',
    raisedOn: 'Oct 28, 2024',
    raisedAt: '2024-10-28',
    stageIndex: 3, // in supplier onboarding — application submitted Nov 02, now under review
    stageDates: ['Oct 28, 2024 · 11:00', 'Oct 28, 2024 · 16:10', 'Oct 30, 2024 · 09:30', 'Nov 02, 2024 · 09:00', null],
    status: 'Onboarding in Progress',
    statusTone: 'warning',
    handledBy: 'Sarah Jenkins · IT/Security',
    vendorId: null,
    recordRef: 'APP-2024-08841',
  },
  {
    ref: 'PR-8988',
    product: 'Catering & pantry food-supply contract',
    category: 'Food & Beverage',
    preferredVendor: 'Meridian Foods',
    budget: '₹35 L',
    raisedOn: 'Nov 04, 2024',
    raisedAt: '2024-11-04',
    stageIndex: 3, // supplier picked up the invitation and is mid-onboarding, application not yet submitted
    stageDates: ['Nov 04, 2024 · 09:30', 'Nov 04, 2024 · 14:00', 'Nov 04, 2024 · 09:30', 'Nov 05, 2024 · 10:00', null],
    status: 'Onboarding in Progress',
    statusTone: 'warning',
    handledBy: 'Meridian Foods (supplier)',
    vendorId: null,
    recordRef: 'APP-2024-08990',
  },
  {
    ref: 'PR-8993',
    product: 'Automotive spare parts — replacement inventory',
    category: 'Automotive',
    preferredVendor: 'Pinnacle Auto Parts',
    budget: '₹28 L',
    raisedOn: 'Oct 30, 2024',
    raisedAt: '2024-10-30',
    stageIndex: 2, // invitation sent — declined before submitting
    stageDates: ['Oct 30, 2024 · 10:15', 'Oct 30, 2024 · 15:00', 'Oct 31, 2024 · 09:00', null, null],
    status: 'Declined',
    statusTone: 'error',
    handledBy: 'Anita Rao · Procurement',
    vendorId: null,
    recordRef: null,
    recordUnavailableReason: 'Invitation declined — no record was created',
  },
  {
    ref: 'PR-8994',
    product: 'Freight forwarding — expedited domestic routes',
    category: 'Freight & Logistics',
    preferredVendor: 'Orbit Freight',
    budget: '₹45 L',
    raisedOn: 'Oct 20, 2024',
    raisedAt: '2024-10-20',
    stageIndex: 2, // invitation sent — link lapsed before submitting
    stageDates: ['Oct 20, 2024 · 09:00', 'Oct 20, 2024 · 14:20', 'Oct 21, 2024 · 09:00', null, null],
    status: 'Invitation Expired',
    statusTone: 'error',
    handledBy: 'Anita Rao · Procurement',
    vendorId: null,
    recordRef: null,
    recordUnavailableReason: 'Invitation expired — no record was created',
  },
  // --- Re-raised by Sourcing after the invitation above fell through. Same
  // need, a fresh attempt at a supplier — linked back via parentRef rather
  // than replacing the original, so the decline/expiry stays on record.
  {
    ref: 'PR-9012',
    product: 'Automotive spare parts — replacement inventory',
    category: 'Automotive',
    preferredVendor: 'Not specified',
    budget: '₹28 L',
    raisedOn: 'Nov 02, 2024',
    raisedAt: '2024-11-02',
    stageIndex: 1, // picked by sourcing — re-sourcing an alternate supplier
    stageDates: ['Nov 02, 2024 · 09:00', 'Nov 02, 2024 · 13:30', null, null, null],
    status: 'With Sourcing',
    statusTone: 'info',
    handledBy: 'Anita Rao · Procurement',
    vendorId: null,
    recordRef: null,
    recordUnavailableReason: 'Awaiting supplier invite',
    parentRef: 'PR-8993',
  },
  {
    ref: 'PR-9013',
    product: 'Freight forwarding — expedited domestic routes',
    category: 'Freight & Logistics',
    preferredVendor: 'Not specified',
    budget: '₹45 L',
    raisedOn: 'Oct 23, 2024',
    raisedAt: '2024-10-23',
    stageIndex: 1, // picked by sourcing — re-sourcing an alternate supplier
    stageDates: ['Oct 23, 2024 · 09:00', 'Oct 23, 2024 · 12:15', null, null, null],
    status: 'With Sourcing',
    statusTone: 'info',
    handledBy: 'Anita Rao · Procurement',
    vendorId: null,
    recordRef: null,
    recordUnavailableReason: 'Awaiting supplier invite',
    parentRef: 'PR-8994',
  },
] satisfies ProductRequest[])
  // Newest raised request first.
  .slice()
  .sort((a, b) => b.raisedAt.localeCompare(a.raisedAt));
