import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { Card } from '../components/Card';
import { TextField } from '../components/TextField';
import { Button } from '../components/Button';
import { Badge, type BadgeTone } from '../components/Badge';
import { AuthShell } from '../components/shells/AuthShell';
import {
  SUPPLIER_ACCOUNTS,
  RESUME_ONBOARDING,
  findSupplierByEmail,
  normalizeEmail,
  useSupplier,
  type SupplierState,
} from '../data/supplier';
import { useOnboarding } from '../data/onboardingProgress';
import { ONBOARDING_STEPS } from '../data/onboarding';
import { INVITATION } from '../data/invitation';

/**
 * Supplier Sign In — the single, passwordless, email-first front door to the
 * supplier experience. One flow for everyone: enter your email, verify a one-time
 * code, and the system routes you by who that email is:
 *   • a submitted vendor   → their application status
 *   • a mid-onboarding vendor → resumes at their last step
 *   • an invited-but-not-started vendor → starts onboarding
 *   • a declined / expired invitation → the matching terminal screen
 *   • an unrecognised email → a recoverable "not found" message
 * The invitation link ("Start registration") arrives with `?invite=1`, which only
 * PRE-FILLS + locks the invited email — the routing is the same email resolution as
 * everyone else. With no real mail delivery, the code is generated client-side and
 * shown in a clearly-labelled demo hint; a demo quick-fill lists the seeded personas.
 */

