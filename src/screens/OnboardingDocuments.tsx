// OnboardingDocuments — supplier portal onboarding step: Documents.
// Composed from the shared library (PortalShell + Stepper + StepFooter + Card + Badge + Button + Icon).
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { Icon } from '../components/Icon';
import { Stepper } from '../components/Stepper';
import { StepFooter } from '../components/StepFooter';
import { PortalShell } from '../components/shells/PortalShell';
import { useOnboarding } from '../data/onboardingProgress';
import { hasSubmitted, useSupplier } from '../data/supplier';

/**
 * Onboarding — Documents step. Documents start empty; the supplier uploads each
 * one. Upload state is saved to the onboarding store, so leaving and returning
 * keeps their uploads. The "some documents still needed" error only appears when
 * the supplier tries to continue without the required uploads — never before they
 * have had a chance to act. (A rejected/needs-replacing state is still supported
 * for when the back-office flags a file.)
 */

type DocStatus = 'required' | 'uploaded' | 'rejected' | 'optional';

interface FileMeta {
  fileName: string;
  meta: string;
}

interface DocConfig {
  id: string;
  label: string;
  required: boolean;
  placeholderIcon: string;
  hint?: string;
  fieldNote?: string;
}

// Required + optional documents for onboarding (would come from your API layer).
const DOCUMENTS: DocConfig[] = [
  {
    id: 'gst',
    label: 'GST certificate',
    required: true,
    placeholderIcon: 'receipt_long',
    hint: 'Required — ensure all four corners are visible.',
  },
  {
    id: 'pan',
    label: 'PAN card',
    required: true,
    placeholderIcon: 'badge',
    hint: 'Required — a clear scan or photo.',
  },
  {
    id: 'incorporation',
    label: 'Incorporation document',
    required: true,
    placeholderIcon: 'corporate_fare',
    hint: 'Required — certificate of incorporation.',
  },
  {
    id: 'msme',
    label: 'MSME certificate',
    required: false,
    placeholderIcon: 'workspace_premium',
    fieldNote: 'If applicable',
    hint: 'Upload your Udyam / MSME registration certificate if you are a registered MSME.',
  },
];

const REQUIRED_IDS = DOCUMENTS.filter((d) => d.required).map((d) => d.id);

// A brand-new applicant (no supplier session) has a clean ref with no re-upload
// requests. A signed-in supplier uses their own application ref.
const NEW_APPLICANT_REF = 'APP-NEW-APPLICANT';

// --- Regions --------------------------------------------------------------

/** Empty-state / re-upload dropzone with the browse action. */
function Dropzone({
  icon,
  hint,
  browseLabel = 'Browse files',
  onUpload,
}: {
  icon: string;
  hint?: string;
  browseLabel?: string;
  onUpload: () => void;
}) {
  return (
    <div className="border-2 border-dashed border-border-strong rounded-lg bg-surface flex items-start gap-4 p-6 hover:bg-surface-container-low transition-colors group">
      <div className="w-16 h-16 bg-surface-pure border border-border-hairline rounded flex items-center justify-center shrink-0 shadow-sm">
        <Icon name={icon} className="text-secondary" />
      </div>
      <div className="flex-1">
        <p className="text-body-base text-text-near-black mb-1">
          Drag and drop file here or{' '}
          <Button
            variant="quiet"
            size="sm"
            onClick={onUpload}
            className="px-0 py-0 align-baseline text-primary-container group-hover:underline"
          >
            {browseLabel}
          </Button>
        </p>
        {hint && (
          <p className="text-metadata text-secondary flex items-center gap-1">
            <Icon name="info" className="text-[14px]" />
            {hint}
          </p>
        )}
      </div>
    </div>
  );
}

/** Uploaded-file chip (success state). */
function UploadedFileChip({ file, onRemove }: { file: FileMeta; onRemove: () => void }) {
  return (
    <div className="border border-status-green bg-status-green/5 rounded-lg p-4 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-surface-pure border border-border-hairline rounded flex items-center justify-center shrink-0">
          <Icon name="picture_as_pdf" className="text-status-red" />
        </div>
        <div className="flex flex-col">
          <span className="text-body-base font-semibold text-text-near-black">{file.fileName}</span>
          <span className="text-metadata text-secondary">{file.meta}</span>
        </div>
      </div>
      <button aria-label="Remove file" onClick={onRemove} className="text-secondary hover:text-status-red transition-colors p-2">
        <Icon name="delete" />
      </button>
    </div>
  );
}

