import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { Card } from '../components/Card';
import { Badge, type BadgeTone } from '../components/Badge';
import { Button } from '../components/Button';
import { AiCard } from '../components/AiCard';
import { PortalShell } from '../components/shells/PortalShell';
import { useSupplier, type SupplierAccount } from '../data/supplier';
import { useOnboarding } from '../data/onboardingProgress';
import { docLabel } from '../data/documents';

/**
 * Track your application — the supplier's status home. Driven by the signed-in
 * supplier account: the status badge, stage stepper, and copy all reflect that
 * supplier's application. Any re-upload request raised by an internal review team
 * (stored in the onboarding store, keyed by application ref) surfaces here as an
 * action the supplier can act on. If reached without a supplier session (straight
 * from the just-submitted confirmation), a generic just-submitted view is shown.
 */

// --- Types & data ---------------------------------------------------------

interface Stage {
  label: string;
}

// Bank verification and compliance are a single clubbed review stage; the former
// "Final Decision" is the Contract Review stage (agreement drafted → signed).
const STAGES: Stage[] = [
  { label: 'Submission' },
  { label: 'Verification & Compliance' },
  { label: 'Contract Review' },
  { label: 'Onboarding Successful' },
];

// Generic "you just submitted" applicant, used when no supplier is signed in
// (e.g. arriving from the confirmation screen right after submitting).
const GENERIC: SupplierAccount = {
  id: 'generic',
  company: 'Your company',
  email: 'you@company.com',
  initials: 'YOU',
  applicationRef: 'APP-2024-08999',
  submittedOn: 'Oct 24, 2024',
  state: 'in_review',
  stageIndex: 1, // Verification & Compliance in progress
  vendorId: null,
  blurb: 'Just submitted — in review',
  details: [
    { label: 'Legal name', value: 'Your Company Private Limited' },
    { label: 'PAN', value: 'ABCDE1234F', mono: true },
    { label: 'GSTIN', value: '29ABCDE1234F1Z5', mono: true },
    { label: 'Bank account', value: 'XXXXXX 4892', mono: true },
    { label: 'Primary signatory', value: 'Authorised signatory · Director' },
  ],
};

type StageMarker = 'done' | 'active' | 'upcoming';
const STATUS_TEXT: Record<StageMarker, { label: string; className: string }> = {
  done: { label: 'Done', className: 'text-status-green' },
  active: { label: 'In progress', className: 'text-primary-container' },
  upcoming: { label: 'Pending', className: 'text-text-faint' },
};

type Phase = 'reupload' | 'sign' | 'approved' | 'progress';

interface StatusMeta {
  label: string;
  tone: BadgeTone;
  icon: string;
  aiLead: string;
  aiBody: string;
  aiRationale: string;
  expectTitle: string;
  expectBody: string;
}

/** Status copy derived from the resolved phase. */
function statusMeta(supplier: SupplierAccount, phase: Phase, vendorId: string | null): StatusMeta {
  if (phase === 'reupload') {
    return {
      label: 'Action needed',
      tone: 'error',
      icon: 'error',
      aiLead: 'Action needed:',
      aiBody:
        'A Northwind review team has asked you to re-upload a document before your application can move forward. Open your documents to replace the flagged file.',
      aiRationale: 'Rationale: a reviewer flagged a document as unclear or mismatched.',
      expectTitle: 'What to do now',
      expectBody:
        'Re-upload the flagged document below. Once we receive it, your review continues from where it left off — you don’t need to re-enter anything else.',
    };
  }
  if (phase === 'sign') {
    return {
      label: 'Contract ready to sign',
      tone: 'warning',
      icon: 'draw',
      aiLead: 'Ready to sign:',
      aiBody:
        'Your reviews are complete and the Legal team has issued your vendor agreement. Your authorised signatory needs to review and e-sign it to finalise onboarding.',
      aiRationale: 'Rationale: all review tracks cleared; final step is the signed agreement.',
      expectTitle: 'What to do now',
      expectBody:
        'Review the agreement and its rate card, then have your designated signatory sign. On signing, ERP issues your Vendor ID and you become an active supplier.',
    };
  }
  if (phase === 'approved') {
    return {
      label: 'Approved · Active',
      tone: 'success',
      icon: 'check_circle',
      aiLead: 'Onboarding complete:',
      aiBody: `Your agreement is signed and you are now an active supplier. ERP has issued Vendor ID ${vendorId} for purchase orders.`,
      aiRationale: 'Rationale: contract signed. Account activated by ERP.',
      expectTitle: 'What to expect next',
      expectBody:
        'Welcome to Northwind. Your procurement contact will reach out shortly, and purchase orders will reference your Vendor ID.',
    };
  }
  return {
    label: 'Submitted · In review',
    tone: 'warning',
    icon: 'schedule',
    aiLead: 'Application submitted:',
    aiBody:
      'We’ve received your onboarding application and it’s now in verification. Submission is complete and your details are being checked; compliance and the final decision follow.',
    aiRationale: `Rationale: application received ${supplier.submittedOn}. Review typically takes 3–5 business days.`,
    expectTitle: 'What to expect next',
    expectBody:
      'Your application is with the Northwind team for verification. You’ll be notified by email of any status change, and if a document needs a re-upload we’ll flag it here.',
  };
}

