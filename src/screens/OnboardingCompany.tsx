import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { TextField } from '../components/TextField';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { AiCard } from '../components/AiCard';
import { Stepper } from '../components/Stepper';
import { StepFooter } from '../components/StepFooter';
import { PortalShell } from '../components/shells/PortalShell';
import { useOnboarding } from '../data/onboardingProgress';
import { hasSubmitted, useSupplier } from '../data/supplier';

/**
 * Supplier onboarding — Company details screen. Onboarding step: Company details.
 *
 * GSTIN-first flow: the supplier enters ONLY their GSTIN. We look it up against the
 * GST Network and auto-fill the rest — PAN (embedded in the GSTIN itself), legal name,
 * trade name, constitution, and the principal place of business (communication
 * address). Continue is gated on a successful fetch; the animated error banner (the
 * former standalone "Validation Errors" screen, folded in here) surfaces if the user
 * tries to advance before fetching or leaves the communication address blank.
 */

type FetchState = 'idle' | 'fetching' | 'fetched';

interface CompanyDetails {
  legalName: string;
  tradeName: string;
  constitution: string;
  pan: string;
  taxpayerType: string;
  registeredOn: string;
  status: string;
  address: string;
}

/** A GSTIN is exactly 15 chars; chars 3–12 ARE the entity's PAN. */
const GSTIN_LENGTH = 15;
const gstinValid = (v: string) => v.trim().length === GSTIN_LENGTH;

/**
 * PRODUCTION SWAP POINT — the only source of "dummy" company data in onboarding.
 * This is a mock of the GST Network lookup: it returns a fixed demo record so the
 * flow works without a backend. In production, replace the body with the real GSTN
 * API call keyed on the GSTIN (the PAN is derived from positions 3–12 of the GSTIN
 * itself; legal name, trade name, constitution and address come from the response).
 * No other onboarding field is pre-filled — they all start empty and read from what
 * the supplier enters.
 */
function lookupGstin(gstin: string): CompanyDetails {
  const pan = gstin.slice(2, 12).toUpperCase();
  return {
    legalName: 'Acme Corp International Private Limited',
    tradeName: 'Acme Corp',
    constitution: 'Private Limited Company',
    pan,
    taxpayerType: 'Regular',
    registeredOn: '01 Jul 2017',
    status: 'Active',
    address: '4th Floor, Prestige Tower, MG Road, Bengaluru, Karnataka 560001',
  };
}

// --- Regions --------------------------------------------------------------

/** Step 1: enter the GSTIN and fetch. This is the only thing shown until fetched. */
function GstinLookup({
  gstin,
  fetchState,
  error,
  attempts,
  onChange,
  onFetch,
}: {
  gstin: string;
  fetchState: FetchState;
  error: string;
  attempts: number;
  onChange: (v: string) => void;
  onFetch: () => void;
}) {
  const fetching = fetchState === 'fetching';
  const fetched = fetchState === 'fetched';
  const canFetch = gstinValid(gstin) && !fetching && !fetched;

  return (
    <div className="bg-surface-container-lowest border border-border-hairline rounded-xl p-6 md:p-8 shadow-sm flex flex-col gap-6">
      <div className="flex justify-between items-center border-b border-border-hairline pb-4">
        <h2 className="text-headline-md text-text-near-black">Company details</h2>
        <div className="flex items-center gap-1 text-text-faint text-metadata">
          <Icon name="cloud_done" className="text-[14px]" />
          <span>Saved</span>
        </div>
      </div>

      <div className="bg-secondary-container/30 border border-primary-container rounded-lg p-4 flex items-start gap-3">
        <Icon name="bolt" className="text-primary mt-0.5" />
        <p className="text-body-base text-on-surface-variant">
          Enter your GSTIN and we’ll pull your registered company details straight from the GST Network — no
          retyping. Your PAN is read directly from the GSTIN.
        </p>
      </div>

      {/* Gate error — appears if Continue is pressed before a successful fetch. */}
      {error && !fetched && (
        <div
          key={attempts}
          className="animate-shake bg-error-container border border-status-red rounded-lg p-3 flex items-start gap-2"
        >
          <Icon name="error" fill className="text-error mt-0.5 text-[18px]" />
          <p className="text-body-base text-on-error-container">{error}</p>
        </div>
      )}

      <div className="flex flex-col md:flex-row md:items-end gap-4">
        <div className="flex-1">
          <TextField
            id="gstin"
            name="gstin"
            label="GSTIN *"
            placeholder="22AAAAA0000A1Z5"
            value={gstin}
            onChange={(e) => onChange(e.target.value.toUpperCase().slice(0, GSTIN_LENGTH))}
            className="uppercase tracking-wider tabular-nums"
            disabled={fetching || fetched}
            hint={
              fetched
                ? 'Verified with the GST Network.'
                : `15-character GST identification number (${gstin.trim().length}/${GSTIN_LENGTH}).`
            }
            trailing={
              fetched ? <Icon name="check_circle" fill className="text-status-green text-[20px]" /> : undefined
            }
          />
        </div>
        {!fetched && (
          <Button
            type="button"
            variant="primary"
            icon={fetching ? 'progress_activity' : 'search'}
            onClick={onFetch}
            disabled={!canFetch}
            className={`shrink-0 ${fetching ? '[&_.material-symbols-outlined]:animate-spin' : ''} ${
              !canFetch ? 'opacity-50 cursor-not-allowed' : ''
            }`}
          >
            {fetching ? 'Fetching…' : 'Fetch details'}
          </Button>
        )}
      </div>
    </div>
  );
}

