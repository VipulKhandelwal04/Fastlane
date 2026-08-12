import { useLocation, useNavigate } from 'react-router-dom';

/**
 * The supplier onboarding PORTAL spine — single source of truth for the linear
 * Next/Back flow. A new supplier first verifies a one-time code at the invited
 * sign-in, which lands them on the invitation welcome; from there the spine runs
 * straight into onboarding. Bank verification happens inline on the Banking step
 * itself (no separate status route).
 *
 * Distinct from `onboarding.ts` (ONBOARDING_STEPS), which drives the 6-step
 * form Stepper/progress indicator. This is the full navigational journey.
 *
 * Screens never hardcode their own next/prev target — they derive it from this
 * array via `nextPath`/`prevPath` (by current route) or the `useFlowNav` hook.
 */
export const ONBOARDING_FLOW: string[] = [
  '/invitation',
  // The invitation welcome is reached AFTER the passwordless (one-time code) sign-in
  // — see SupplierSignIn. "Start registration" then leads straight into onboarding.
  '/onboarding/company',
  '/onboarding/rate-card',
  '/onboarding/documents',
  '/onboarding/banking',
  '/onboarding/signatories',
  '/onboarding/review',
  '/onboarding/submitting',
  '/onboarding/confirmation',
  '/track-application',
];

/** Next screen in the spine, or undefined at the end / off-spine. */
export function nextPath(current: string): string | undefined {
  const i = ONBOARDING_FLOW.indexOf(current);
  return i >= 0 && i < ONBOARDING_FLOW.length - 1 ? ONBOARDING_FLOW[i + 1] : undefined;
}

/** Previous screen in the spine, or undefined at the start / off-spine. */
export function prevPath(current: string): string | undefined {
  const i = ONBOARDING_FLOW.indexOf(current);
  return i > 0 ? ONBOARDING_FLOW[i - 1] : undefined;
}

/**
 * Flow-aware navigation for the current route. Screens call `goNext()` / `goBack()`
 * without naming any path — the spine array owns the sequence.
 */
export function useFlowNav() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  return {
    goNext: () => {
      const n = nextPath(pathname);
      if (n) navigate(n);
    },
    goBack: () => {
      const p = prevPath(pathname);
      if (p) navigate(p);
      else navigate(-1);
    },
  };
}
