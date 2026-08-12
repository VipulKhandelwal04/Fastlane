import { useLocation, useNavigate } from 'react-router-dom';
import { Icon } from './Icon';
import { ONBOARDING_STEPS } from '../data/onboarding';
import { useOnboarding } from '../data/onboardingProgress';

/**
 * Onboarding progress header — shared by every form step.
 * Completion comes from the saved progress store (not route position), so a
 * completed step stays ticked and clickable. A chip is clickable when it's the
 * current step or a completed one — letting the supplier jump between finished
 * steps in either direction. The "current" step is derived from the route
 * (`ONBOARDING_STEPS` position of the current path) — no per-screen index to keep
 * in sync when steps are added or reordered. Percent reflects how many are complete.
 */
export function Stepper({ title = 'Your details' }: { title?: string }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const currentIndex = ONBOARDING_STEPS.findIndex((s) => s.path === pathname);
  const { isComplete } = useOnboarding();
  const total = ONBOARDING_STEPS.length;
  const completedCount = ONBOARDING_STEPS.filter((s) => isComplete(s.path)).length;
  const percent = Math.round((completedCount / total) * 100);

  const stepStyles = {
    complete: 'bg-surface-sunken border-border-hairline text-text-near-black',
    current: 'bg-secondary-container border-primary-container text-primary font-bold',
    upcoming: 'bg-surface-container-lowest border-border-hairline text-text-faint',
  } as const;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-4">
        <div className="flex justify-between items-end">
          <h1 className="text-display-h1-mobile md:text-display-h1 text-text-near-black">{title}</h1>
          <span className="text-mono-eyebrow text-text-faint uppercase">{percent}% complete</span>
        </div>
        <div className="w-full h-1 bg-surface-container-high rounded-full overflow-hidden">
          <div
            className="h-full bg-primary-container rounded-full transition-all duration-500"
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>

      <div className="overflow-x-auto pb-2 mb-10">
        <div className="flex gap-2 min-w-max">
          {ONBOARDING_STEPS.map((step, i) => {
            const done = isComplete(step.path);
            const status = i === currentIndex ? 'current' : done ? 'complete' : 'upcoming';
            const chipClass = `flex items-center gap-2 px-4 py-2 border rounded-full text-[13px] ${stepStyles[status]}`;
            const inner = (
              <>
                {done && <Icon name="check_circle" className="text-[16px] text-status-green" />}
                <span>{step.label}</span>
              </>
            );
            // A step is navigable if it's completed or the current step — jump
            // freely between finished steps; unfinished future steps stay inert.
            const navigable = done || i === currentIndex;
            return navigable ? (
              <button
                key={step.label}
                type="button"
                onClick={() => navigate(step.path)}
                aria-label={`Go to ${step.label}`}
                aria-current={i === currentIndex ? 'step' : undefined}
                className={`${chipClass} transition-colors hover:border-primary-container hover:text-primary cursor-pointer`}
              >
                {inner}
              </button>
            ) : (
              <div key={step.label} className={chipClass}>
                {inner}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
