import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { TextField } from '../components/TextField';
import { AiCard } from '../components/AiCard';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { Stepper } from '../components/Stepper';
import { StepFooter } from '../components/StepFooter';
import { PortalShell } from '../components/shells/PortalShell';
import { useOnboarding } from '../data/onboardingProgress';
import { hasSubmitted, useSupplier } from '../data/supplier';

/**
 * Onboarding — Banking step. Archetype: multi-step onboarding form.
 * The account is authenticated inline on THIS screen: once a valid account number
 * + account holder name are entered we verify with the bank and reveal the
 * confirmation (formerly the separate /bank-status screen) in place. Continue is
 * gated on a successful verification and advances to Signatories.
 */

type AuthState = 'idle' | 'verifying' | 'verified';

const IFSC_SOURCES: string[] = [
  'Printed on your cheque leaf',
  'On the first page of your bank passbook',
  'In your net banking portal',
];

// --- Regions --------------------------------------------------------------

function BankingForm({
  ifsc,
  accountNumber,
  accountHolder,
  authState,
  accountUnlocked,
  error,
  attempts,
  onChange,
}: {
  ifsc: string;
  accountNumber: string;
  accountHolder: string;
  authState: AuthState;
  accountUnlocked: boolean;
  error: string;
  attempts: number;
  onChange: (patch: { ifsc?: string; accountNumber?: string; accountHolder?: string }) => void;
}) {
  // IFSC: 4-letter bank code + '0' (reserved) + 6-char alphanumeric branch code.
  const ifscValid = /^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc.trim());

  return (
    <div className="bg-surface-container-lowest border border-border-hairline rounded-xl p-6 md:p-8 shadow-sm flex flex-col gap-6">
      <h2 className="text-headline-md mb-2 text-text-near-black">Banking</h2>

      {/* Reassurance banner (unique info banner — kept local) */}
      <div className="bg-secondary-container/30 border border-primary-container rounded-lg p-4 flex items-start gap-3">
        <Icon name="info" className="text-primary mt-0.5" />
        <p className="text-body-base text-on-surface-variant">
          We never charge suppliers to register, and we will never ask you to send us money. We confirm these
          details directly with your bank.
        </p>
      </div>

      {/* Gate error — appears if Continue is pressed before verification completes */}
      {error && authState !== 'verified' && (
        <div
          key={attempts}
          className="animate-shake bg-error-container border border-status-red rounded-lg p-3 flex items-start gap-2"
        >
          <Icon name="error" fill className="text-error mt-0.5 text-[18px]" />
          <p className="text-body-base text-on-error-container">{error}</p>
        </div>
      )}

      <form className="space-y-6" onSubmit={(e) => e.preventDefault()}>
        {/* Field 1: Branch IFSC */}
        <TextField
          id="ifsc"
          name="ifsc"
          label="Branch IFSC"
          value={ifsc}
          placeholder="SBIN0001234"
          onChange={(e) => onChange({ ifsc: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 11) })}
          className="uppercase tracking-wider"
          hint="11-character code: 4-letter bank code, then 0, then a 6-character branch code."
          trailing={
            ifscValid ? <Icon name="check_circle" fill className="text-status-green text-[20px]" /> : undefined
          }
        />

        {/* Field 2: Account number */}
        <TextField
          id="account_number"
          name="account_number"
          label="Account number"
          value={accountNumber}
          onChange={(e) => onChange({ accountNumber: e.target.value.replace(/\D/g, '') })}
          placeholder="Enter account number"
          hint="Between 9 and 18 digits"
          className="tabular-nums"
        />

        {/* Field 3: Account holder — unlocks once the account number is valid, then authenticates */}
        {accountUnlocked ? (
          <div className="transition-opacity duration-300">
            <label className="text-status-label text-text-near-black mb-1.5 block" htmlFor="account_holder">
              Account holder — name on the account
            </label>
            <div className="relative">
              <input
                id="account_holder"
                name="account_holder"
                type="text"
                value={accountHolder}
                onChange={(e) => onChange({ accountHolder: e.target.value })}
                placeholder="Name as registered on the bank account"
                className="w-full text-body-base bg-surface-pure border border-border-hairline rounded-lg px-3 py-2 pr-28 text-on-surface placeholder:text-text-faint transition-colors focus:outline-none focus:border-primary-container focus:ring-1 focus:ring-primary-container"
              />
              {authState === 'verifying' && (
                <span className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1 text-metadata text-secondary">
                  <Icon name="progress_activity" className="text-[16px] animate-spin" />
                  Verifying…
                </span>
              )}
              {authState === 'verified' && (
                <span className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1 text-metadata text-status-green">
                  <Icon name="check_circle" fill className="text-[16px]" />
                  Verified
                </span>
              )}
            </div>
            <p className="text-metadata text-secondary mt-1.5">
              {authState === 'verifying'
                ? 'Confirming this account directly with your bank…'
                : authState === 'verified'
                  ? 'Matched with your bank.'
                  : 'Enter the name exactly as it appears on the account.'}
            </p>
          </div>
        ) : (
          <div className="opacity-60 pointer-events-none">
            <label
              className="text-status-label text-secondary mb-1.5 flex items-center gap-1.5"
              htmlFor="account_holder_locked"
            >
              <Icon name="lock" className="text-[16px]" />
              Account holder — name on the account
            </label>
            <input
              id="account_holder_locked"
              type="text"
              disabled
              className="w-full bg-surface-sunken border border-border-hairline rounded-lg px-3 py-2 text-secondary cursor-not-allowed"
            />
            <p className="text-metadata text-secondary mt-1.5">Enter a valid account number above to unlock</p>
          </div>
        )}
      </form>
    </div>
  );
}

