/**
 * The pending supplier invitation — a single source of truth for the invited
 * company, shown on the invitation landing and carried as the portal identity
 * through the (pre-account) onboarding flow, so the whole journey is consistent
 * with who was invited. There is no password account: a supplier registers by
 * completing onboarding, and signs in later with a one-time code emailed to this
 * address (see SupplierSignIn).
 */
export const INVITATION = {
  company: 'Acme Manufacturing Corp.',
  initials: 'AM',
  email: 'purchasing@acmecorp.com',
  invitedBy: 'Sarah Jenkins, Procurement Director',
  category: 'Industrial Equipment',
  reference: 'INV-2024-8992',
  respondBy: 'October 25, 2024',
};
