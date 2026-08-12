import { useNavigate } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { Field } from '../components/Field';
import { AuthShell } from '../components/shells/AuthShell';
import { INVITATION } from '../data/invitation';

/**
 * Invitation Landing — converted from the Stitch "Invitation Landing" screen.
 * Archetype: invitation landing — brand, who invited them, what happens next, Accept / Decline.
 * Uses the shared component library (AuthShell split-panel + Card + Badge + Field + Button).
 */

// --- Types & data (would come from your API layer) ------------------------

interface DetailRow {
  label: string;
  value: string;
  mono?: boolean;
  emphasis?: boolean;
}

interface Step {
  title: string;
  description: string;
}

const SUMMARY =
  'Northwind is inviting your company to register as an official supplier in the Industrial ' +
  'Equipment category. Completing this registration onboards your organization as an approved ' +
  'Northwind supplier. The process typically takes 10-15 minutes and requires basic company ' +
  'documentation.';

const DETAILS: DetailRow[] = [
  { label: 'Invited by', value: INVITATION.invitedBy },
  { label: 'For', value: INVITATION.company },
  { label: 'Category', value: INVITATION.category },
  { label: 'Reference', value: INVITATION.reference, mono: true },
  { label: 'Please respond by', value: INVITATION.respondBy, emphasis: true },
];

const STEPS: Step[] = [
  { title: 'Company details', description: 'Enter your company information, GSTIN/PAN, banking, and signatory.' },
  { title: 'Rate card', description: 'Review the proposed commercial rates and accept, or request a revision.' },
  { title: 'Upload documents', description: 'Submit your compliance and registration documentation.' },
  { title: 'Verification & contract', description: 'We verify your details, then your signatory e-signs the agreement to go live.' },
];

// --- Screen ---------------------------------------------------------------

export default function InvitationLanding() {
  const navigate = useNavigate();

  // The vendor reaches this welcome screen AFTER verifying their one-time code in the
  // invited sign-in, so identity is already proven and the session/progress were
  // cleared there. "Start registration" therefore hands straight off to the first
  // onboarding step — no second trip through sign-in.
  const startRegistration = () => navigate('/onboarding/company');

  return (
    <AuthShell
      portalLabel="Supplier portal"
      title="You're invited to onboard with Northwind Traders."
      subtitle="Register as an approved supplier — it takes about 10–15 minutes and needs only basic company documentation."
      footer={
        <p className="text-metadata text-text-faint border-t border-border-hairline pt-6">
          This invitation was sent to {INVITATION.email}. If you are not the correct person to handle this, please
          forward it to the appropriate contact within your organization.
        </p>
      }
    >
      <div className="w-full max-w-max-width-supplier flex flex-col gap-12">
        {/* Header */}
        <div className="text-center">
          <p className="text-mono-eyebrow text-primary uppercase tracking-widest mb-4">
            Invitation from Northwind
          </p>
          <h1 className="text-display-h1 text-text-near-black">
            You have been invited to become a supplier
          </h1>
        </div>

        {/* AI summary */}
        <Card accent className="p-6">
          <div className="flex items-start gap-4">
            <Icon name="auto_awesome" fill className="text-primary-container" />
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-headline-md text-text-near-black">What this means for you</span>
                <Badge tone="neutral">AI Summary</Badge>
              </div>
              <p className="text-body-base text-on-surface-variant leading-relaxed">{SUMMARY}</p>
            </div>
          </div>
        </Card>

        {/* Invitation details */}
        <Card>
          <div className="px-6 py-4 border-b border-border-hairline bg-surface-sunken">
            <h2 className="text-headline-md text-text-near-black">Invitation Details</h2>
          </div>
          <div className="divide-y divide-border-hairline">
            {DETAILS.map((row) => (
              <div key={row.label} className="px-6 py-4">
                <Field
                  label={row.label}
                  mono={row.mono}
                  value={
                    row.emphasis ? (
                      <span className="text-status-red font-semibold">{row.value}</span>
                    ) : (
                      row.value
                    )
                  }
                />
              </div>
            ))}
          </div>
        </Card>

        {/* What is involved */}
        <div>
          <h2 className="text-headline-md text-text-near-black mb-6">What is involved</h2>
          <ol className="space-y-4">
            {STEPS.map((step, i) => (
              <li key={step.title} className="flex items-start gap-4">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-surface-container flex items-center justify-center border border-border-hairline text-body-base text-text-near-black font-semibold">
                  {i + 1}
                </div>
                <div>
                  <h3 className="text-body-base text-text-near-black font-semibold mb-1">{step.title}</h3>
                  <p className="text-body-base text-on-surface-variant">{step.description}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        {/* Reassurance */}
        <div className="flex flex-col gap-3">
          <div className="bg-surface-sunken border border-border-hairline rounded-lg p-4 flex items-center gap-3">
            <Icon name="verified_user" className="text-status-green" />
            <p className="text-body-base text-on-surface-variant">
              We never charge suppliers to register or maintain an account on our portal.
            </p>
          </div>
          <div className="bg-surface-sunken border border-border-hairline rounded-lg p-4 flex items-center gap-3">
            <Icon name="lock_open" className="text-primary-container" />
            <p className="text-body-base text-on-surface-variant">
              No password to set up. You’ll start with your company details right away — and whenever you return, we’ll
              email a one-time code to <span className="font-semibold text-on-surface">{INVITATION.email}</span> to sign
              you in.
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col items-center gap-4">
          <Button
            variant="primary"
            className="px-8 py-3 w-full md:w-auto"
            onClick={startRegistration}
          >
            Start registration
          </Button>
          <Button variant="quiet" onClick={() => navigate('/invitation-expired')}>
            Not the right fit
          </Button>
        </div>
      </div>
    </AuthShell>
  );
}
