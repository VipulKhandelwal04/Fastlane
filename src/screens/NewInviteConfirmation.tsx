import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { Field } from '../components/Field';
import { Button } from '../components/Button';
import { AuthShell } from '../components/shells/AuthShell';
import { AppShell } from '../components/shells/AppShell';
import { useRole, canInviteSupplier } from '../data/roles';

const SENT_POINTS = [
  { icon: 'mail', text: 'Vendor receives a secure onboarding link' },
  { icon: 'timeline', text: 'Track progress in Invitations Management' },
  { icon: 'verified', text: 'GST & bank verification built in' },
];

/**
 * New Invite Confirmation — the staff-side "invitation sent" confirmation, shown
 * right after an officer sends an invite from Send Invitation. It reads the details
 * of what was just sent from router state, falling back to placeholders when reached
 * directly (e.g. the "Last invite sent" shortcut in the Suppliers directory).
 * Archetype: terminal / confirmation page. Uses the shared component library.
 */

// --- Types & data ---------------------------------------------------------

interface DetailRow {
  label: string;
  value: string;
  /** Reference / date rows render in tabular-nums. */
  mono?: boolean;
}

/** Details of the just-sent invitation, passed via router state from Send Invitation. */
interface SentInvite {
  company?: string;
  email?: string;
  category?: string;
  request?: string;
}

const CONTENT = {
  icon: 'mark_email_read',
  headline: 'Invitation sent',
  body: 'We’ve emailed the vendor a secure link to start onboarding. You can track their progress in Invitations Management.',
  status: 'Invitation sent successfully',
  detailsTitle: 'Invitation details',
  primaryCta: 'Back to invitations',
  secondaryCta: 'Send another invitation',
  copyright: '© 2026 Northwind Traders. All rights reserved.',
};

// --- Regions --------------------------------------------------------------

function SuccessHero({ company }: { company: string }) {
  return (
    <div className="flex flex-col items-center text-center gap-6">
      <div className="w-16 h-16 rounded-full bg-surface-container-low flex items-center justify-center text-primary-container">
        <Icon name={CONTENT.icon} fill className="text-3xl" />
      </div>

      <div className="flex flex-col gap-3">
        <h1 className="text-display-h1-mobile md:text-display-h1 text-text-near-black">{CONTENT.headline}</h1>
        <p className="text-body-base text-secondary max-w-sm mx-auto">
          We’ve emailed <span className="font-semibold text-on-surface">{company}</span> a secure link to start
          onboarding. You can track their progress in Invitations Management.
        </p>
      </div>

      <Badge tone="neutral" className="px-4 py-2 uppercase tracking-wider text-on-surface-variant">
        <span className="w-2 h-2 rounded-full bg-status-green" />
        {CONTENT.status}
      </Badge>
    </div>
  );
}

function RequestDetailsCard({ rows }: { rows: DetailRow[] }) {
  return (
    <Card className="w-full p-8 text-left">
      <h2 className="text-headline-md text-text-near-black mb-6 pb-4 border-b border-border-hairline">
        {CONTENT.detailsTitle}
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        {rows.map((row) => (
          <Field key={row.label} label={row.label} value={row.value} mono={row.mono} />
        ))}
      </div>
    </Card>
  );
}

// --- Screen ---------------------------------------------------------------

export default function NewInviteConfirmation() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const sent = (state ?? {}) as SentInvite;
  const { role, authed } = useRole();

  // AuthShell is a public entry layout with no session or role check, so this
  // post-send screen guards itself: no session → sign-in; a role that can't
  // invite → the standard in-app "Access restricted" panel.
  if (!authed) return <Navigate to="/sign-in" replace />;
  if (!canInviteSupplier(role)) {
    return (
      <AppShell activeNav="Suppliers" access={{ check: canInviteSupplier, label: 'Send Invitation' }}>
        {null}
      </AppShell>
    );
  }

  // Reflect what was actually sent; fall back to placeholders when reached directly.
  const company = sent.company || 'the vendor';
  const rows: DetailRow[] = [
    { label: 'Sent to', value: sent.email || 'supplier@company.com' },
    { label: 'Company on file', value: sent.company || 'Globex Corporation' },
    { label: 'Category', value: sent.category || 'Industrial & Manufacturing' },
    { label: 'Related request', value: sent.request || 'REQ-2024-0892', mono: true },
  ];

  return (
    <AuthShell
      portalLabel="Staff portal"
      title="Invitation on its way."
      subtitle="The vendor gets a secure link to begin onboarding — you can track it end to end."
      points={SENT_POINTS}
      footer={<p className="text-metadata text-text-faint">{CONTENT.copyright}</p>}
    >
      <div className="w-full max-w-max-width-form flex flex-col items-center gap-8">
        <SuccessHero company={company} />
        <RequestDetailsCard rows={rows} />

        <div className="flex flex-col sm:flex-row items-center gap-3">
          <Button variant="primary" size="md" className="py-3 px-6" onClick={() => navigate('/invitations-management')}>
            {CONTENT.primaryCta}
          </Button>
          <Button variant="quiet" size="md" onClick={() => navigate('/send-invitation')}>
            {CONTENT.secondaryCta}
          </Button>
        </div>
      </div>
    </AuthShell>
  );
}
