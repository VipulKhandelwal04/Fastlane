// OnboardingRateCard — supplier portal onboarding step: Rate card.
// Composed from the shared library (PortalShell + Stepper + StepFooter + AiCard + Card + Button + Icon).
import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { Icon } from '../components/Icon';
import { AiCard } from '../components/AiCard';
import { Stepper } from '../components/Stepper';
import { StepFooter } from '../components/StepFooter';
import { PortalShell } from '../components/shells/PortalShell';
import { RATE_CARD, RATE_CARD_META } from '../data/rateCard';
import { hasSubmitted, useSupplier } from '../data/supplier';

/**
 * Onboarding — Rate card step (before Documents). The supplier reviews the
 * commercial rates proposed by Sourcing and either consents (which unlocks
 * Continue and carries them to the Documents step) or requests a revision,
 * which raises a support ticket to the Procurement/Sourcing team. Consent is
 * recorded by marking this step complete — the same rate card then appears
 * "as agreed" on the contract the signatory signs, from one shared definition.
 */

export default function OnboardingRateCard() {
  const { supplier } = useSupplier();
  const navigate = useNavigate();
  const [consent, setConsent] = useState(false);
  const [showConsentError, setShowConsentError] = useState(false);

  // Already-submitted suppliers don't re-enter onboarding forms (resume is exempt).
  if (supplier && hasSubmitted(supplier.state)) return <Navigate to="/track-application" replace />;

  // Gate Continue on the consent checkbox — the supplier only moves on to
  // Documents once they've accepted the rate card (or they raise a revision).
  const handleBeforeContinue = () => {
    if (!consent) {
      setShowConsentError(true);
      return false;
    }
    return true;
  };

  return (
    <PortalShell activeNav="Profile">
      <Stepper />

      <div className="space-y-gutter">
        <AiCard title="About your rate card" icon="request_quote">
          <p className="text-body-base text-on-surface-variant leading-relaxed">
            These are the commercial rates the Sourcing team has proposed for your engagement. Review them and accept to
            continue your onboarding. If a rate doesn’t look right, request a revision — it raises a ticket to
            Procurement/Sourcing, who can update the card before you proceed. The rates you accept here become the rate
            card on the vendor agreement your signatory signs at the end.
          </p>
          <p className="text-metadata text-text-faint border-t border-border-hairline mt-3 pt-3">
            Source: Sourcing · {RATE_CARD_META.effective} · {RATE_CARD_META.reviewCycle}
          </p>
        </AiCard>

        <Card as="section" className="p-6">
          <div className="flex items-start justify-between gap-4 flex-wrap mb-4">
            <div className="flex items-center gap-2">
              <Icon name="request_quote" className="text-primary" />
              <div>
                <h2 className="text-headline-md text-text-near-black">Draft rate card</h2>
                <p className="text-metadata text-text-faint mt-0.5">
                  {RATE_CARD_META.effective} · {RATE_CARD_META.currency} · proposed by Sourcing
                </p>
              </div>
            </div>
            <Button variant="secondary" size="sm" icon="edit_note" onClick={() => navigate('/raise-support-ticket')}>
              Request a revision
            </Button>
          </div>
          <div className="overflow-x-auto rounded-lg border border-border-hairline">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-container-low border-b border-border-hairline">
                  {['Line item', 'Unit', 'Rate', 'Notes'].map((h) => (
                    <th key={h} className="px-4 py-2.5 text-mono-eyebrow text-text-faint uppercase font-semibold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="text-body-base text-on-surface">
                {RATE_CARD.map((line) => (
                  <tr key={line.item} className="border-b border-border-hairline last:border-0">
                    <td className="px-4 py-3 font-medium text-text-near-black">{line.item}</td>
                    <td className="px-4 py-3 text-on-surface-variant">{line.unit}</td>
                    <td className="px-4 py-3 tabular-nums text-tabular-mono">{line.rate}</td>
                    <td className="px-4 py-3 text-metadata text-text-faint">{line.notes ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-metadata text-text-faint mt-3 flex items-start gap-1.5">
            <Icon name="info" className="text-[14px] mt-0.5" />
            Accepting the rate card lets you continue to document upload. A revision request pauses here until Sourcing
            responds — you can come back and accept the updated card.
          </p>
        </Card>

        {/* Consent — must be accepted before continuing to Documents. */}
        <Card as="section" className={`p-5 ${showConsentError && !consent ? 'border-status-red' : ''}`}>
          <label htmlFor="rate-consent" className="flex items-start gap-3 cursor-pointer">
            <input
              id="rate-consent"
              type="checkbox"
              checked={consent}
              onChange={(e) => {
                setConsent(e.target.checked);
                if (e.target.checked) setShowConsentError(false);
              }}
              className="mt-0.5 h-5 w-5 shrink-0 rounded border-border-strong text-primary-container focus:ring-primary-container cursor-pointer"
            />
            <span className="text-body-base text-text-near-black">
              I have reviewed the draft rate card above and accept the proposed rates for our engagement with Northwind.
            </span>
          </label>
          {showConsentError && !consent && (
            <p className="text-metadata text-status-red mt-2 pl-8">
              Accept the rate card to continue — or request a revision from Sourcing.
            </p>
          )}
        </Card>

        <StepFooter onBeforeContinue={handleBeforeContinue} continueLabel="Accept & continue" />
      </div>
    </PortalShell>
  );
}
