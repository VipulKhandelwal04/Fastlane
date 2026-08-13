import { lazy, type ReactNode } from 'react';

/**
 * Every screen loads on demand via `lazy()` instead of one ~570KB bundle
 * loaded upfront regardless of which portal a visitor lands in — a supplier
 * never needs the internal reviewer app's code, and vice versa. The
 * `<Suspense>` boundary that shows while a chunk loads lives in router.tsx.
 * `vite.config.ts`'s `manualChunks` groups these by portal (internal app /
 * supplier onboarding & portal / auth & entry) so navigating screen-to-screen
 * within one portal doesn't re-fetch a new chunk per screen.
 */
const SuppliersDirectory = lazy(() => import('./SuppliersDirectory'));
const OnboardingCompany = lazy(() => import('./OnboardingCompany'));
const OnboardingRateCard = lazy(() => import('./OnboardingRateCard'));
const OnboardingDocuments = lazy(() => import('./OnboardingDocuments'));
const OnboardingBanking = lazy(() => import('./OnboardingBanking'));
const OnboardingSignatories = lazy(() => import('./OnboardingSignatories'));
const OnboardingReview = lazy(() => import('./OnboardingReview'));
const OnboardingSubmitting = lazy(() => import('./OnboardingSubmitting'));
const OnboardingConfirmation = lazy(() => import('./OnboardingConfirmation'));
// OnboardingValidationErrors merged into OnboardingCompany (inline validation).
const Overview = lazy(() => import('./Overview'));
const SystemOverview = lazy(() => import('./SystemOverview'));
const Queue = lazy(() => import('./Queue'));
const Triage = lazy(() => import('./Triage'));
const Analytics = lazy(() => import('./Analytics'));
const AuditLog = lazy(() => import('./AuditLog'));
const WebhookLog = lazy(() => import('./WebhookLog'));
const TeamManagement = lazy(() => import('./TeamManagement'));
const UsersRoles = lazy(() => import('./UsersRoles'));
const Configuration = lazy(() => import('./Configuration'));
const ReviewerPanel = lazy(() => import('./ReviewerPanel'));
const Integrations = lazy(() => import('./Integrations'));
const SupportCentre = lazy(() => import('./SupportCentre'));
const SupportQueue = lazy(() => import('./SupportQueue'));
const Escalations = lazy(() => import('./Escalations'));
// BankConfirmationStatus removed — verification is now inline on the Banking step.
const RootPortalChooser = lazy(() => import('./RootPortalChooser'));
const InvitationLanding = lazy(() => import('./InvitationLanding'));
const SupplierSignIn = lazy(() => import('./SupplierSignIn'));
const InvitationExpired = lazy(() => import('./InvitationExpired'));
const StaffSignIn = lazy(() => import('./StaffSignIn'));
const TrackApplication = lazy(() => import('./TrackApplication'));
const ContractSigning = lazy(() => import('./ContractSigning'));
const SupplierSupport = lazy(() => import('./SupplierSupport'));
const FastlaneHome = lazy(() => import('./FastlaneHome'));
const RaiseVendorRequest = lazy(() => import('./RaiseVendorRequest'));
const MyRequests = lazy(() => import('./MyRequests'));
const InvitationDetail = lazy(() => import('./InvitationDetail'));
const SendInvitation = lazy(() => import('./SendInvitation'));
const RaiseSupportTicket = lazy(() => import('./RaiseSupportTicket'));
// DocumentResubmission merged into OnboardingDocuments (per-document rejected/re-upload state).
const NameMatchReview = lazy(() => import('./NameMatchReview'));
const InvitationsManagement = lazy(() => import('./InvitationsManagement'));
const NewInviteConfirmation = lazy(() => import('./NewInviteConfirmation'));
const RecordDetailCompliance = lazy(() => import('./RecordDetailCompliance'));
const BackgroundWork = lazy(() => import('./BackgroundWork'));
const InvitationDeclined = lazy(() => import('./InvitationDeclined'));

/**
 * Single source of truth for screen templates.
 * Drives BOTH the router and the grouped gallery — kept in its own module so
 * neither router nor Gallery imports the other.
 */
export interface ScreenEntry {
  path: string;
  title: string;
  archetype: string;
  icon: string;
  group: string;
  element: ReactNode;
  /** Route exists but is not shown as a gallery card (e.g. status variants). */
  hideFromGallery?: boolean;
}

