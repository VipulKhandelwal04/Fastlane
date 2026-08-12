import { useLocation, useNavigate } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { AuthShell } from '../components/shells/AuthShell';

const EXPIRED_POINTS = [
  { icon: 'schedule', text: 'Invitation links expire after 7 days' },
  { icon: 'forward_to_inbox', text: 'Your procurement contact can re-issue one anytime' },
];

/**
 * Invitation Expired — converted from the Stitch "Invitation Expired" screen.
 * Archetype: terminal / empty-state page — invitation & email flows.
 * A centered card: status icon, headline, explanatory copy, primary + support actions, and a footnote.
 * Uses the shared component library.
 */

// --- Types & data (would come from your API layer) ------------------------

interface Action {
  label: string;
  variant: 'primary' | 'ghost';
  to?: string;
}

const CONTENT = {
  icon: 'history',
  title: 'Invitation Expired',
  body: 'For security, invitation links expire after 7 days. The deadline for this invitation (October 25, 2024) has passed.',
  inviteCode: 'INV-4892A',
  copyright: '© 2026 Northwind Traders. All rights reserved.',
};

const ACTIONS: Action[] = [
  { label: 'Request a new invitation', variant: 'primary', to: '/' },
  { label: 'Contact procurement support', variant: 'ghost' },
];

// --- Screen ---------------------------------------------------------------

export default function InvitationExpired() {
  const navigate = useNavigate();
  // Optional: the vendor whose invitation expired, passed from the sign-in picker.
  const company = (useLocation().state as { company?: string } | null)?.company;
  return (
    <AuthShell
      portalLabel="Supplier portal"
      title="Northwind Traders supplier onboarding."
      subtitle="Invitations are time-limited to keep onboarding secure — a fresh one is easy to request."
      points={EXPIRED_POINTS}
      footer={<p className="text-metadata text-text-faint">{CONTENT.copyright}</p>}
    >
      <Card className="w-full max-w-md p-8 md:p-10 flex flex-col items-center text-center">
        <div className="w-16 h-16 rounded-full bg-surface-container-low flex items-center justify-center mb-6 border border-border-hairline">
          <Icon name={CONTENT.icon} className="text-secondary text-4xl" />
        </div>

        <h1 className="text-headline-md text-text-near-black mb-4">{CONTENT.title}</h1>

        {company && (
          <p className="text-body-base text-text-near-black font-semibold mb-2">{company}</p>
        )}
        <p className="text-body-base text-on-surface-variant mb-8 max-w-sm">{CONTENT.body}</p>

        <div className="flex flex-col w-full gap-4 mb-8">
          {ACTIONS.map((action) => (
            <Button
              key={action.label}
              variant={action.variant === 'primary' ? 'primary' : 'quiet'}
              fullWidth
              onClick={action.to ? () => navigate(action.to!) : undefined}
            >
              {action.label}
            </Button>
          ))}
        </div>

        <div className="w-full pt-6 border-t border-border-hairline">
          <p className="text-metadata text-text-faint">
            If you continue to experience issues, please reference invite code{' '}
            <span className="text-tabular-mono text-secondary">{CONTENT.inviteCode}</span> when contacting support.
          </p>
        </div>
      </Card>
    </AuthShell>
  );
}
