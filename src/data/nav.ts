/** Shared navigation config — single source of truth for both nav bars. */

export interface SideNavItem {
  icon: string;
  label: string;
  /** Route to navigate to. Items without a `to` are inert placeholders (no screen yet). */
  to?: string;
  /** Connected sub-screens. When present, the item renders as an expandable dropdown. */
  children?: SideNavItem[];
}

export const SIDE_NAV_ITEMS: SideNavItem[] = [
  {
    icon: 'dashboard',
    label: 'Dashboard',
    to: '/overview',
    children: [
      { icon: 'dashboard', label: 'Overview', to: '/overview' },
      { icon: 'monitoring', label: 'System Overview', to: '/system-overview' },
    ],
  },
  {
    icon: 'factory',
    label: 'Suppliers',
    to: '/suppliers',
    children: [
      { icon: 'list_alt', label: 'My Requests', to: '/my-requests' },
      { icon: 'note_add', label: 'New Product Request', to: '/raise-vendor-request' },
      { icon: 'send', label: 'Send Invitation', to: '/send-invitation' },
      { icon: 'forward_to_inbox', label: 'Invitations Management', to: '/invitations-management' },
    ],
  },
  {
    icon: 'rule',
    label: 'Assessments',
    children: [
      { icon: 'checklist', label: 'Queue', to: '/queue' },
      { icon: 'inbox', label: 'Triage', to: '/triage' },
      { icon: 'priority_high', label: 'Escalations', to: '/escalations' },
      { icon: 'reviews', label: 'Reviewer Panel', to: '/reviewer-panel' },
      { icon: 'difference', label: 'Name-match Review', to: '/name-match-review' },
    ],
  },
  {
    icon: 'trending_up',
    label: 'Performance',
    children: [{ icon: 'insights', label: 'Analytics', to: '/analytics' }],
  },
  {
    icon: 'settings',
    label: 'Settings',
    children: [
      { icon: 'tune', label: 'Configuration', to: '/configuration' },
      { icon: 'admin_panel_settings', label: 'Users & Roles', to: '/users-roles' },
      { icon: 'extension', label: 'Integrations', to: '/integrations' },
      { icon: 'history_edu', label: 'Audit Log', to: '/audit-log' },
      { icon: 'webhook', label: 'Webhook Log', to: '/webhook-log' },
      { icon: 'settings_suggest', label: 'Background Work', to: '/background-work' },
    ],
  },
];

export const SIDE_NAV_FOOTER: SideNavItem[] = [
  {
    icon: 'help',
    label: 'Support',
    children: [
      { icon: 'support_agent', label: 'Support Queue', to: '/support-queue' },
      { icon: 'help_center', label: 'Support Centre', to: '/support-centre' },
    ],
  },
  { icon: 'logout', label: 'Sign Out', to: '/sign-in' },
];

export interface PortalNavLink {
  label: string;
  to?: string;
}

export const PORTAL_NAV_LINKS: PortalNavLink[] = [
  { label: 'Profile', to: '/onboarding/banking' },
  { label: 'Team', to: '/team' },
  { label: 'Support', to: '/support' },
];

export const PORTAL_FOOTER_LINKS: string[] = [
  'Privacy Policy',
  'Terms of Service',
  'Compliance',
  'Help Center',
];
