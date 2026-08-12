import { useState } from 'react';
import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { Badge } from '../components/Badge';
import type { BadgeTone } from '../components/Badge';
import { Card } from '../components/Card';
import { Field } from '../components/Field';
import { AiCard } from '../components/AiCard';
import { Stepper } from '../components/Stepper';
import { StepFooter } from '../components/StepFooter';
import { PortalShell } from '../components/shells/PortalShell';
import { RATE_CARD, RATE_CARD_META } from '../data/rateCard';
import { useOnboarding } from '../data/onboardingProgress';
import { hasSubmitted, useSupplier } from '../data/supplier';
import { docMeta } from '../data/documents';

/**
 * Onboarding — Review & submit screen. Archetype: multi-step onboarding review summary.
 * Onboarding step: Review & submit.
 * Composed from the shared library (PortalShell + Stepper + StepFooter + AiCard + Card + Field + Badge).
 */

// --- Data (would come from your API layer) --------------------------------

interface SummarySection {
  title: string;
  editHref: string;
}

interface SummaryField {
  label: string;
  value: string;
  mono?: boolean;
  wide?: boolean;
  badge?: { tone: BadgeTone; icon: string; label: string };
}

const SECTIONS: Record<'company' | 'documents' | 'banking' | 'signatories', SummarySection> = {
  company: { title: 'Company details', editHref: '/onboarding/company' },
  documents: { title: 'Documents', editHref: '/onboarding/documents' },
  banking: { title: 'Banking', editHref: '/onboarding/banking' },
  signatories: { title: 'Signatories', editHref: '/onboarding/signatories' },
};

// --- Local sub-components --------------------------------------------------

/** Empty state for a section the supplier hasn't filled in yet. */
function EmptyStep({ href, label }: { href: string; label: string }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-lg bg-surface-container-low border border-dashed border-border-strong p-4">
      <span className="text-body-base text-text-faint flex items-center gap-2">
        <Icon name="info" className="text-[18px]" />
        Not provided yet.
      </span>
      <a href={href} className="text-primary-container hover:text-primary text-body-base whitespace-nowrap">
        {label}
      </a>
    </div>
  );
}

/** Section shell: card + heading + "Edit" link back to that step. Unique to this review screen. */
function SummaryCard({ title, editHref, children }: SummarySection & { children: ReactNode }) {
  return (
    <Card as="section" className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-headline-md text-text-near-black">{title}</h2>
        <a href={editHref} className="text-primary-container hover:text-primary text-body-base">
          Edit
        </a>
      </div>
      {children}
    </Card>
  );
}

/** Label/value grid built from the shared Field primitive. `columns` matches the source layouts. */
function FieldGrid({ fields, columns }: { fields: SummaryField[]; columns: 2 | 3 }) {
  const cols = columns === 3 ? 'md:grid-cols-3' : 'md:grid-cols-2';
  return (
    <div className={`grid grid-cols-1 ${cols} gap-6`}>
      {fields.map((f) => (
        <div key={f.label} className={f.wide ? 'md:col-span-2' : undefined}>
          <Field label={f.label} mono={f.mono && !f.badge}>
            {f.badge ? (
              <div className="flex items-center gap-2">
                <span className={f.mono ? 'tabular-nums' : undefined}>{f.value}</span>
                <Badge tone={f.badge.tone} icon={f.badge.icon}>
                  {f.badge.label}
                </Badge>
              </div>
            ) : (
              f.value
            )}
          </Field>
        </div>
      ))}
    </div>
  );
}

// --- Screen ---------------------------------------------------------------

