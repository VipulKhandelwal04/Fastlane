import { useLocation, useNavigate } from 'react-router-dom';
import { Icon } from './Icon';
import { Button } from './Button';
import { nextPath, prevPath } from '../data/flow';
import { ONBOARDING_STEPS } from '../data/onboarding';
import { useOnboarding } from '../data/onboardingProgress';

const ONBOARDING_STEP_PATHS = new Set(ONBOARDING_STEPS.map((s) => s.path));

/**
 * Shared Back / Continue footer for the onboarding portal spine.
 * By default it derives Next/Back from the flow config (`data/flow.ts`) using
 * the current route. Pass `backTo`/`continueTo` to override for a one-off.
 */
export function StepFooter({
  backTo,
  continueTo,
  continueLabel = 'Continue',
  onBeforeContinue,
}: {
  backTo?: string;
  continueTo?: string;
  continueLabel?: string;
  /** Gate: return false to block advancing (e.g. failed validation). */
  onBeforeContinue?: () => boolean;
}) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { markComplete } = useOnboarding();
  const back = backTo ?? prevPath(pathname);
  const cont = continueTo ?? nextPath(pathname);

  const handleContinue = () => {
    if (onBeforeContinue && !onBeforeContinue()) return;
    // Passing the gate means this onboarding step is done — tick it and save.
    if (ONBOARDING_STEP_PATHS.has(pathname)) markComplete(pathname);
    if (cont) navigate(cont);
  };

  return (
    <div className="flex flex-col-reverse md:flex-row justify-between items-center mt-4 gap-6">
      <button
        type="button"
        onClick={() => navigate('/raise-support-ticket')}
        className="flex items-center gap-1 text-[13px] text-text-faint hover:text-primary-container transition-colors"
      >
        <Icon name="help" className="text-[16px]" />
        Need help with this?
      </button>
      <div className="flex gap-4 w-full md:w-auto">
        <Button
          variant="secondary"
          className="flex-1 md:flex-none"
          onClick={() => (back ? navigate(back) : navigate(-1))}
        >
          Back
        </Button>
        <Button
          variant="primary"
          icon="arrow_forward"
          iconPosition="right"
          className="flex-1 md:flex-none"
          onClick={handleContinue}
        >
          {continueLabel}
        </Button>
      </div>
    </div>
  );
}
