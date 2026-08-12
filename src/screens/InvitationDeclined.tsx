import { useLocation, useNavigate } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { AuthShell } from '../components/shells/AuthShell';

const DECLINED_POINTS = [
  { icon: 'undo', text: 'A declined invitation can be re-issued anytime' },
  { icon: 'support_agent', text: 'Procurement support is a message away' },
];

/**
 * Invitation Declined — terminal confirmation for a supplier who declined their
 * invitation. Reached from the sign-in picker (the "declined" persona) or after
 * confirming a decline. The declining company is passed via router state; falls
 * back to generic copy on direct entry. Centered card (no portal chrome), since
 * there is no active portal session for a declined vendor.
 */

export default function InvitationDeclined() {
  const navigate = useNavigate();
  const company = (useLocation().state as { company?: string } | null)?.company;

  return (
    <AuthShell
      portalLabel="Supplier portal"
      title="Northwind Traders supplier onboarding."
      subtitle="Changed your mind? A declined invitation can be re-issued by your procurement contact at any time."
      points={DECLINED_POINTS}
      footer={<p className="text-metadata text-text-faint">© 2026 Northwind Traders. All rights reserved.</p>}
    >
      <Card className="w-full max-w-md p-8 md:p-10 flex flex-col items-center text-center">
        <div className="w-16 h-16 rounded-full bg-surface-container-low flex items-center justify-center mb-6 border border-border-hairline">
          <Icon name="cancel" className="text-secondary text-4xl" />
        </div>

        <h1 className="text-headline-md text-text-near-black mb-4">Invitation declined</h1>

        <p className="text-body-base text-on-surface-variant mb-8 max-w-sm">
          {company ? (
            <>
              The invitation for <span className="font-semibold text-text-near-black">{company}</span> was declined, so
              there’s no onboarding in progress.
            </>
          ) : (
            'This invitation was declined, so there’s no onboarding in progress.'
          )}{' '}
          If this was a mistake, ask your Northwind procurement contact to send a fresh invitation.
        </p>

        <div className="flex flex-col w-full gap-4 mb-8">
          <Button variant="primary" fullWidth onClick={() => navigate('/supplier-sign-in')}>
            Back to sign in
          </Button>
          <Button variant="quiet" fullWidth>
            Contact procurement support
          </Button>
        </div>

        <div className="w-full pt-6 border-t border-border-hairline">
          <p className="text-metadata text-text-faint">
            A declined invitation can be re-issued by your procurement contact at any time.
          </p>
        </div>
      </Card>
    </AuthShell>
  );
}