/** Rejected-document remediation: reason (from the review team) + a re-upload dropzone. */
function RejectedDoc({ doc, reason, team, onUpload }: { doc: DocConfig; reason: string; team?: string; onUpload: () => void }) {
  return (
    <div className="space-y-3">
      <div className="bg-error-container/60 border border-status-red/40 rounded-lg p-3">
        <p className="text-body-base text-on-error-container">
          <span className="font-semibold">Re-upload requested{team ? ` by ${team}` : ''}:</span> {reason}
        </p>
      </div>
      <Dropzone icon={doc.placeholderIcon} browseLabel="Upload a replacement" onUpload={onUpload} />
    </div>
  );
}

/** A single required-document row: label + status + upload state. */
function DocumentRow({
  doc,
  status,
  missing,
  rejection,
  onUpload,
  onRemove,
}: {
  doc: DocConfig;
  status: DocStatus;
  missing: boolean;
  rejection?: { reason: string; team: string };
  onUpload: () => void;
  onRemove: () => void;
}) {
  return (
    <div>
      <div className="flex justify-between items-baseline mb-2">
        <label className="text-body-base font-semibold text-text-near-black">
          {doc.label}
          {doc.required && <span className="text-status-red"> *</span>}
        </label>
        {status === 'uploaded' && (
          <Badge tone="success" icon="check_circle">
            Uploaded
          </Badge>
        )}
        {status === 'rejected' && (
          <Badge tone="error" icon="error">
            Needs replacing
          </Badge>
        )}
        {missing && status === 'required' && (
          <Badge tone="error" icon="error">
            Required
          </Badge>
        )}
        {status !== 'uploaded' && status !== 'rejected' && !missing && doc.fieldNote && (
          <span className="text-metadata text-secondary">{doc.fieldNote}</span>
        )}
      </div>
      {status === 'uploaded' ? (
        <UploadedFileChip file={{ fileName: `${doc.id}_certificate.pdf`, meta: '1.2 MB • Uploaded just now' }} onRemove={onRemove} />
      ) : status === 'rejected' ? (
        <RejectedDoc doc={doc} reason={rejection?.reason ?? 'This document needs to be re-uploaded.'} team={rejection?.team} onUpload={onUpload} />
      ) : (
        <div className={missing ? 'ring-1 ring-status-red/40 rounded-lg' : ''}>
          <Dropzone icon={doc.placeholderIcon} hint={doc.hint} onUpload={onUpload} />
        </div>
      )}
    </div>
  );
}

// --- Screen ---------------------------------------------------------------