export default function OnboardingReview() {
  const { supplier } = useSupplier();
  const { isComplete, company, documents, banking, signatories } = useOnboarding();
  const rateCardAccepted = isComplete('/onboarding/rate-card');
  const [consent, setConsent] = useState(false);
  const [showConsentError, setShowConsentError] = useState(false);

  // Everything below is derived from what the supplier actually entered — nothing
  // is pre-filled. Each section shows an empty state until its step is completed.
  const companyFields: SummaryField[] = company.details
    ? [
        { label: 'Registered Legal Name', value: company.details.legalName },
        { label: 'Trade Name', value: company.details.tradeName },
        { label: 'Entity Type', value: company.details.constitution },
        { label: 'PAN', value: company.details.pan, mono: true },
        { label: 'GSTIN', value: company.gstin, mono: true },
        { label: 'Registered Address', value: company.address || company.details.address, wide: true },
      ]
    : [];

  const uploadedDocs = documents.uploaded;

  const bankingFields: SummaryField[] = banking.accountNumber
    ? [
        {
          label: 'Account Number',
          value: `•••• •••• ${banking.accountNumber.slice(-4)}`,
          mono: true,
          badge: { tone: 'success', icon: 'verified', label: 'Verified' },
        },
        { label: 'IFSC Code', value: banking.ifsc, mono: true },
        { label: 'Account Holder Name', value: banking.accountHolder, wide: true },
      ]
    : [];

  const signatoryFields: SummaryField[] = signatories.name
    ? [
        { label: 'Name', value: signatories.name },
        { label: 'Designation', value: signatories.designation || '—' },
        { label: 'Email', value: signatories.email },
      ]
    : [];

  const allComplete =
    !!company.details && uploadedDocs.length > 0 && !!banking.accountNumber && !!signatories.name && rateCardAccepted;

  // Gate submit on the consent checkbox — surface an inline error if it's unchecked.
  const handleBeforeSubmit = () => {
    if (!consent) {
      setShowConsentError(true);
      return false;
    }
    return true;
  };

  // Already-submitted suppliers don't re-enter onboarding forms (resume is exempt).
  if (supplier && hasSubmitted(supplier.state)) return <Navigate to="/track-application" replace />;

  return (
    <PortalShell activeNav="Profile">
      <Stepper title="Review & submit" />

      <div className="flex flex-col gap-gutter">
        {/* AI summary — reflects the actual state of the application, not a canned claim. */}
        <AiCard title="AI Summary" icon="drive_file_rename_outline">
          {allComplete ? (
            <>
              <p className="text-body-base text-on-surface-variant mb-2">
                Your application looks complete. Company details, documents, banking, signatory and the rate card are all
                filled in. Review the summary below and submit when you’re ready.
              </p>
              <p className="text-metadata text-text-faint">Rationale: all onboarding steps are populated and consistent.</p>
            </>
          ) : (
            <>
              <p className="text-body-base text-on-surface-variant mb-2">
                A few things still need your input before you can submit. Sections marked “Not provided yet” below link
                back to the step to complete.
              </p>
              <p className="text-metadata text-text-faint">Rationale: one or more onboarding steps are still empty.</p>
            </>
          )}
        </AiCard>

        {/* Company details */}
        <SummaryCard {...SECTIONS.company}>
          {companyFields.length > 0 ? (
            <FieldGrid fields={companyFields} columns={2} />
          ) : (
            <EmptyStep href={SECTIONS.company.editHref} label="Complete company details" />
          )}
        </SummaryCard>

        {/* Documents */}
        <SummaryCard {...SECTIONS.documents}>
          {uploadedDocs.length > 0 ? (
            <div className="flex flex-col gap-4">
              {uploadedDocs.map((id) => {
                const meta = docMeta(id);
                return (
                  <div
                    key={id}
                    className="flex justify-between items-center border-b border-border-hairline pb-4 last:border-0 last:pb-0"
                  >
                    <div className="flex items-center gap-3">
                      <Icon name={meta.icon} className="text-text-faint" />
                      <span className="text-body-base text-text-near-black">{meta.name}</span>
                    </div>
                    <Badge tone="success" icon="check_circle">
                      Uploaded
                    </Badge>
                  </div>
                );
              })}
            </div>
          ) : (
            <EmptyStep href={SECTIONS.documents.editHref} label="Upload documents" />
          )}
        </SummaryCard>

        {/* Banking */}
        <SummaryCard {...SECTIONS.banking}>
          {bankingFields.length > 0 ? (
            <FieldGrid fields={bankingFields} columns={2} />
          ) : (
            <EmptyStep href={SECTIONS.banking.editHref} label="Add banking details" />
          )}
        </SummaryCard>

        {/* Signatories */}
        <SummaryCard {...SECTIONS.signatories}>
          {signatoryFields.length > 0 ? (
            <FieldGrid fields={signatoryFields} columns={3} />
          ) : (
            <EmptyStep href={SECTIONS.signatories.editHref} label="Add a signatory" />
          )}
        </SummaryCard>

        {/* Rate card — accepted on its own step; this is a read-only summary that
            reflects the real consent state (never asserts "accepted" falsely). */}
        <Card as="section" className="p-6">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3">
              <Icon name="request_quote" className="text-primary" />
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-headline-md text-text-near-black">Rate card</h3>
                  {rateCardAccepted ? (
                    <Badge tone="success" icon="check_circle">
                      Accepted
                    </Badge>
                  ) : (
                    <Badge tone="warning" icon="pending">
                      Not yet reviewed
                    </Badge>
                  )}
                </div>
                <p className="text-metadata text-text-faint mt-0.5">
                  {RATE_CARD.length} line items · {RATE_CARD_META.effective} · {RATE_CARD_META.currency}
                </p>
              </div>
            </div>
            <a href="/onboarding/rate-card" className="text-primary-container hover:text-primary text-body-base">
              {rateCardAccepted ? 'Review' : 'Review & accept'}
            </a>
          </div>
          {!rateCardAccepted && (
            <p className="text-metadata text-status-amber mt-3 flex items-start gap-1.5">
              <Icon name="info" className="text-[14px] mt-0.5" />
              You haven’t accepted the rate card yet — open the Rate card step to review and accept it.
            </p>
          )}
        </Card>

        {/* Consent — must be accepted before submitting */}
        <Card as="section" className={`p-5 ${showConsentError && !consent ? 'border-status-red' : ''}`}>
          <label htmlFor="consent" className="flex items-start gap-3 cursor-pointer">
            <input
              id="consent"
              type="checkbox"
              checked={consent}
              onChange={(e) => {
                setConsent(e.target.checked);
                if (e.target.checked) setShowConsentError(false);
              }}
              className="mt-0.5 h-5 w-5 shrink-0 rounded border-border-strong text-primary-container focus:ring-primary-container cursor-pointer"
            />
            <span className="text-body-base text-text-near-black">
              I confirm that the details submitted are accurate and complete, and reflect the rate card accepted earlier
              in this application.
            </span>
          </label>
          {showConsentError && !consent && (
            <p className="text-metadata text-status-red mt-2 pl-8">
              Please accept the consent to submit your application.
            </p>
          )}
        </Card>

        {/* Submit footer + reassurance note */}
        <div>
          <StepFooter continueLabel="Submit application" onBeforeContinue={handleBeforeSubmit} />
          <p className="text-metadata text-text-faint mt-2 text-center md:text-right">
            Submitting starts our internal checks. You will receive an email confirmation once received.
          </p>
        </div>
      </div>
    </PortalShell>
  );
}
