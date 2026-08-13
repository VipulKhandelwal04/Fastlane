import { useNavigate } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { Card } from '../components/Card';
import { AuthShell } from '../components/shells/AuthShell';
import { startDemo } from '../data/demo';

const CHOOSER_POINTS = [
  { icon: 'verified_user', text: 'Separate, secure sign-ins for staff & suppliers' },
  { icon: 'lock', text: 'One-time-code verification — no shared passwords' },
  { icon: 'fact_check', text: 'Compliance-grade audit from first login' },
];

/**
 * Root Portal Chooser — converted from the Stitch "Vendor onboarding" portal chooser screen.
 * Archetype: entry / routing page — pick which portal to sign in through (Staff vs Suppliers).
 * Centered header + a two-up grid of large clickable choice Cards, each routing via react-router.
 * Composes the shared component library (AuthShell split-panel, Card, Icon).
 */

// --- Types & data (would come from your API layer) ------------------------

interface PortalChoice {
  icon: string;
  title: string;
  description: string;
  cta: string;
  to: string;
}

const HEADER = {
  eyebrow: 'Northwind · procurement',
  title: 'Vendor onboarding',
  subtitle:
    'One record per supplier engagement. Please select your portal to continue the process securely.',
};

const CHOICES: PortalChoice[] = [
  {
    icon: 'badge',
    title: 'Staff',
    description:
      'Sign in with your work account to manage profiles, review applications, and access internal procurement tools.',
    cta: 'Sign in securely',
    to: '/sign-in',
  },
  {
    icon: 'storefront',
    title: 'Suppliers',
    description:
      'Continue your onboarding process, submit required compliance documents, and track your application status.',
    cta: 'Continue onboarding',
    to: '/supplier-sign-in',
  },
];

const FOOTNOTE =
  'Two separate sign-ins are maintained for security and compliance purposes. Please ensure you are accessing the correct environment.';

// --- Screen ---------------------------------------------------------------

export default function RootPortalChooser() {
  const navigate = useNavigate();

  return (
    <AuthShell
      portalLabel="Choose your portal"
      title="One secure door for every supplier engagement."
      subtitle="Staff and suppliers each have a dedicated, secure sign-in — pick yours to continue."
      points={CHOOSER_POINTS}
    >
      <div className="w-full max-w-xl flex flex-col gap-8">
        {/* Header (the brand panel carries the eyebrow) */}
        <div className="flex flex-col gap-2">
          <h1 className="text-display-h1-mobile md:text-display-h1 text-text-near-black">{HEADER.title}</h1>
          <p className="text-body-base text-secondary">Select your portal to continue.</p>
        </div>

        {/* Portal choices — stacked in the content column */}
        <div className="grid grid-cols-1 gap-gutter">
          {CHOICES.map((choice) => (
            <button
              key={choice.title}
              type="button"
              onClick={() => navigate(choice.to)}
              className="group text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-container rounded-xl"
            >
              <Card className="h-full p-6 flex items-start gap-5 transition-colors duration-300 hover:border-outline-variant">
                <div className="h-12 w-12 shrink-0 rounded-lg border border-border-hairline bg-surface-container-low flex items-center justify-center text-text-near-black transition-colors duration-300 group-hover:bg-primary-container group-hover:text-surface-pure group-hover:border-primary-container">
                  <Icon name={choice.icon} className="text-2xl" />
                </div>
                <div className="flex flex-col">
                  <h2 className="text-headline-md text-text-near-black mb-1.5">{choice.title}</h2>
                  <p className="text-body-base text-secondary mb-4">{choice.description}</p>
                  <div className="mt-auto flex items-center text-body-base text-primary font-medium transition-colors duration-300 group-hover:text-primary-container">
                    {choice.cta}
                    <Icon
                      name="arrow_forward"
                      className="ml-2 text-sm transition-transform duration-300 group-hover:translate-x-1"
                    />
                  </div>
                </div>
              </Card>
            </button>
          ))}
        </div>

        {/* Footnote */}
        <p className="text-metadata text-text-faint border-t border-border-hairline pt-6">{FOOTNOTE}</p>

        {/* Demo utility — clears every sample record, contract, escalation and
            signed-in persona this walkthrough has accumulated, then reloads
            here so a run can restart with a clean slate. */}
        <div className="flex items-center justify-between gap-3 -mt-2">
          <p className="text-metadata text-text-faint">Running a walkthrough? Reset sample data before you start.</p>
          <button
            type="button"
            onClick={startDemo}
            className="shrink-0 inline-flex items-center gap-1.5 text-metadata font-semibold text-primary hover:underline"
          >
            <Icon name="restart_alt" className="text-[16px]" />
            Start demo
          </button>
        </div>
      </div>
    </AuthShell>
  );
}