export const SCREENS: ScreenEntry[] = [
  // --- Internal app (staff) ---
  { path: '/overview', title: 'Overview', archetype: 'Dashboard', icon: 'dashboard', group: 'Internal app', element: <Overview />, hideFromGallery: true },
  { path: '/system-overview', title: 'System Overview', archetype: 'Ops dashboard', icon: 'monitoring', group: 'Internal app', element: <SystemOverview />, hideFromGallery: true },
  { path: '/suppliers', title: 'Suppliers Directory', archetype: 'Data directory', icon: 'factory', group: 'Internal app', element: <SuppliersDirectory />, hideFromGallery: true },
  { path: '/queue', title: 'Queue', archetype: 'Work queue', icon: 'checklist', group: 'Internal app', element: <Queue />, hideFromGallery: true },
  { path: '/triage', title: 'Triage', archetype: 'Review workspace', icon: 'inbox', group: 'Internal app', element: <Triage />, hideFromGallery: true },
  { path: '/escalations', title: 'Escalations', archetype: 'Priority cases', icon: 'priority_high', group: 'Internal app', element: <Escalations />, hideFromGallery: true },
  { path: '/support-queue', title: 'Support Queue', archetype: 'Ticket queue', icon: 'support_agent', group: 'Internal app', element: <SupportQueue />, hideFromGallery: true },
  { path: '/support-centre', title: 'Support Centre', archetype: 'Help hub', icon: 'help_center', group: 'Internal app', element: <SupportCentre />, hideFromGallery: true },
  { path: '/integrations', title: 'Integrations', archetype: 'Admin · connections', icon: 'extension', group: 'Internal app', element: <Integrations />, hideFromGallery: true },
  { path: '/analytics', title: 'Analytics', archetype: 'Metrics dashboard', icon: 'insights', group: 'Internal app', element: <Analytics />, hideFromGallery: true },
  { path: '/audit-log', title: 'Audit Log', archetype: 'Event log', icon: 'history_edu', group: 'Internal app', element: <AuditLog />, hideFromGallery: true },
  { path: '/webhook-log', title: 'Webhook Log', archetype: 'Delivery log', icon: 'webhook', group: 'Internal app', element: <WebhookLog />, hideFromGallery: true },
  { path: '/raise-vendor-request', title: 'New Product Request', archetype: 'Intake form', icon: 'note_add', group: 'Internal app', element: <RaiseVendorRequest />, hideFromGallery: true },
  { path: '/my-requests', title: 'My Requests', archetype: 'Request tracker', icon: 'list_alt', group: 'Internal app', element: <MyRequests />, hideFromGallery: true },
  { path: '/send-invitation', title: 'Send Invitation', archetype: 'Invitation form', icon: 'send', group: 'Internal app', element: <SendInvitation />, hideFromGallery: true },
  { path: '/name-match-review', title: 'Name-match Review', archetype: 'Review workspace', icon: 'difference', group: 'Internal app', element: <NameMatchReview />, hideFromGallery: true },
  { path: '/record-compliance', title: 'Record Detail · Compliance', archetype: 'Record detail variant', icon: 'policy', group: 'Internal app', element: <RecordDetailCompliance />, hideFromGallery: true },
  { path: '/record-compliance/:ref', title: 'Record Detail · Compliance', archetype: 'Record detail variant', icon: 'policy', group: 'Internal app', element: <RecordDetailCompliance />, hideFromGallery: true },
  { path: '/invitations-management', title: 'Invitations Management', archetype: 'Invitations admin', icon: 'forward_to_inbox', group: 'Internal app', element: <InvitationsManagement />, hideFromGallery: true },
  { path: '/invitation-detail', title: 'Invitation Detail', archetype: 'Record detail variant', icon: 'mail', group: 'Internal app', element: <InvitationDetail />, hideFromGallery: true },
  { path: '/invitation-detail/:ref', title: 'Invitation Detail', archetype: 'Record detail variant', icon: 'mail', group: 'Internal app', element: <InvitationDetail />, hideFromGallery: true },
  { path: '/background-work', title: 'Background Work', archetype: 'Async jobs', icon: 'settings_suggest', group: 'Internal app', element: <BackgroundWork />, hideFromGallery: true },
  { path: '/reviewer-panel', title: 'Reviewer Panel', archetype: 'Decision workspace', icon: 'reviews', group: 'Internal app', element: <ReviewerPanel />, hideFromGallery: true },
  { path: '/team', title: 'Team Management', archetype: 'Portal · members', icon: 'group', group: 'Supplier portal', element: <TeamManagement />, hideFromGallery: true },
  { path: '/users-roles', title: 'Users & Roles', archetype: 'Admin · RBAC', icon: 'admin_panel_settings', group: 'Internal app', element: <UsersRoles />, hideFromGallery: true },
  { path: '/configuration', title: 'Configuration', archetype: 'Admin · settings', icon: 'tune', group: 'Internal app', element: <Configuration />, hideFromGallery: true },

  // --- Supplier onboarding (in step order) ---
  { path: '/onboarding/company', title: 'Company details', archetype: 'Onboarding · step 1', icon: 'apartment', group: 'Supplier onboarding', element: <OnboardingCompany /> },
  { path: '/onboarding/rate-card', title: 'Rate card', archetype: 'Onboarding · step 2', icon: 'request_quote', group: 'Supplier onboarding', element: <OnboardingRateCard /> },
  { path: '/onboarding/documents', title: 'Documents', archetype: 'Onboarding · step 3', icon: 'folder', group: 'Supplier onboarding', element: <OnboardingDocuments /> },
  { path: '/onboarding/banking', title: 'Banking', archetype: 'Onboarding · step 4', icon: 'account_balance', group: 'Supplier onboarding', element: <OnboardingBanking /> },
  { path: '/onboarding/signatories', title: 'Signatories', archetype: 'Onboarding · step 5', icon: 'group', group: 'Supplier onboarding', element: <OnboardingSignatories /> },
  { path: '/onboarding/review', title: 'Review & submit', archetype: 'Onboarding · step 6', icon: 'fact_check', group: 'Supplier onboarding', element: <OnboardingReview /> },
  { path: '/onboarding/submitting', title: 'Submitting', archetype: 'Onboarding · processing', icon: 'cloud_sync', group: 'Supplier onboarding', element: <OnboardingSubmitting /> },
  { path: '/onboarding/confirmation', title: 'Submission Confirmation', archetype: 'Onboarding · success', icon: 'task_alt', group: 'Supplier onboarding', element: <OnboardingConfirmation /> },

  // --- Supplier portal ---
  { path: '/track-application', title: 'Track Application', archetype: 'Application status', icon: 'timeline', group: 'Supplier portal', element: <TrackApplication /> },
  { path: '/support', title: 'Support', archetype: 'Ticket list', icon: 'support_agent', group: 'Supplier portal', element: <SupplierSupport />, hideFromGallery: true },
  { path: '/contract', title: 'Sign Contract', archetype: 'Contract e-signature', icon: 'draw', group: 'Supplier portal', element: <ContractSigning />, hideFromGallery: true },
  { path: '/raise-support-ticket', title: 'Raise Support Ticket', archetype: 'Support form', icon: 'contact_support', group: 'Supplier portal', element: <RaiseSupportTicket />, hideFromGallery: true },

  // --- Auth & entry ---
  { path: '/fastlane', title: 'Fastlane Home', archetype: 'Entry · landing', icon: 'rocket_launch', group: 'Auth & entry', element: <FastlaneHome />, hideFromGallery: true },
  { path: '/portal-chooser', title: 'Portal Chooser', archetype: 'Entry · root landing', icon: 'hub', group: 'Auth & entry', element: <RootPortalChooser />, hideFromGallery: true },
  { path: '/invitation', title: 'Invitation Landing', archetype: 'Entry · invite', icon: 'mail', group: 'Auth & entry', element: <InvitationLanding /> },
  { path: '/supplier-sign-in', title: 'Supplier Sign In', archetype: 'Auth · supplier', icon: 'login', group: 'Auth & entry', element: <SupplierSignIn />, hideFromGallery: true },
  { path: '/new-invite-confirmation', title: 'New Invite Confirmation', archetype: 'Invite sent', icon: 'mark_email_read', group: 'Auth & entry', element: <NewInviteConfirmation />, hideFromGallery: true },
  { path: '/sign-in', title: 'Staff Sign In', archetype: 'Auth · staff', icon: 'badge', group: 'Auth & entry', element: <StaffSignIn />, hideFromGallery: true },

  // --- Terminal states (reached from the supplier sign-in for the declined/expired personas) ---
  { path: '/invitation-expired', title: 'Invitation Expired', archetype: 'Terminal / empty state', icon: 'history', group: 'Terminal states', element: <InvitationExpired />, hideFromGallery: true },
  { path: '/invitation-declined', title: 'Invitation Declined', archetype: 'Terminal / confirmation', icon: 'cancel', group: 'Terminal states', element: <InvitationDeclined />, hideFromGallery: true },
];

/** Gallery sections in display order. */
export const GALLERY_GROUPS = [
  'Supplier onboarding',
  'Supplier portal',
  'Internal app',
  'Auth & entry',
  'Terminal states',
];
