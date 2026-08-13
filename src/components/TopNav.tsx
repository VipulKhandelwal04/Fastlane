import { Link, useNavigate } from 'react-router-dom';
import { Icon } from './Icon';
import { ThemeToggle } from './ThemeToggle';
import { PORTAL_NAV_LINKS } from '../data/nav';
import { hasSubmitted, useSupplier } from '../data/supplier';
import { INVITATION } from '../data/invitation';
import { ONBOARDING_STEPS } from '../data/onboarding';
import { useOnboarding } from '../data/onboardingProgress';

/** Supplier Portal top bar (external onboarding/status flows). */
export function TopNav({ activeLabel = 'Profile' }: { activeLabel?: string }) {
  const { supplier, signOut } = useSupplier();
  const { isComplete } = useOnboarding();
  const navigate = useNavigate();

  const handleSignOut = () => {
    signOut();
    navigate('/supplier-sign-in');
  };

  // Where "Profile" goes. A signed-in supplier has submitted → their status page.
  // A new applicant resumes at the first step they haven't completed (their last
  // saved point), so bouncing to Support/Team and back doesn't reset them to a
  // fixed step.
  const resumeStep =
    ONBOARDING_STEPS.find((s) => !isComplete(s.path))?.path ?? ONBOARDING_STEPS[ONBOARDING_STEPS.length - 1].path;
  // Submitted → status page; still onboarding (or new applicant) → resume the form.
  // A signed-in supplier's own state covers returning accounts; `isComplete` on the
  // review step covers a brand-new invite, which never gets a supplier session at
  // all (signIn is only called from the demo sign-in picker) — without it, a new
  // applicant who just submitted would fall through to `resumeStep`, whose fallback
  // lands back on the Review & Submit step instead of their status page.
  const profileTarget =
    (supplier && hasSubmitted(supplier.state)) || isComplete('/onboarding/review') ? '/track-application' : resumeStep;

  return (
    <nav className="bg-surface-pure sticky top-0 border-b border-border-hairline shadow-sm z-30">
      <div className="flex justify-between items-center w-full px-margin-desktop max-w-7xl mx-auto h-16">
        <Link to="/" className="text-headline-md font-black text-primary">
          Supplier Portal
        </Link>
        <div className="hidden md:flex gap-8">
          {PORTAL_NAV_LINKS.map((link) => {
            const className =
              link.label === activeLabel
                ? 'text-primary border-b-2 border-primary pb-1 font-semibold'
                : 'text-secondary hover:text-primary transition-all';
            // "Profile" is context-aware: submitted supplier → status page; new
            // applicant → resume at their last saved onboarding step.
            const to = link.label === 'Profile' ? profileTarget : link.to;
            return to ? (
              <Link key={link.label} to={to} className={className}>
                {link.label}
              </Link>
            ) : (
              <a key={link.label} href="#" className={className}>
                {link.label}
              </a>
            );
          })}
        </div>
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <button className="p-2 text-secondary hover:text-primary transition-colors">
            <Icon name="notifications" />
          </button>
          {supplier ? (
            <div className="flex items-center gap-2">
              <div className="hidden sm:flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-primary-container text-on-primary flex items-center justify-center text-metadata font-bold">
                  {supplier.initials}
                </div>
                <span className="text-metadata text-on-surface-variant max-w-[160px] truncate">{supplier.company}</span>
              </div>
              <button
                onClick={handleSignOut}
                className="flex items-center gap-1 text-metadata text-secondary hover:text-primary transition-colors px-2 py-1"
              >
                <Icon name="logout" className="text-[18px]" />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            </div>
          ) : (
            // No session = a prospective/registering applicant (TopNav only renders
            // inside the supplier portal). Show the invited identity + a way out on
            // every portal screen — Profile, Team, Support alike.
            <div className="flex items-center gap-2">
              <div className="hidden sm:flex items-center gap-2" title="Registering">
                <div className="w-8 h-8 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center text-metadata font-bold">
                  {INVITATION.initials}
                </div>
                <span className="text-metadata text-on-surface-variant max-w-[180px] truncate">{INVITATION.company}</span>
              </div>
              <button
                onClick={handleSignOut}
                className="flex items-center gap-1 text-metadata text-secondary hover:text-primary transition-colors px-2 py-1"
              >
                <Icon name="logout" className="text-[18px]" />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
