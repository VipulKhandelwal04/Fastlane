import { useNavigate } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { Card } from '../components/Card';
import { CenteredShell } from '../components/shells/CenteredShell';

/**
 * Root Portal Chooser — converted from the Stitch "Vendor onboarding" portal chooser screen.
 * Archetype: entry / routing page — pick which portal to sign in through (Staff vs Suppliers).
 * Centered header + a two-up grid of large clickable choice Cards, each routing via react-router.
 * Composes the shared component library (CenteredShell, Card, Icon).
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
    <CenteredShell maxWidth="wide">
      {/* CenteredShell caps <main> at max-w-auth (420px); this wider container
          holds the two-up chooser so it can breathe on larger viewports. */}
      <div className="w-full max-w-[900px] flex flex-col items-center text-center">
        {/* Header */}
        <div className="flex flex-col items-center mb-16">
          <span className="text-mono-eyebrow text-text-faint">{HEADER.eyebrow}</span>
          <h1 className="text-display-h1 text-text-near-black mt-6">{HEADER.title}</h1>
          <p className="text-body-base text-secondary mt-4 max-w-xl">{HEADER.subtitle}</p>
        </div>

        {/* Portal chooser grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter w-full max-w-4xl">
          {CHOICES.map((choice) => (
            <button
              key={choice.title}
              type="button"
              onClick={() => navigate(choice.to)}
              className="group text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-container rounded-lg"
            >
              <Card className="h-full p-8 flex flex-col items-start transition-colors duration-300 hover:border-outline-variant">
                <div className="h-12 w-12 rounded-lg border border-border-hairline bg-surface-container-low flex items-center justify-center mb-6 text-text-near-black transition-colors duration-300 group-hover:bg-primary-container group-hover:text-surface-pure group-hover:border-primary-container">
                  <Icon name={choice.icon} className="text-2xl" />
                </div>

                <h2 className="text-headline-md text-text-near-black mb-3">{choice.title}</h2>

                <p className="text-body-base text-secondary flex-grow mb-8">{choice.description}</p>

                <div className="mt-auto flex items-center text-body-base text-primary font-medium transition-colors duration-300 group-hover:text-primary-container">
                  {choice.cta}
                  <Icon
                    name="arrow_forward"
                    className="ml-2 text-sm transition-transform duration-300 group-hover:translate-x-1"
                  />
                </div>
              </Card>
            </button>
          ))}
        </div>

        {/* Footnote */}
        <div className="mt-20 pt-8 border-t border-border-hairline w-full text-center">
          <p className="text-metadata text-text-faint">{FOOTNOTE}</p>
        </div>
      </div>
    </CenteredShell>
  );
}
