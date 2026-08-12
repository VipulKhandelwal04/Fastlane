import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { TextField } from '../components/TextField';
import { AiCard } from '../components/AiCard';
import { Stepper } from '../components/Stepper';
import { StepFooter } from '../components/StepFooter';
import { PortalShell } from '../components/shells/PortalShell';
import { useOnboarding } from '../data/onboardingProgress';
import { hasSubmitted, useSupplier } from '../data/supplier';

/**
 * Onboarding — Signatories screen. Archetype: multi-step onboarding form.
 * onboarding step: Signatories.
 * Composed from the shared library (PortalShell + Stepper + StepFooter + TextField + AiCard).
 */

// --- Regions --------------------------------------------------------------

function SignatoriesForm() {
  const { signatories, setSignatories } = useOnboarding();
  const [name, setName] = useState(signatories.name);
  const [designation, setDesignation] = useState(signatories.designation);
  const [email, setEmail] = useState(signatories.email);

  return (
    <div className="bg-surface-pure border border-border-hairline rounded-xl p-6 md:p-8 shadow-sm flex flex-col gap-6">
      {/* Card header: title + save state (unique to this screen — kept local) */}
      <div className="flex justify-between items-center border-b border-border-hairline pb-4">
        <h2 className="text-headline-md text-text-near-black">Signatories</h2>
        <div className="flex items-center gap-1 text-text-faint text-metadata">
          <Icon name="cloud_done" className="text-[14px]" />
          <span>Saved</span>
        </div>
      </div>

      <p className="text-body-base text-secondary">
        An authorised signatory is someone who can commit your company contractually. Only they can accept our
        commercial decision.
      </p>

      <form className="flex flex-col gap-6" onSubmit={(e) => e.preventDefault()}>
        {/* Field 1: Authorised signatory name (required) */}
        <TextField
          id="signatory-name"
          name="signatory-name"
          label="Authorised signatory name *"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setSignatories({ name: e.target.value });
          }}
          placeholder="Full name of the authorised signatory"
          required
        />

        {/* Field 2: Designation */}
        <TextField
          id="designation"
          name="designation"
          label="Designation"
          value={designation}
          onChange={(e) => {
            setDesignation(e.target.value);
            setSignatories({ designation: e.target.value });
          }}
          placeholder="e.g., Director, CEO"
        />

        {/* Field 3: Signatory email (required) — helper with info icon kept local */}
        <div>
          <TextField
            id="signatory-email"
            name="signatory-email"
            type="email"
            label="Signatory email *"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setSignatories({ email: e.target.value });
            }}
            placeholder="name@company.com"
            required
          />
          <p className="mt-2 text-metadata text-text-faint flex items-start gap-1">
            <Icon name="info" className="text-[16px]" />
            We will send the final agreement to this email address for electronic signature.
          </p>
        </div>
      </form>
    </div>
  );
}

function WhyWeNeedThisCard() {
  return (
    <AiCard title="Why we need this">
      <p className="text-body-base text-secondary mb-4 leading-relaxed">
        Legal compliance requires verified authorization for any entity entering into commercial agreements.
      </p>
      <div className="mt-2 pt-4 border-t border-border-hairline flex flex-col gap-2">
        <div className="flex items-center justify-between text-metadata text-text-faint">
          <span>Source:</span>
          <span className="text-on-surface-variant font-medium">Standard compliance protocols</span>
        </div>
        <div className="flex items-center justify-between text-metadata text-text-faint">
          <span>Confidence:</span>
          <div className="flex items-center gap-1 text-status-green">
            <Icon name="check_circle" className="text-[14px]" />
            <span className="font-medium">High</span>
          </div>
        </div>
      </div>
    </AiCard>
  );
}

// --- Screen ---------------------------------------------------------------

export default function OnboardingSignatories() {
  const { supplier } = useSupplier();
  // Already-submitted suppliers don't re-enter onboarding forms (resume is exempt).
  if (supplier && hasSubmitted(supplier.state)) return <Navigate to="/track-application" replace />;

  return (
    <PortalShell activeNav="Profile">
      <Stepper />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter">
        {/* Main form column */}
        <div className="lg:col-span-8 space-y-gutter">
          <SignatoriesForm />
          <StepFooter />
        </div>

        {/* AI helper rail */}
        <div className="lg:col-span-4">
          <WhyWeNeedThisCard />
        </div>
      </div>
    </PortalShell>
  );
}
