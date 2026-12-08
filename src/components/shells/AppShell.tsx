import type { ReactNode } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { SideNav } from '../SideNav';
import { Icon } from '../Icon';
import { PoweredBy } from '../PoweredBy';
import { useRole, ROLE_DEFS, canSeeSection, type AppRole } from '../../data/roles';

/**
 * Internal app layout: fixed sidebar + main content column.
 * Screens supply their own inner header/columns inside `children`.
 *
 * Access gate: if the current role can't see this screen's section (`activeNav`),
 * the content is replaced with an "Access restricted" panel — the sidebar stays,
 * so the user can switch persona back. Screens whose access is governed some other
 * way (e.g. the record detail, gated per-tab) pass `gate={false}`.
 *
 * `access` adds a stricter, screen-specific check on top of the section gate,
 * for screens that sit under a section most roles can see but perform an action
 * only some may take (e.g. Send Invitation under Suppliers). The sidebar still
 * highlights `activeNav`; `access.label` names the screen in the denied panel.
 */
export function AppShell({
  activeNav,
  gate = true,
  access,
  children,
}: {
  activeNav?: string;
  gate?: boolean;
  access?: { check: (role: AppRole) => boolean; label: string };
  children: ReactNode;
}) {
  const { role, authed, isImpersonating, viewAs } = useRole();

  // RBAC is bound to a signed-in identity: no session → sign-in screen.
  if (!authed) return <Navigate to="/sign-in" replace />;

  const sectionDenied = gate && !!activeNav && !canSeeSection(role, activeNav);
  const accessDenied = !!access && !access.check(role);
  const denied = sectionDenied || accessDenied;
  const deniedLabel = sectionDenied ? activeNav! : access?.label ?? '';

  return (
    <div className="bg-background flex w-full min-h-screen font-sans">
      <SideNav activeLabel={activeNav} />
      <main className="w-full md:pl-64 flex flex-col min-h-screen">
        {isImpersonating && <ImpersonationBanner roleLabel={ROLE_DEFS[role].label} onExit={() => viewAs(null)} />}
        {denied ? <AccessRestricted section={deniedLabel} roleLabel={ROLE_DEFS[role].label} /> : children}
        <PoweredBy className="mt-auto border-t border-border-hairline" />
      </main>
    </div>
  );
}

/** Persistent banner shown while a Platform Admin previews another stakeholder's view. */
function ImpersonationBanner({ roleLabel, onExit }: { roleLabel: string; onExit: () => void }) {
  return (
    <div className="sticky top-0 z-40 bg-secondary-container border-b border-primary/30 px-gutter py-2 flex items-center justify-center gap-3 text-metadata">
      <Icon name="visibility" className="text-primary text-[18px]" />
      <span className="text-primary">
        Previewing as <span className="font-semibold">{roleLabel}</span> — you’re signed in as Platform Admin.
      </span>
      <button
        type="button"
        onClick={onExit}
        className="font-semibold text-primary underline hover:no-underline"
      >
        Return to admin
      </button>
    </div>
  );
}

function AccessRestricted({ section, roleLabel }: { section: string; roleLabel: string }) {
  return (
    <div className="flex-grow flex items-center justify-center p-margin-mobile md:p-margin-desktop">
      <div className="max-w-md text-center">
        <div className="w-14 h-14 rounded-full bg-surface-container-high flex items-center justify-center mx-auto mb-4">
          <Icon name="lock" className="text-text-faint text-[28px]" />
        </div>
        <h1 className="text-headline-md text-on-surface mb-2">Access restricted</h1>
        <p className="text-body-base text-on-surface-variant mb-6">
          The <span className="font-semibold">{roleLabel}</span> role doesn’t have access to{' '}
          <span className="font-semibold">{section}</span>. Switch persona from the sidebar, or head back to your
          dashboard.
        </p>
        <Link
          to="/overview"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary-container text-on-primary font-semibold hover:bg-primary transition-colors"
        >
          <Icon name="dashboard" className="text-[18px]" />
          Go to Overview
        </Link>
      </div>
    </div>
  );
}