const STATE_BADGE: Record<SupplierState, { tone: BadgeTone; label: string; icon: string }> = {
  in_review: { tone: 'warning', label: 'In review', icon: 'schedule' },
  action_needed: { tone: 'error', label: 'Action needed', icon: 'error' },
  approved: { tone: 'success', label: 'Approved', icon: 'check_circle' },
  onboarding: { tone: 'info', label: 'In progress', icon: 'edit_note' },
  declined: { tone: 'neutral', label: 'Declined', icon: 'cancel' },
  expired: { tone: 'neutral', label: 'Expired', icon: 'history' },
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Six-digit one-time code. Demo-only: in production this is emailed, never shown. */
function generateCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export default function SupplierSignIn() {
  const navigate = useNavigate();
  const { signIn, signOut } = useSupplier();
  const { resetProgress, setCompany, markComplete, isComplete } = useOnboarding();
  const [searchParams] = useSearchParams();
  // `?invite=1` pre-fills the invited email and locks the field — nothing more; the
  // routing after verification is the same email resolution as any other sign-in.
  const invited = searchParams.get('invite') === '1';

  const [email, setEmail] = useState(invited ? INVITATION.email : '');
  const [phase, setPhase] = useState<'email' | 'otp'>('email');
  const [code, setCode] = useState('');
  const [entry, setEntry] = useState('');
  const [error, setError] = useState('');

  const emailValid = EMAIL_RE.test(email.trim());

  const sendCode = () => {
    if (!emailValid) {
      setError('Enter a valid email address.');
      return;
    }
    setCode(generateCode());
    setEntry('');
    setError('');
    setPhase('otp');
  };

  const verify = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (entry.trim() !== code) {
      setError('That code doesn’t match. Check the code we emailed and try again.');
      return;
    }

    // Resolve who this email is. Account lookup takes precedence over the invitation
    // so a returning vendor who also happens to have an invite lands on their status,
    // not a fresh onboarding.
    const acct = findSupplierByEmail(email);
    if (acct) {
      switch (acct.state) {
        case 'declined':
          navigate('/invitation-declined', { state: { company: acct.company } });
          return;
        case 'expired':
          navigate('/invitation-expired', { state: { company: acct.company } });
          return;
        case 'onboarding': {
          // Resume onboarding. Seed the demo's in-progress details only for the
          // account that actually has a seed; any other onboarding account just
          // resumes from its own saved progress in the store.
          const seeded = acct.id === RESUME_ONBOARDING.accountId;
          if (seeded) {
            resetProgress();
            setCompany({
              gstin: RESUME_ONBOARDING.gstin,
              address: RESUME_ONBOARDING.address,
              fetched: true,
              details: RESUME_ONBOARDING.details,
            });
            RESUME_ONBOARDING.completedSteps.forEach((p) => markComplete(p));
          }
          signIn(acct.id);
          // Land on the first step not yet complete. For the seeded account we know
          // the just-applied set synchronously; otherwise read the store.
          const completedPaths = seeded
            ? RESUME_ONBOARDING.completedSteps
            : ONBOARDING_STEPS.filter((s) => isComplete(s.path)).map((s) => s.path);
          const landing =
            ONBOARDING_STEPS.find((s) => !completedPaths.includes(s.path))?.path ??
            ONBOARDING_STEPS[ONBOARDING_STEPS.length - 1].path;
          navigate(landing);
          return;
        }
        default:
          // Submitted vendors → their application status page.
          signIn(acct.id);
          navigate('/track-application');
          return;
      }
    }

    // No account. Is this the invited (not-yet-started) vendor? → the invitation
    // landing, which welcomes them and hands off to onboarding on "Start
    // registration". Session-less on purpose: that's what shows the invited identity
    // and un-guards the onboarding forms. Clear any stale session/progress now so the
    // form is a genuine clean slate when they proceed.
    if (normalizeEmail(email) === normalizeEmail(INVITATION.email)) {
      signOut();
      resetProgress();
      navigate('/invitation');
      return;
    }

    // Unrecognised email — recoverable: they can go back and try another.
    setError(
      'We couldn’t find an invitation or account for that email. Check the address, or contact your Northwind procurement contact.',
    );
  };

  return (
    <AuthShell
      portalLabel="Supplier portal"
      title="Onboarding, verified end to end."
      subtitle="One passwordless door for every Northwind supplier — invited newcomers and returning vendors alike."
    >
      <Card className="w-full p-gutter max-w-lg">
        <header className="mb-6 text-center">
          <h1 className="text-display-h1-mobile md:text-display-h1 text-text-near-black mb-2">
            {invited ? 'Verify your email' : 'Supplier sign in'}
          </h1>
          <p className="text-body-base text-on-surface-variant">
            {invited
              ? 'Confirm the one-time code we email you, then start your onboarding.'
              : 'Enter your email and we’ll send a one-time code — no password needed.'}
          </p>
        </header>

        {phase === 'email' ? (
          <div className="space-y-5">
            {invited && (
              <div className="flex items-center gap-3 p-3 rounded-lg border border-primary bg-secondary-container">
                <div className="w-9 h-9 rounded-full bg-primary-container text-on-primary flex items-center justify-center text-metadata font-bold shrink-0">
                  {INVITATION.initials}
                </div>
                <div className="min-w-0 flex-grow">
                  <div className="text-body-base text-on-surface truncate">{INVITATION.company}</div>
                  <div className="text-metadata text-on-surface-variant truncate">Invited by {INVITATION.invitedBy}</div>
                </div>
                <Badge tone="info" icon="mail">
                  Invited
                </Badge>
              </div>
            )}

            <TextField
              label="Email address"
              type="email"
              autoComplete="email"
              placeholder="you@company.com"
              value={email}
              readOnly={invited}
              error={!!error && !emailValid}
              className={invited ? 'bg-surface-container-low text-text-faint cursor-not-allowed' : ''}
              onChange={(e) => {
                setEmail(e.target.value);
                setError('');
              }}
              hint={invited ? 'This is the address your invitation was sent to.' : undefined}
            />
            {error && <p className="text-metadata text-status-red -mt-3">{error}</p>}

            <Button
              type="button"
              variant="primary"
              fullWidth
              icon="send"
              iconPosition="right"
              onClick={sendCode}
              disabled={!emailValid}
              className={!emailValid ? 'opacity-50 cursor-not-allowed' : ''}
            >
              Email me a code
            </Button>

            {/* Demo affordance only — no such picker in production. Tap to fill an email. */}
            {!invited && (
              <div className="rounded-lg border border-dashed border-border-strong bg-surface-container-low p-3">
                <p className="text-metadata text-text-faint mb-2 flex items-center gap-1.5">
                  <Icon name="info" className="text-[16px]" />
                  Demo — tap a persona to fill its email:
                </p>
                <div className="flex flex-col gap-1.5">
                  {SUPPLIER_ACCOUNTS.map((s) => {
                    const badge = STATE_BADGE[s.state];
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          setEmail(s.email);
                          setError('');
                        }}
                        className="flex items-center gap-2 text-left rounded px-2 py-1 hover:bg-surface-container transition-colors"
                      >
                        <span className="text-metadata text-on-surface truncate flex-grow">{s.company}</span>
                        <Badge tone={badge.tone} icon={badge.icon}>
                          {badge.label}
                        </Badge>
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => {
                      setEmail(INVITATION.email);
                      setError('');
                    }}
                    className="flex items-center gap-2 text-left rounded px-2 py-1 hover:bg-surface-container transition-colors"
                  >
                    <span className="text-metadata text-on-surface truncate flex-grow">{INVITATION.company}</span>
                    <Badge tone="info" icon="mail">
                      New invite
                    </Badge>
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <form className="space-y-5" onSubmit={verify}>
            <button
              type="button"
              onClick={() => {
                setPhase('email');
                setError('');
              }}
              className="inline-flex items-center gap-1 text-metadata text-text-faint hover:text-primary transition-colors"
            >
              <Icon name="arrow_back" className="text-[16px]" />
              Use a different email
            </button>

            <div className="rounded-lg bg-surface-container-low border border-border-hairline p-3 flex items-start gap-2.5">
              <Icon name="mark_email_read" className="text-status-green text-[20px] mt-0.5 shrink-0" />
              <p className="text-metadata text-on-surface-variant">
                We emailed a 6-digit code to <span className="font-semibold text-on-surface">{email}</span>. Enter it below
                to continue.
              </p>
            </div>

            <TextField
              label="One-time code"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="000000"
              className="tracking-[0.5em] text-center text-headline-md"
              value={entry}
              error={!!error}
              onChange={(e) => {
                setEntry(e.target.value.replace(/\D/g, ''));
                setError('');
              }}
            />
            {error && <p className="text-metadata text-status-red -mt-3">{error}</p>}

            {/* Demo affordance only — production emails the code and never displays it. */}
            <div className="rounded-lg border border-dashed border-border-strong bg-surface-container-low p-3 flex items-center gap-2.5">
              <Icon name="info" className="text-text-faint text-[18px] shrink-0" />
              <p className="text-metadata text-text-faint">
                Demo — no email is actually sent. Your code is{' '}
                <span className="font-bold tabular-nums tracking-widest text-on-surface">{code}</span>.
              </p>
            </div>

            <Button type="submit" variant="primary" fullWidth icon="arrow_forward" iconPosition="right">
              {invited ? 'Verify & start onboarding' : 'Verify & continue'}
            </Button>
            <button
              type="button"
              onClick={sendCode}
              className="block w-full text-center text-metadata text-text-faint hover:text-primary transition-colors"
            >
              Resend code
            </button>
          </form>
        )}

        <footer className="mt-8 pt-6 border-t border-border-hairline flex flex-col items-center gap-3">
          <p className="text-body-base text-on-surface-variant text-center">
            Accounts are created from an invitation sent by a Northwind procurement officer.
          </p>
          <Link
            to="/"
            className="text-metadata text-text-faint hover:text-on-surface transition-colors flex items-center gap-1"
          >
            <Icon name="arrow_back" className="text-[14px]" />
            <span>Back to the start</span>
          </Link>
        </footer>
      </Card>
    </AuthShell>
  );
}