/** Step 2: the details returned by the GST Network — read-only, plus editable address. */
function FetchedDetails({
  details,
  address,
  addressError,
  onAddressChange,
}: {
  details: CompanyDetails;
  address: string;
  addressError: boolean;
  onAddressChange: (v: string) => void;
}) {
  const rows: { label: string; value: string; mono?: boolean }[] = [
    { label: 'Legal name', value: details.legalName },
    { label: 'Trade name', value: details.tradeName },
    { label: 'Constitution', value: details.constitution },
    { label: 'PAN', value: details.pan, mono: true },
    { label: 'Taxpayer type', value: details.taxpayerType },
    { label: 'Registered on', value: details.registeredOn },
  ];

  return (
    <div className="space-y-gutter">
      {/* Fetched banner */}
      <div className="bg-status-green/10 border border-status-green rounded-lg p-4 flex items-start gap-3">
        <div className="shrink-0 w-10 h-10 rounded-full bg-status-green/10 flex items-center justify-center">
          <Icon name="verified" fill className="text-status-green" />
        </div>
        <div>
          <h3 className="text-headline-md text-status-green mb-1">Fetched from the GST Network</h3>
          <p className="text-body-base text-status-green opacity-90">
            We pulled these details from your GST registration. Confirm the communication address below.
          </p>
        </div>
      </div>

      {/* Read-only fetched facts */}
      <Card className="p-6">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-headline-md text-text-near-black">Registered details</h3>
          <Badge tone="success" icon="check">
            {details.status}
          </Badge>
        </div>
        <div className="space-y-1">
          {rows.map((r) => (
            <div key={r.label} className="flex justify-between gap-4 py-3 border-b border-border-hairline last:border-0">
              <span className="text-metadata text-secondary uppercase tracking-wider">{r.label}</span>
              <span className={`text-body-base text-text-near-black text-right ${r.mono ? 'tabular-nums tracking-wider' : ''}`}>
                {r.value}
              </span>
            </div>
          ))}
        </div>

        {/* Communication address — pre-filled from the principal place of business, editable. */}
        <div className="space-y-1 mt-6 pt-6 border-t border-border-hairline">
          <label htmlFor="address" className="block text-body-base text-on-surface">
            Communication address *
          </label>
          <textarea
            id="address"
            name="address"
            rows={3}
            placeholder="Enter your communication address..."
            value={address}
            onChange={(e) => onAddressChange(e.target.value)}
            className={`w-full text-body-base bg-surface-pure border rounded-lg px-3 py-2 text-on-surface placeholder:text-text-faint resize-none transition-colors focus:outline-none focus:border-primary-container focus:ring-1 focus:ring-primary-container ${
              addressError ? 'border-status-red' : 'border-border-hairline'
            }`}
          />
          <p className={`text-metadata ${addressError ? 'text-status-red' : 'text-secondary'}`}>
            {addressError
              ? 'Communication address is required.'
              : 'Pre-filled from your GST principal place of business — edit if it differs.'}
          </p>
        </div>
      </Card>
    </div>
  );
}

