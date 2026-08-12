import type { ReactNode } from 'react';
import { PoweredBy } from '../PoweredBy';

/**
 * Centered layout for auth / terminal / entry screens.
 * `maxWidth` sizes the centered container: auth (420) · form (640) · supplier (768) · wide (896).
 */
type MaxWidth = 'auth' | 'form' | 'supplier' | 'wide';

const WIDTHS: Record<MaxWidth, string> = {
  auth: 'max-w-max-width-auth',
  form: 'max-w-max-width-form',
  supplier: 'max-w-max-width-supplier',
  wide: 'max-w-4xl',
};

export function CenteredShell({
  children,
  footer,
  maxWidth = 'auth',
}: {
  children: ReactNode;
  footer?: ReactNode;
  maxWidth?: MaxWidth;
}) {
  return (
    <div className="bg-background text-on-surface min-h-screen flex flex-col font-sans">
      <main className={`flex-grow flex items-center justify-center w-full ${WIDTHS[maxWidth]} mx-auto p-margin-mobile md:p-margin-desktop`}>
        {children}
      </main>
      {footer}
      <PoweredBy />
    </div>
  );
}
