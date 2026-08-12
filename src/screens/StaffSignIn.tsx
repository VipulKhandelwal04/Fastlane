import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { Card } from '../components/Card';
import { TextField } from '../components/TextField';
import { Button } from '../components/Button';
import { AuthShell } from '../components/shells/AuthShell';
import { useRole, ROLE_DEFS, ROLE_ORDER, type AppRole } from '../data/roles';

const STAFF_POINTS = [
  { icon: 'admin_panel_settings', text: 'Role-based access for every stakeholder' },
  { icon: 'history_edu', text: 'Every action on an immutable audit trail' },
  { icon: 'schedule', text: 'SLA tracking across the review queue' },
];

/**
 * Staff Sign In — establishes the signed-in identity that drives RBAC.
 *
 * Passwordless, email-first, OTP-verified — the same principle and UI as the
 * supplier sign-in. Enter your work email, we "email" a one-time code, and verifying
 * it resolves which stakeholder you are; that role becomes the session identity and
 * every gate in the app (nav, sections, record tabs, actions) derives from it. Sign
 * out from the sidebar to return here. A production build would authenticate against
 * an IdP and read the role from a session claim; here, with no real directory, the
 * email maps to a demo persona and the code is generated client-side and shown in a
 * clearly-labelled demo hint.
 */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Normalize an email for identity comparison (trim + lowercase). */
const normalizeEmail = (email: string): string => email.trim().toLowerCase();

/** A stakeholder's work email — derived for the demo (no real directory). */
function workEmail(persona: string): string {
  return `${persona.trim().toLowerCase().replace(/\s+/g, '.')}@northwind.com`;
}

/** Resolve which staff role an email belongs to (normalized), or undefined. */
function findRoleByEmail(email: string): AppRole | undefined {
  const norm = normalizeEmail(email);
  return ROLE_ORDER.find((id) => normalizeEmail(workEmail(ROLE_DEFS[id].persona)) === norm);
}

/** Six-digit one-time code. Demo-only: in production this is emailed, never shown. */
function generateCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export default function StaffSignIn() {
  const navigate = useNavigate();
  const { signIn } = useRole();
  const [email, setEmail] = useState('');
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
    // Resolve who this email is; their role becomes the session identity.
    const role = findRoleByEmail(email);
    if (!role) {
      setError(
        'We couldn’t find a staff account for that email. Check the address, or contact your Northwind administrator.',
      );
      return;
    }
    signIn(role);
    navigate('/overview');
  };

  return (
    <AuthShell
      portalLabel="Staff portal"
      title="Procurement, run with precision."
      subtitle="Sign in with your work email — the platform routes you to the tools your role owns."
      points={STAFF_POINTS}
    >
      <Card className="w-full p-gutter max-w-lg">
        <header className="mb-6 text-center">
          <h1 className="text-display-h1-mobile md:text-display-h1 text-text-near-black mb-2">Staff sign in</h1>
          <p className="text-body-base text-on-surface-variant">
            {phase === 'email'
              ? 'Enter your work email and we’ll send a one-time code — no password needed.'
              : 'Confirm the one-time code we email you to finish signing in.'}
          </p>
        </header>

        {phase === 'email' ? (
          <div className="space-y-5">
            <TextField
              label="Work email"
              type="email"
              autoComplete="email"
              placeholder="you@northwind.com"
              value={email}
              error={!!error && !emailValid}
              onChange={(e) => {
                setEmail(e.target.value);
                setError('');
              }}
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
            <div className="rounded-lg border border-dashed border-border-strong bg-surface-container-low p-3">
              <p className="text-metadata text-text-faint mb-2 flex items-center gap-1.5">
                <Icon name="info" className="text-[16px]" />
                Demo — tap a stakeholder to fill their email:
              </p>
              <div className="flex flex-col gap-1.5">
                {ROLE_ORDER.map((id) => {
                  const r = ROLE_DEFS[id];
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setEmail(workEmail(r.persona));
                        setError('');
                      }}
                      className="flex items-center gap-2.5 text-left rounded px-2 py-1 hover:bg-surface-container transition-colors"
                    >
                      <div className="w-7 h-7 rounded-full bg-primary-container text-on-primary flex items-center justify-center text-mono-eyebrow font-bold shrink-0">
                        {r.initials}
                      </div>
                      <span className="text-metadata text-on-surface truncate flex-grow">{r.persona}</span>
                      <span className="text-metadata text-on-surface-variant truncate shrink-0">{r.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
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
                We emailed a 6-digit code to <span className="font-semibold text-on-surface">{email}</span>. Enter it
                below to continue.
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
              Verify &amp; sign in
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
          <Link to="/supplier-sign-in" className="text-body-base text-text-faint hover:text-on-surface transition-colors">
            Sign in to the supplier portal
          </Link>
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