/** Rail helper — context-aware: how the lookup works, then the verified source once fetched. */
function GstHelperCard({ fetched, details }: { fetched: boolean; details: CompanyDetails | null }) {
  if (fetched && details) {
    return (
      <AiCard title="Verified with GST Network" icon="verified">
        <p className="text-body-base text-on-surface-variant mb-4">
          Your details were confirmed against the GST Network (GSTN) and auto-filled — including your PAN, read
          directly from the GSTIN.
        </p>
        <div className="space-y-2 text-metadata">
          <div className="flex justify-between">
            <span className="text-secondary">Source</span>
            <span className="text-text-near-black font-semibold">GST Network</span>
          </div>
          <div className="flex justify-between">
            <span className="text-secondary">Registration</span>
            <span className="text-text-near-black font-semibold">{details.status}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-secondary">Confidence</span>
            <span className="text-text-near-black font-semibold">High</span>
          </div>
        </div>
      </AiCard>
    );
  }
  return (
    <AiCard title="Why just the GSTIN?">
      <p className="text-body-base text-on-surface-variant mb-4">
        Your GSTIN uniquely identifies your business with the tax authority. From it we can read your PAN and
        fetch your registered legal name, trade name, constitution, and address — so you don’t retype what the
        government already has.
      </p>
      <p className="text-metadata text-text-faint italic border-t border-border-hairline pt-2">
        Based on regional supplier requirements.
      </p>
    </AiCard>
  );
}

// --- Screen ---------------------------------------------------------------

export default function OnboardingCompany() {
  const { supplier } = useSupplier();
  const { company, setCompany } = useOnboarding();
  const [gstin, setGstin] = useState(company.gstin);
  const [fetchState, setFetchState] = useState<FetchState>(company.fetched ? 'fetched' : 'idle');
  const [details, setDetails] = useState<CompanyDetails | null>(company.details);
  const [address, setAddress] = useState(company.address);
  const [error, setError] = useState('');
  const [addressError, setAddressError] = useState(false);
  const [attempts, setAttempts] = useState(0);

  const fetched = fetchState === 'fetched';

  // Already-submitted suppliers don't re-enter onboarding forms (but a supplier
  // still mid-onboarding is allowed — that's the resume flow).
  if (supplier && hasSubmitted(supplier.state)) return <Navigate to="/track-application" replace />;

  const handleGstinChange = (v: string) => {
    setGstin(v);
    setError('');
  };

  const handleFetch = () => {
    if (!gstinValid(gstin)) {
      setError('Enter a valid 15-character GSTIN so we can fetch your details.');
      setAttempts((n) => n + 1);
      return;
    }
    setError('');
    setFetchState('fetching');
    // Stand-in for the GST Network lookup.
    setTimeout(() => {
      const result = lookupGstin(gstin);
      setDetails(result);
      setAddress(result.address);
      setFetchState('fetched');
      // Save so returning to this step restores the fetched details.
      setCompany({ gstin, fetched: true, details: result, address: result.address });
    }, 1400);
  };

  const handleAddressChange = (v: string) => {
    setAddress(v);
    if (v.trim()) setAddressError(false);
    setCompany({ address: v });
  };

  // Gate for StepFooter: require a successful fetch and a communication address.
  const handleBeforeContinue = () => {
    if (fetchState !== 'fetched') {
      setError('Fetch your GST details to continue.');
      setAttempts((n) => n + 1);
      return false;
    }
    if (!address.trim()) {
      setAddressError(true);
      return false;
    }
    return true;
  };

  return (
    <PortalShell activeNav="Profile">
      <Stepper />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter">
        {/* Main form column */}
        <div className="lg:col-span-8 space-y-gutter">
          <GstinLookup
            gstin={gstin}
            fetchState={fetchState}
            error={error}
            attempts={attempts}
            onChange={handleGstinChange}
            onFetch={handleFetch}
          />
          {fetched && details && (
            <FetchedDetails
              details={details}
              address={address}
              addressError={addressError}
              onAddressChange={handleAddressChange}
            />
          )}
          <StepFooter onBeforeContinue={handleBeforeContinue} />
        </div>

        {/* AI helper rail */}
        <div className="lg:col-span-4">
          <GstHelperCard fetched={fetched} details={details} />
        </div>
      </div>
    </PortalShell>
  );
}