// --- Regions --------------------------------------------------------------

function AiStatusCard({ meta }: { meta: StatusMeta }) {
  return (
    <AiCard title="AI Assistant" icon="drive_file_rename_outline">
      <p className="text-body-base text-on-surface-variant mb-3 flex gap-2">
        <Icon name="auto_awesome" fill className="text-primary-container text-[18px] mt-0.5 shrink-0" />
        <span>
          <span className="font-semibold text-text-near-black">{meta.aiLead}</span> {meta.aiBody}
        </span>
      </p>
      <p className="text-metadata text-text-faint border-t border-border-hairline pt-3">{meta.aiRationale}</p>
    </AiCard>
  );
}

function ReuploadCallout({
  requests,
}: {
  requests: { docId: string; team: string; reason: string }[];
}) {
  const navigate = useNavigate();
  return (
    <Card className="p-6 border-l-4 border-l-status-red">
      <div className="flex items-start gap-3">
        <Icon name="upload_file" fill className="text-status-red mt-0.5" />
        <div className="flex-1">
          <h3 className="text-headline-md text-on-surface mb-1">
            {requests.length === 1 ? 'A document needs re-uploading' : 'Documents need re-uploading'}
          </h3>
          <ul className="space-y-2 mb-4 mt-2">
            {requests.map((r) => (
              <li key={r.docId} className="text-body-base text-on-surface-variant">
                <span className="font-semibold text-on-surface">{docLabel(r.docId)}</span> — {r.reason}{' '}
                <span className="text-metadata text-text-faint">(requested by {r.team})</span>
              </li>
            ))}
          </ul>
          <Button variant="primary" icon="upload_file" onClick={() => navigate('/onboarding/documents')}>
            Re-upload now
          </Button>
        </div>
      </div>
    </Card>
  );
}

function ContractCallout() {
  const navigate = useNavigate();
  return (
    <Card className="p-6 border-l-4 border-l-primary-container">
      <div className="flex items-start gap-3">
        <Icon name="draw" fill className="text-primary-container mt-0.5" />
        <div className="flex-1">
          <h3 className="text-headline-md text-on-surface mb-1">Your vendor agreement is ready to sign</h3>
          <p className="text-body-base text-on-surface-variant mb-4">
            The Legal team has issued your contract, including the agreed rate card. Your authorised signatory can
            review and e-sign it to complete onboarding.
          </p>
          <Button variant="primary" icon="draw" onClick={() => navigate('/contract')}>
            Review &amp; sign contract
          </Button>
        </div>
      </div>
    </Card>
  );
}

function SignedContractCallout({ signedBy }: { signedBy?: string }) {
  const navigate = useNavigate();
  return (
    <Card className="p-6 border-l-4 border-l-status-green">
      <div className="flex items-start gap-3">
        <Icon name="verified" fill className="text-status-green mt-0.5" />
        <div className="flex-1">
          <h3 className="text-headline-md text-on-surface mb-1">Your vendor agreement is signed</h3>
          <p className="text-body-base text-on-surface-variant mb-4">
            {signedBy ? `Signed by ${signedBy}. ` : ''}You can view the signed agreement and its rate card at any time.
          </p>
          <Button variant="secondary" icon="visibility" onClick={() => navigate('/contract')}>
            View signed agreement
          </Button>
        </div>
      </div>
    </Card>
  );
}

function StageMarkerCircle({ marker }: { marker: StageMarker }) {
  if (marker === 'done')
    return (
      <div className="relative z-10 w-8 h-8 rounded-full bg-status-green flex items-center justify-center">
        <Icon name="check" fill className="text-on-primary text-[18px]" />
      </div>
    );
  if (marker === 'active')
    return (
      <div className="relative z-10 w-8 h-8 rounded-full bg-surface-pure border-2 border-primary-container flex items-center justify-center">
        <div className="w-2.5 h-2.5 rounded-full bg-primary-container" />
      </div>
    );
  return <div className="relative z-10 w-8 h-8 rounded-full bg-surface-pure border-2 border-border-strong" />;
}

function ApplicationStatus({ currentIndex }: { currentIndex: number }) {
  const markerFor = (i: number): StageMarker =>
    i < currentIndex ? 'done' : i === currentIndex ? 'active' : 'upcoming';
  return (
    <Card className="p-6 md:p-8">
      <h2 className="text-headline-md text-text-near-black pb-4 mb-6 border-b border-border-hairline">
        Application Status
      </h2>
      <div className="overflow-x-auto pb-2">
        <div className="flex min-w-[560px]">
          {STAGES.map((stage, i) => {
            const marker = markerFor(i);
            const status = STATUS_TEXT[marker];
            const connectorDone = i > 0 && markerFor(i - 1) === 'done';
            return (
              <div key={stage.label} className="relative flex-1 flex flex-col items-center text-center px-1">
                {i > 0 && (
                  <div
                    className={`absolute top-4 -translate-y-1/2 right-1/2 left-[-50%] h-0.5 ${
                      connectorDone ? 'bg-status-green' : 'bg-border-hairline'
                    }`}
                  />
                )}
                <StageMarkerCircle marker={marker} />
                <span className="mt-2 text-metadata font-semibold text-text-near-black">{stage.label}</span>
                <span className={`text-metadata ${status.className}`}>{status.label}</span>
              </div>
            );
          })}
        </div>
      </div>
    </Card>
  );
}

