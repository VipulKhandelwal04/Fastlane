import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Groups `lazy()`-loaded screens (src/screens/registry.tsx) into three chunks
 * by the portal that actually visits them — mirrors each screen's `group`
 * field there. Without this, per-screen `lazy()` alone still gives 40+ tiny
 * chunks; a supplier moving through the 6-step onboarding flow would fetch a
 * new chunk per step instead of the one shared "supplier" chunk fetched once.
 * Screens not listed here (Gallery, and anything added later) get Rollup's
 * default per-module chunk — update this list alongside registry.tsx's
 * `group` field when adding a screen, rather than leaving it unchunked.
 */
const STAFF_SCREENS = [
  'Overview',
  'SystemOverview',
  'SuppliersDirectory',
  'Queue',
  'Triage',
  'Escalations',
  'SupportQueue',
  'SupportCentre',
  'Integrations',
  'Analytics',
  'AuditLog',
  'WebhookLog',
  'RaiseVendorRequest',
  'MyRequests',
  'SendInvitation',
  'NameMatchReview',
  'RecordDetailCompliance',
  'InvitationsManagement',
  'InvitationDetail',
  'BackgroundWork',
  'ReviewerPanel',
  'UsersRoles',
  'Configuration',
];

const SUPPLIER_SCREENS = [
  'OnboardingCompany',
  'OnboardingRateCard',
  'OnboardingDocuments',
  'OnboardingBanking',
  'OnboardingSignatories',
  'OnboardingReview',
  'OnboardingSubmitting',
  'OnboardingConfirmation',
  'TeamManagement',
  'TrackApplication',
  'SupplierSupport',
  'ContractSigning',
  'RaiseSupportTicket',
];

const ENTRY_SCREENS = [
  'FastlaneHome',
  'RootPortalChooser',
  'InvitationLanding',
  'SupplierSignIn',
  'NewInviteConfirmation',
  'StaffSignIn',
  'InvitationExpired',
  'InvitationDeclined',
];

function portalChunk(id: string): string | undefined {
  // Shared components/data (src/components/**, src/data/**) get their own
  // chunk explicitly, resolved once up front. Staff and supplier screens both
  // depend on several of these (Button, Card, TextField, the onboarding
  // context, ...) — leaving that ambiguous produced a real Rollup
  // "Circular chunk: portal-supplier -> portal-staff -> portal-supplier"
  // build warning, since each portal chunk would otherwise need to resolve
  // the other's copy of the same shared dependency.
  if (/\/src\/(components|data)\//.test(id)) return 'shared';

  const match = /\/screens\/([^/]+)\.tsx$/.exec(id);
  if (!match) return undefined;
  const name = match[1];
  if (STAFF_SCREENS.includes(name)) return 'portal-staff';
  if (SUPPLIER_SCREENS.includes(name)) return 'portal-supplier';
  if (ENTRY_SCREENS.includes(name)) return 'portal-entry';
  return undefined;
}

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: (id) => portalChunk(id),
      },
    },
  },
});