export default function OnboardingDocuments() {
  const navigate = useNavigate();
  const { documents, setDocuments, reuploadRequests, resolveReupload } = useOnboarding();
  const { supplier } = useSupplier();
  const supplierRef = supplier?.applicationRef ?? NEW_APPLICANT_REF;
  const uploaded = documents.uploaded;
  const [showError, setShowError] = useState(false);

  // Re-upload requests raised by internal review teams on this supplier's record.
  const flagged = reuploadRequests.filter((r) => r.ref === supplierRef);
  const flaggedFor = (id: string) => flagged.find((r) => r.docId === id);

  // A required doc counts as missing if not uploaded, or flagged for re-upload.
  const missingRequired = REQUIRED_IDS.filter((id) => !uploaded.includes(id) || flaggedFor(id));

  const addUpload = (id: string) => {
    if (!uploaded.includes(id)) setDocuments({ uploaded: [...uploaded, id] });
    // Re-uploading clears any outstanding re-upload request for this doc.
    if (flaggedFor(id)) resolveReupload(supplierRef, id);
    setShowError(false);
  };
  const removeUpload = (id: string) => setDocuments({ uploaded: uploaded.filter((u) => u !== id) });

  // A flagged doc shows as rejected even if previously uploaded, until re-uploaded.
  const statusFor = (doc: DocConfig): DocStatus =>
    flaggedFor(doc.id) ? 'rejected' : uploaded.includes(doc.id) ? 'uploaded' : doc.required ? 'required' : 'optional';

  // Error only surfaces on a blocked continue — never on first view.
  const handleBeforeContinue = () => {
    if (missingRequired.length > 0) {
      setShowError(true);
      return false;
    }
    return true;
  };

  // Only an already-SUBMITTED supplier lands in the focused re-upload view (they're
  // here to fix a flagged document, not re-do onboarding). A supplier still mid-
  // onboarding (resume) falls through to the normal Documents step below.
  if (supplier && hasSubmitted(supplier.state)) {
    const done = flagged.length === 0;
    return (
      <PortalShell activeNav="Profile">
        <div className="space-y-gutter">
          <button
            type="button"
            onClick={() => navigate('/track-application')}
            className="inline-flex items-center gap-1 text-text-faint hover:text-primary transition-colors text-metadata"
          >
            <Icon name="arrow_back" className="text-[16px]" />
            Back to my application
          </button>

          <div>
            <h1 className="text-display-h1-mobile md:text-display-h1 text-text-near-black mb-1">Re-upload documents</h1>
            <p className="text-body-base text-secondary">
              {supplier.company} · Application {supplier.applicationRef}
            </p>
          </div>

          <Card className="p-6 md:p-8">
            {done ? (
              <div className="flex flex-col items-center text-center gap-4 py-6">
                <div className="w-16 h-16 rounded-full bg-status-green/10 flex items-center justify-center">
                  <Icon name="check_circle" fill className="text-status-green text-4xl" />
                </div>
                <div>
                  <h2 className="text-headline-md text-text-near-black mb-1">Re-upload received</h2>
                  <p className="text-body-base text-secondary max-w-md">
                    Thanks — your document has been re-submitted. Your review continues from where it left off; nothing
                    else needs re-entering.
                  </p>
                </div>
                <Button variant="primary" icon="arrow_forward" iconPosition="right" onClick={() => navigate('/track-application')}>
                  Back to my application
                </Button>
              </div>
            ) : (
              <>
                <div className="border-b border-border-hairline pb-4 mb-6">
                  <h2 className="text-headline-md text-text-near-black">Documents to re-upload</h2>
                  <p className="text-metadata text-text-faint mt-1">
                    {flagged.length === 1 ? 'One document was' : `${flagged.length} documents were`} flagged by a
                    Northwind review team. Replace {flagged.length === 1 ? 'it' : 'them'} below.
                  </p>
                </div>
                <div className="flex flex-col gap-6">
                  {flagged.map((req) => {
                    const doc = DOCUMENTS.find((d) => d.id === req.docId);
                    if (!doc) return null;
                    return (
                      <DocumentRow
                        key={doc.id}
                        doc={doc}
                        status="rejected"
                        missing={false}
                        rejection={{ reason: req.reason, team: req.team }}
                        onUpload={() => addUpload(doc.id)}
                        onRemove={() => removeUpload(doc.id)}
                      />
                    );
                  })}
                </div>
              </>
            )}
          </Card>
        </div>
      </PortalShell>
    );
  }

  return (
    <PortalShell activeNav="Profile">
      <Stepper />

      <div className="space-y-gutter">
        <Card className="p-6 md:p-8">
          <div className="flex justify-between items-center border-b border-border-hairline pb-4 mb-6">
            <h2 className="text-headline-md text-text-near-black">Documents</h2>
            {uploaded.length > 0 && (
              <div className="flex items-center gap-1 text-text-faint text-metadata">
                <Icon name="cloud_done" className="text-[14px]" />
                <span>Saved</span>
              </div>
            )}
          </div>

          {/* Re-upload request from a review team — always shown (it's an action needed). */}
          {flagged.length > 0 && (
            <div className="bg-status-amber/10 border border-status-amber/40 rounded-lg p-3 mb-6 flex items-start gap-2">
              <Icon name="upload_file" fill className="text-status-amber mt-0.5 text-[18px]" />
              <p className="text-body-base text-on-surface-variant">
                {flagged.length === 1 ? 'One document needs' : `${flagged.length} documents need`} to be re-uploaded — a
                Northwind review team flagged {flagged.length === 1 ? 'it' : 'them'}. See the highlighted{' '}
                {flagged.length === 1 ? 'item' : 'items'} below.
              </p>
            </div>
          )}

          {/* Shown only after a blocked continue attempt. */}
          {showError && missingRequired.length > 0 && (
            <div className="bg-error-container border border-status-red rounded-lg p-3 mb-6 flex items-start gap-2">
              <Icon name="error" fill className="text-error mt-0.5 text-[18px]" />
              <p className="text-body-base text-on-error-container">
                {missingRequired.length === 1
                  ? 'One required document still needs attention.'
                  : `${missingRequired.length} required documents still need attention.`}{' '}
                Upload the highlighted items to continue.
              </p>
            </div>
          )}

          <div className="flex flex-col gap-6">
            {DOCUMENTS.map((doc) => {
              const status = statusFor(doc);
              const req = flaggedFor(doc.id);
              return (
                <DocumentRow
                  key={doc.id}
                  doc={doc}
                  status={status}
                  missing={showError && status === 'required'}
                  rejection={req ? { reason: req.reason, team: req.team } : undefined}
                  onUpload={() => addUpload(doc.id)}
                  onRemove={() => removeUpload(doc.id)}
                />
              );
            })}
          </div>
        </Card>

        <StepFooter onBeforeContinue={handleBeforeContinue} />
      </div>
    </PortalShell>
  );
}
