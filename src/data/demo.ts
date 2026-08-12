/**
 * Every localStorage key this app writes, used to reset the demo to its
 * pristine seeded state. `nw-theme` is deliberately excluded — it's a device
 * preference, not demo data, and resetting the demo shouldn't flip someone's
 * light/dark mode.
 */
const DEMO_STORAGE_KEYS = [
  'nw-onboarding-progress', // supplier form progress, contracts, re-uploads, escalations
  'nw-support-tickets',
  'nw-session-role', // signed-in staff persona
  'nw-view-as', // admin's "preview as" role
  'nw-supplier-session', // signed-in supplier persona
];

/**
 * Clears every persisted demo state and returns to the entry point, so a
 * walkthrough can restart with none of the previous run's clicks left over —
 * sent contracts, re-upload requests, escalations, support tickets, or a
 * signed-in persona. A full reload (rather than resetting each React context
 * in place) guarantees every provider re-initializes from the now-empty
 * storage instead of missing one.
 */
export function startDemo() {
  for (const key of DEMO_STORAGE_KEYS) {
    try {
      localStorage.removeItem(key);
    } catch {
      /* storage may be unavailable (private mode); nothing to clear */
    }
  }
  window.location.href = '/fastlane';
}