/** Inline confirmation shown once the account is verified (formerly /bank-status). */
function VerifiedPanel({
  accountHolder,
  accountNumber,
  ifsc,
}: {
  accountHolder: string;
  accountNumber: string;
  ifsc: string;
}) {
  const masked = `•••• •••• ${accountNumber.slice(-4)}`;
  const rows: { label: string; value: string; mono?: boolean }[] = [
    { label: 'Account holder', value: accountHolder },
    { label: 'Account number', value: masked, mono: true },
    { label: 'IFSC', value: ifsc, mono: true },
  ];

  return (
    <div className="space-y-gutter">
      {/* Confirmed banner */}
      <div className="bg-status-green/10 border border-status-green rounded-lg p-4 flex items-start gap-3">
        <div className="shrink-0 w-10 h-10 rounded-full bg-status-green/10 flex items-center justify-center">
          <Icon name="check_circle" fill className="text-status-green" />
        </div>
        <div>
          <h3 className="text-headline-md text-status-green mb-1">Confirmed</h3>
          <p className="text-body-base text-status-green opacity-90">
            Your banking information has been verified and securely linked.
          </p>
        </div>
      </div>

      {/* What we have */}
      <Card className="p-6">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-headline-md text-text-near-black">What we have</h3>
          <Badge tone="success" icon="check">
            Confirmed
          </Badge>
        </div>
        <div className="space-y-4">
          {rows.map((r) => (
            <div key={r.label} className="flex justify-between py-3 border-b border-border-hairline last:border-0">
              <span className="text-metadata text-secondary uppercase tracking-wider">{r.label}</span>
              <span className={`text-body-base text-text-near-black ${r.mono ? 'tabular-nums' : ''}`}>{r.value}</span>
            </div>
          ))}
        </div>
        <p className="text-metadata text-text-faint mt-6 italic">Checked with your bank just now.</p>
      </Card>
    </div>
  );
}

function IfscHelperCard() {
  return (
    <AiCard title="Finding your IFSC">
      <p className="text-body-base text-on-surface-variant mb-4">
        The Indian Financial System Code (IFSC) is an 11-digit alphanumeric code that uniquely identifies a
        bank branch.
      </p>
      <div className="bg-surface-container-low rounded p-3 mb-4 border border-border-hairline">
        <p className="text-metadata text-secondary mb-2">Where to find it:</p>
        <ul className="text-body-base text-text-near-black list-disc pl-4 space-y-1">
          {IFSC_SOURCES.map((source) => (
            <li key={source}>{source}</li>
          ))}
        </ul>
      </div>
      <p className="text-metadata text-text-faint flex items-center gap-1">
        <Icon name="psychology" className="text-[14px]" />
        Rationale: Contextual help based on locale
      </p>
    </AiCard>
  );
}

