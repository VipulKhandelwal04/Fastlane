/**
 * Draft rate card — the commercial rates proposed for a supplier. Shown for
 * consent during onboarding (Review & submit) and again, read-only "as agreed",
 * on the contract the signatory signs. One definition so the two never diverge.
 */

export interface RateLine {
  item: string;
  unit: string;
  rate: string; // formatted, e.g. "₹1,20,000 / month"
  notes?: string;
}

export const RATE_CARD: RateLine[] = [
  { item: 'Structural steel fabrication', unit: 'per metric tonne', rate: '₹68,500', notes: 'Grade E250, incl. finishing' },
  { item: 'On-site installation crew', unit: 'per day', rate: '₹42,000', notes: '8-person crew' },
  { item: 'Heavy equipment mobilisation', unit: 'per deployment', rate: '₹1,85,000' },
  { item: 'Priority support & maintenance', unit: 'per month', rate: '₹75,000', notes: 'SLA: 24h response' },
];

export const RATE_CARD_META = {
  effective: 'FY 2024–25',
  reviewCycle: 'Reviewed annually',
  currency: 'INR (₹)',
};
