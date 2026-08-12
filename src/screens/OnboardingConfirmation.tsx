import { useFlowNav } from '../data/flow';
import { Icon } from '../components/Icon';
import { Button } from '../components/Button';
import { Badge } from '../components/Badge';
import { Field } from '../components/Field';
import { AiCard } from '../components/AiCard';
import { PortalShell } from '../components/shells/PortalShell';

/**
 * Onboarding Confirmation — submission-successful screen.
 * Archetype: centered success hero (check + headline + copy + reference) with an
 * AI "what happens now" summary and a primary CTA to track the application.
 * The per-stage progress lives on Track My Application, not here.
 */

// --- Data (would come from your API layer) --------------------------------

const CONTENT = {
  badge: 'Submission received',
  headline: 'Your onboarding record is submitted',
  body: 'Thank you. We have received your details and documents. Our internal team has been notified and will begin their review shortly.',
  referenceLabel: 'Application reference',
  reference: 'APP-2024-08999',
  aiTitle: 'What happens now',
  aiBody:
    'You can track the progress of your application on your dashboard. You will also be notified by email of any status changes as your record moves through the verification stages.',
  aiSource: 'Onboarding Policy',
  primaryCta: 'Track My Application',
  secondaryCta: 'Print a summary of your submission',
};

// --- Regions --------------------------------------------------------------

function SuccessHero() {
  return (
    <div className="flex flex-col items-center text-center gap-6">
      <div className="w-20 h-20 rounded-full bg-status-green/10 flex items-center justify-center">
        <Icon name="check_circle" fill className="text-status-green text-5xl" />
      </div>

      <Badge tone="success" icon="check_circle" className="uppercase tracking-wide">
        {CONTENT.badge}
      </Badge>

      <div className="space-y-4">
        <h1 className="text-display-h1-mobile md:text-display-h1 text-text-near-black">
          {CONTENT.headline}
        </h1>
        <p className="text-body-base text-secondary max-w-lg mx-auto">{CONTENT.body}</p>
      </div>

      <div className="flex justify-center">
        <Field label={CONTENT.referenceLabel} value={CONTENT.reference} mono />
      </div>
    </div>
  );
}

function WhatHappensNowCard() {
  return (
    <AiCard title={CONTENT.aiTitle}>
      <p className="text-body-base text-on-surface-variant leading-relaxed">{CONTENT.aiBody}</p>
      <div className="mt-4 pt-4 border-t border-border-hairline flex items-center gap-2">
        <Icon name="menu_book" className="text-text-faint text-[16px]" />
        <span className="text-metadata text-text-faint uppercase tracking-wider">
          Source: {CONTENT.aiSource}
        </span>
      </div>
    </AiCard>
  );
}

// --- Screen ---------------------------------------------------------------

export default function OnboardingConfirmation() {
  const { goNext } = useFlowNav();

  return (
    <PortalShell activeNav="Profile">
      <div className="max-w-max-width-form mx-auto flex flex-col gap-8">
        <SuccessHero />
        <WhatHappensNowCard />

        <div className="flex flex-col md:flex-row items-center justify-center gap-4 pt-2">
          <Button variant="primary" size="md" className="py-3 px-6" onClick={goNext}>
            {CONTENT.primaryCta}
          </Button>
          <Button variant="quiet" size="md" className="py-3 px-6">
            {CONTENT.secondaryCta}
          </Button>
        </div>
      </div>
    </PortalShell>
  );
}
