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
    raisedOn: 'Jul 15, 2026',
    raisedAt: '2026-07-15',
    stageIndex: 3, // in supplier onboarding
    stageDates: ['Jul 15, 2026 · 09:00', 'Jul 15, 2026 · 11:20', 'Jul 15, 2026 · 15:40', 'Jul 16, 2026 · 09:10', null],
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
    raisedOn: 'Sep 07, 2025',
    raisedAt: '2025-09-07',
    approvedAt: '2025-09-16',
    stageIndex: 4, // approved
    stageDates: ['Sep 07, 2025 · 10:00', 'Sep 07, 2025 · 13:15', 'Sep 08, 2025 · 09:30', 'Sep 08, 2025 · 14:00', 'Sep 16, 2025 · 09:30'],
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
    raisedOn: 'Aug 11, 2026',
    raisedAt: '2026-08-11',
    stageIndex: 1, // picked by sourcing, not yet invited
    stageDates: ['Aug 11, 2026 · 14:30', 'Aug 12, 2026 · 10:05', null, null, null],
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
    raisedOn: 'Aug 13, 2026',
    raisedAt: '2026-08-13',
    stageIndex: 0, // just submitted
    stageDates: ['Aug 13, 2026 · 09:12', null, null, null, null],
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
    raisedOn: 'Jul 26, 2026',
    raisedAt: '2026-07-26',
    stageIndex: 3, // in supplier onboarding — application submitted Aug 02, now under review
    stageDates: ['Jul 26, 2026 · 10:00', 'Jul 26, 2026 · 15:40', 'Jul 29, 2026 · 09:00', 'Aug 02, 2026 · 09:00', null],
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
    raisedOn: 'Jul 22, 2026',
    raisedAt: '2026-07-22',
    stageIndex: 3, // in supplier onboarding — application submitted Jul 27, now under review
    stageDates: ['Jul 22, 2026 · 11:00', 'Jul 22, 2026 · 16:10', 'Jul 24, 2026 · 09:30', 'Jul 27, 2026 · 09:00', null],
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
    raisedOn: 'Aug 07, 2026',
    raisedAt: '2026-08-07',
    stageIndex: 3, // supplier picked up the invitation and is mid-onboarding, application not yet submitted
    stageDates: ['Aug 07, 2026 · 09:30', 'Aug 07, 2026 · 14:00', 'Aug 07, 2026 · 14:30', 'Aug 08, 2026 · 10:00', null],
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
    raisedOn: 'Jul 26, 2026',
    raisedAt: '2026-07-26',
    stageIndex: 2, // invitation sent — declined the day after, before submitting
    stageDates: ['Jul 26, 2026 · 10:15', 'Jul 26, 2026 · 15:00', 'Jul 27, 2026 · 09:00', null, null],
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
    raisedOn: 'Jul 18, 2026',
    raisedAt: '2026-07-18',
    stageIndex: 2, // invitation sent — link expired unused 7 days after being sent (Jul 19 + 7 = Jul 26)
    stageDates: ['Jul 18, 2026 · 09:00', 'Jul 18, 2026 · 14:20', 'Jul 19, 2026 · 09:00', null, null],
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
    raisedOn: 'Jul 29, 2026',
    raisedAt: '2026-07-29',
    stageIndex: 1, // picked by sourcing — re-sourcing an alternate supplier
    stageDates: ['Jul 29, 2026 · 09:00', 'Jul 29, 2026 · 13:30', null, null, null],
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
    raisedOn: 'Jul 27, 2026',
    raisedAt: '2026-07-27',
    stageIndex: 1, // picked by sourcing — raised the day after the original invitation expired
    stageDates: ['Jul 27, 2026 · 09:00', 'Jul 27, 2026 · 12:15', null, null, null],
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