/** Smart Assist rail card shown once verified (folded in from the old status screen). */
function SmartAssistCard() {
  return (
    <AiCard title="Smart Assist">
      <p className="text-body-base text-on-surface-variant mb-4">
        Automated handshake with your bank network confirmed the account holder match.
      </p>
      <div className="space-y-2 text-metadata">
        <div className="flex justify-between">
          <span className="text-secondary">Confidence</span>
          <span className="text-text-near-black font-semibold">High</span>
        </div>
        <div className="flex justify-between">
          <span className="text-secondary">Source</span>
          <span className="text-text-near-black font-semibold text-right">Banking network response</span>
        </div>
      </div>
    </AiCard>
  );
}

// --- Screen ---------------------------------------------------------------

export default function OnboardingBanking() {
  const { supplier } = useSupplier();
  const { banking, setBanking } = useOnboarding();
  const [ifsc, setIfsc] = useState(banking.ifsc);
  const [accountNumber, setAccountNumber] = useState(banking.accountNumber);
  const [accountHolder, setAccountHolder] = useState(banking.accountHolder);
  const [authState, setAuthState] = useState<AuthState>('idle');
  const [error, setError] = useState('');
  const [attempts, setAttempts] = useState(0);

  const accountValid = /^\d{9,18}$/.test(accountNumber.trim());
  const accountUnlocked = accountValid;
  const canAuth = accountValid && accountHolder.trim().length >= 3;

  const handleChange = (patch: { ifsc?: string; accountNumber?: string; accountHolder?: string }) => {
    if (patch.ifsc !== undefined) setIfsc(patch.ifsc);
    if (patch.accountNumber !== undefined) setAccountNumber(patch.accountNumber);
    if (patch.accountHolder !== undefined) setAccountHolder(patch.accountHolder);
    setError('');
    setBanking(patch); // save so returning restores the entered banking details
  };

  // Authenticate once a valid account number + holder name are present, and reveal
  // the confirmation inline. `canAuth` is a boolean, so extra keystrokes on the name
  // won't restart verification.
  useEffect(() => {
    if (!canAuth) {
      setAuthState('idle');
      return;
    }
    setAuthState('verifying');
    const t = setTimeout(() => setAuthState('verified'), 1400);
    return () => clearTimeout(t);
  }, [canAuth]);

  // Gate a manual Continue click until verification has finished.
  const handleBeforeContinue = () => {
    if (authState === 'verified') return true;
    setAttempts((n) => n + 1);
    setError(
      authState === 'verifying'
        ? 'Hold on — we are still verifying your account with the bank.'
        : 'Enter your account number and account holder name so we can verify with your bank.',
    );
    return false;
  };

  const verified = authState === 'verified';

  // A submitted supplier is never dropped back into the (incomplete) onboarding
  // form — send them to their status. A supplier still mid-onboarding may stay.
  if (supplier && hasSubmitted(supplier.state)) return <Navigate to="/track-application" replace />;

  return (
    <PortalShell activeNav="Profile">
      <Stepper />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter">
        {/* Main column — form, then the inline confirmation once verified */}
        <div className="lg:col-span-8 space-y-gutter">
          <BankingForm
            ifsc={ifsc}
            accountNumber={accountNumber}
            accountHolder={accountHolder}
            authState={authState}
            accountUnlocked={accountUnlocked}
            error={error}
            attempts={attempts}
            onChange={handleChange}
          />
          {verified && <VerifiedPanel accountHolder={accountHolder} accountNumber={accountNumber} ifsc={ifsc} />}
          <StepFooter onBeforeContinue={handleBeforeContinue} />
        </div>

        {/* AI helper rail — IFSC help until verified, then Smart Assist */}
        <div className="lg:col-span-4">{verified ? <SmartAssistCard /> : <IfscHelperCard />}</div>
      </div>
    </PortalShell>
  );
}