function WhatToExpect({ meta }: { meta: StatusMeta }) {
  return (
    <Card className="p-6 bg-surface-container-low">
      <div className="flex items-start gap-3">
        <Icon name="info" className="text-secondary text-[20px] mt-0.5 shrink-0" />
        <div>
          <h3 className="text-body-base font-semibold text-text-near-black mb-1">{meta.expectTitle}</h3>
          <p className="text-body-base text-secondary">{meta.expectBody}</p>
        </div>
      </div>
    </Card>
  );
}

function SubmittedDetails({ supplier }: { supplier: SupplierAccount }) {
  const [open, setOpen] = useState(false);
  return (
    <Card>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="w-full flex items-center justify-between gap-3 p-6 text-left hover:bg-surface-container-low transition-colors"
      >
        <span className="flex items-center gap-3 text-body-base font-semibold text-text-near-black">
          <Icon name="description" className="text-secondary" />
          Your submitted details
        </span>
        <Icon name={open ? 'expand_less' : 'expand_more'} className="text-secondary" />
      </button>
      {open && (
        <div className="px-6 pb-6 pt-0 border-t border-border-hairline">
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4 pt-4">
            {supplier.details.map((d) => (
              <div key={d.label} className="flex flex-col">
                <dt className="text-metadata text-secondary uppercase tracking-wider">{d.label}</dt>
                <dd className={`text-body-base text-text-near-black ${d.mono ? 'tabular-nums tracking-wider' : ''}`}>
                  {d.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </Card>
  );
}

// --- Screen ---------------------------------------------------------------

export default function TrackApplication() {
  const navigate = useNavigate();
  const { supplier: session } = useSupplier();
  const { reuploadRequests, getContract, issuedVendorId } = useOnboarding();
  const supplier = session ?? GENERIC;
  const ref = supplier.applicationRef;

  const pending = reuploadRequests.filter((r) => r.ref === ref);
  const contract = getContract(ref);

  // Resolve the phase, with precedence: a live re-upload outranks a pending
  // signature, which outranks an approved/static state.
  const phase: Phase =
    pending.length > 0
      ? 'reupload'
      : contract?.status === 'awaiting_signature'
        ? 'sign'
        : contract?.status === 'signed' || supplier.state === 'approved'
          ? 'approved'
          : 'progress';

  const vendorId = phase === 'approved' ? (issuedVendorId(ref) ?? supplier.vendorId) : null;
  // 4-stage model: Contract Review = index 2. When approved, use STAGES.length so
  // every stage (including Onboarding Successful) renders as Done, not in-progress.
  const currentIndex = phase === 'sign' ? 2 : phase === 'approved' ? STAGES.length : supplier.stageIndex;
  const meta = statusMeta(supplier, phase, vendorId);

  return (
    <PortalShell>
      <div className="flex flex-col gap-8">
        {/* Header */}
        <div>
          <div className="flex items-center gap-3 flex-wrap mb-1">
            <h1 className="text-display-h1-mobile md:text-display-h1 text-text-near-black">Track your application</h1>
            <Badge tone={meta.tone} icon={meta.icon}>
              {meta.label}
            </Badge>
          </div>
          <p className="text-body-base text-secondary">
            {supplier.company} · Reference: {ref} · Submitted {supplier.submittedOn}
            {vendorId && (
              <>
                {' · '}
                <span className="font-semibold text-status-green tabular-nums">Vendor ID {vendorId}</span>
              </>
            )}
          </p>
        </div>

        <AiStatusCard meta={meta} />
        {phase === 'reupload' && (
          <ReuploadCallout requests={pending.map((r) => ({ docId: r.docId, team: r.team, reason: r.reason }))} />
        )}
        {/* Contract affordance keys off the agreement record itself, not the
            resolved phase — so the signatory can always reach the contract to
            sign it (awaiting) or view what they signed (signed). */}
        {contract?.status === 'awaiting_signature' && <ContractCallout />}
        {contract?.status === 'signed' && <SignedContractCallout signedBy={contract.signedBy} />}
        <ApplicationStatus currentIndex={currentIndex} />
        <WhatToExpect meta={meta} />
        <SubmittedDetails supplier={supplier} />

        <button
          type="button"
          onClick={() => navigate('/support')}
          className="flex items-center justify-center gap-1.5 text-metadata text-text-faint hover:text-primary-container transition-colors"
        >
          <Icon name="help" className="text-[16px]" />
          Have a question? Contact support
        </button>
      </div>
    </PortalShell>
  );
}
