import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { nextPath } from '../data/flow';
import { Icon } from '../components/Icon';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { PortalShell } from '../components/shells/PortalShell';

/**
 * Onboarding Submitting — converted from the Stitch "Submitting..." screen.
 * onboarding: submitting/processing state. Transitional page: the review panel
 * dims behind a centered "Finalizing Submission" overlay while the record is
 * submitted, then auto-advances to the confirmation screen.
 */

// --- Static review data (would come from the onboarding form state) --------

interface Field {
  label: string;
  value: string;
  mono?: boolean;
}

const COMPANY_DETAILS: Field[] = [
  { label: 'Legal Name', value: 'Acme Corp International' },
  { label: 'Registration Number', value: 'REG-993-8472', mono: true },
];

const FINANCIALS: Field[] = [
  { label: 'Bank Name', value: 'Global Trust Bank' },
  { label: 'Account Ending In', value: '...4492', mono: true },
];

// How long we sit on the processing state before advancing.
const ADVANCE_AFTER_MS = 2600;

// --- Regions --------------------------------------------------------------

function ProgressHeader() {
  return (
    <div className="flex flex-col gap-4 mb-gutter">
      <div className="flex justify-between items-end">
        <h1 className="text-display-h1-mobile md:text-display-h1 text-text-near-black">Review &amp; submit</h1>
        <span className="text-mono-eyebrow text-text-faint uppercase">100% complete</span>
      </div>
      <div className="w-full h-1 bg-surface-container-high rounded-full overflow-hidden">
        <div className="h-full bg-primary-container w-full rounded-full transition-all duration-500" />
      </div>
    </div>
  );
}

function ReviewSection({ title, fields }: { title: string; fields: Field[] }) {
  return (
    <div className="flex flex-col gap-4">
      <h3 className="text-headline-md border-b border-border-hairline pb-2 text-text-near-black">{title}</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {fields.map((field) => (
          <div key={field.label} className="flex flex-col">
            <span className="text-mono-eyebrow text-text-faint uppercase">{field.label}</span>
            <span
              className={`${field.mono ? 'text-tabular-mono tabular-nums' : 'text-body-base'} text-text-near-black`}
            >
              {field.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// The dimmed review panel sitting behind the processing overlay.
function DimmedReviewPanel() {
  return (
    <Card
      className="p-6 md:p-8 flex flex-col gap-6 opacity-40 pointer-events-none select-none"
      aria-hidden
    >
      <ReviewSection title="Company Details" fields={COMPANY_DETAILS} />
      <ReviewSection title="Financial Information" fields={FINANCIALS} />

      <div className="flex items-start gap-3 mt-4 pt-4 border-t border-border-hairline">
        <div className="mt-1 w-4 h-4 rounded border border-primary bg-primary flex items-center justify-center">
          <Icon name="check" fill className="text-[12px] text-surface-pure" />
        </div>
        <p className="text-metadata text-on-surface-variant leading-tight">
          I confirm that the information provided is accurate and I agree to the Terms of Service and Privacy
          Policy.
        </p>
      </div>

      <div className="flex justify-between items-center mt-4">
        <Button variant="secondary" disabled className="opacity-50 cursor-not-allowed">
          Back
        </Button>
        <Button variant="primary" disabled className="cursor-wait">
          <Icon name="progress_activity" className="animate-spin text-[18px]" />
          Submitting...
        </Button>
      </div>
    </Card>
  );
}

// The centered processing overlay: unique spinning/animated status + copy.
function SubmittingOverlay() {
  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-surface-pure/80 backdrop-blur-sm rounded-lg p-4">
      <Card className="p-8 flex flex-col items-center text-center gap-4 max-w-sm mx-auto animate-pulse">
        <Icon name="cloud_sync" fill className="text-4xl text-primary-container animate-bounce" />
        <h3 className="text-headline-md text-text-near-black">Finalizing Submission</h3>
        <p className="text-body-base text-on-surface-variant">
          We are submitting your record and initiating bank verification. Please do not close this window.
        </p>
      </Card>
    </div>
  );
}

// --- Screen ---------------------------------------------------------------

export default function OnboardingSubmitting() {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  // Processing state auto-advances to the next spine screen once the
  // (simulated) submission completes.
  useEffect(() => {
    const next = nextPath(pathname);
    if (!next) return;
    const timer = setTimeout(() => navigate(next), ADVANCE_AFTER_MS);
    return () => clearTimeout(timer);
  }, [navigate, pathname]);

  return (
    <PortalShell activeNav="Profile">
      <ProgressHeader />
      <div className="relative">
        <DimmedReviewPanel />
        <SubmittingOverlay />
      </div>
    </PortalShell>
  );
}
