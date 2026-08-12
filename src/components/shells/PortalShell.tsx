import type { ReactNode } from 'react';
import { TopNav } from '../TopNav';
import { PoweredBy } from '../PoweredBy';
import { PORTAL_FOOTER_LINKS } from '../../data/nav';

/** Supplier-portal layout: top nav + centered content column + footer. */
export function PortalShell({
  children,
  activeNav,
  footer,
}: {
  children: ReactNode;
  activeNav?: string;
  footer?: ReactNode;
}) {
  return (
    <div className="bg-background text-on-surface min-h-screen flex flex-col font-sans">
      <TopNav activeLabel={activeNav} />
      <main className="flex-grow py-12 px-margin-mobile md:px-margin-desktop">
        <div className="max-w-max-width-supplier mx-auto">{children}</div>
      </main>
      {footer ?? <PortalFooter />}
      <PoweredBy className="bg-surface-sunken border-t border-border-hairline" />
    </div>
  );
}

/** Default portal footer (copyright + link row). Pass a custom `footer` to override. */
export function PortalFooter() {
  return (
    <footer className="bg-surface-sunken w-full py-8 mt-auto border-t border-border-hairline">
      <div className="flex flex-col md:flex-row justify-between items-center px-margin-desktop w-full max-w-7xl mx-auto gap-4">
        <div className="text-metadata font-semibold text-on-surface-variant">
          © 2024 Northwind Traders. All rights reserved.
        </div>
        <div className="flex gap-6">
          {PORTAL_FOOTER_LINKS.map((link) => (
            <a
              key={link}
              href="#"
              className="text-metadata text-on-surface-variant hover:text-primary underline hover:opacity-80 transition-opacity"
            >
              {link}
            </a>
          ))}
        </div>
      </div>
    </footer>
  );
}
