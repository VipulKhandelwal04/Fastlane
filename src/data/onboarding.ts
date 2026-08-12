/** Supplier onboarding flow — single source of truth for step order + routes. */
export interface OnboardingStep {
  label: string;
  path: string;
}

export const ONBOARDING_STEPS: OnboardingStep[] = [
  { label: 'Company details', path: '/onboarding/company' },
  { label: 'Rate card', path: '/onboarding/rate-card' },
  { label: 'Documents', path: '/onboarding/documents' },
  { label: 'Banking', path: '/onboarding/banking' },
  { label: 'Signatories', path: '/onboarding/signatories' },
  { label: 'Review & submit', path: '/onboarding/review' },
];
