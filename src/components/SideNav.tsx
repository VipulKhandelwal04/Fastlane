import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Icon } from './Icon';
import { SIDE_NAV_ITEMS, SIDE_NAV_FOOTER, type SideNavItem } from '../data/nav';
import { useRole, canSeeNav, ROLE_DEFS, ROLE_ORDER, type AppRole } from '../data/roles';
import { useTheme } from '../data/theme';

const rowClass = (active: boolean) =>
  `flex items-center gap-3 px-3 py-2 rounded-lg text-body-base transition-colors duration-200 ${
    active ? 'text-primary font-bold bg-secondary-container' : 'text-on-surface-variant hover:bg-surface-container-high'
  }`;

/**
 * Filter nav items for a role. A group is kept only if the role may see the
 * parent AND at least one child survives (or the parent is itself a link); a
 * group that filters down to zero children and has no `to` is dropped entirely
 * rather than rendering an empty dropdown. Leaves are kept if whitelisted.
 */
function visibleItems(items: SideNavItem[], role: AppRole): SideNavItem[] {
  const out: SideNavItem[] = [];
  for (const item of items) {
    if (item.children?.length) {
      if (!canSeeNav(role, item.label)) continue;
      const kids = item.children.filter((c) => canSeeNav(role, c.label));
      if (kids.length === 0 && !item.to) continue;
      out.push({ ...item, children: kids });
    } else if (canSeeNav(role, item.label)) {
      out.push(item);
    }
  }
  return out;
}

/** A leaf row: a router Link when it has a `to`, otherwise an inert placeholder. */
function NavLeaf({ item, active }: { item: SideNavItem; active: boolean }) {
  const inner = (
    <>
      <Icon name={item.icon} fill={active} />
      <span>{item.label}</span>
    </>
  );
  return item.to ? (
    <Link to={item.to} className={rowClass(active)}>
      {inner}
    </Link>
  ) : (
    <a href="#" className={rowClass(active)}>
      {inner}
    </a>
  );
}

/** A parent row with connected sub-screens — expands to a dropdown of child links. */
function NavGroup({
  item,
  parentActive,
  pathname,
}: {
  item: SideNavItem;
  parentActive: boolean;
  pathname: string;
}) {
  const children = item.children ?? [];
  const childActive = children.some((c) => c.to === pathname);
  // Open by default when this section is active or the current route is one of its children.
  const [open, setOpen] = useState(parentActive || childActive);

  return (
    <div>
      <div className={`${rowClass(parentActive)} pr-2`}>
        {item.to ? (
          <Link to={item.to} className="flex items-center gap-3 flex-grow min-w-0">
            <Icon name={item.icon} fill={parentActive} />
            <span className="truncate">{item.label}</span>
          </Link>
        ) : (
          <span className="flex items-center gap-3 flex-grow min-w-0">
            <Icon name={item.icon} fill={parentActive} />
            <span className="truncate">{item.label}</span>
          </span>
        )}
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-label={`${open ? 'Collapse' : 'Expand'} ${item.label}`}
          className="shrink-0 p-0.5 rounded hover:bg-surface-container-high transition-colors"
        >
          <Icon name={open ? 'expand_less' : 'expand_more'} className="text-[20px]" />
        </button>
      </div>

      {open && (
        <div className="ml-4 mt-1 space-y-1 border-l border-border-hairline pl-2">
          {children.map((child) => {
            const active = child.to === pathname;
            return (
              <Link
                key={child.label}
                to={child.to ?? '#'}
                className={`flex items-center gap-3 px-3 py-1.5 rounded-lg text-metadata transition-colors duration-200 ${
                  active
                    ? 'text-primary font-bold bg-secondary-container'
                    : 'text-on-surface-variant hover:bg-surface-container-high'
                }`}
              >
                <Icon name={child.icon} fill={active} className="text-[18px]" />
                <span className="truncate">{child.label}</span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

/** Renders a nav item as a group (if it has children) or a leaf. */
function NavNode({ item, activeLabel, pathname }: { item: SideNavItem; activeLabel: string; pathname: string }) {
  return item.children?.length ? (
    <NavGroup item={item} parentActive={item.label === activeLabel} pathname={pathname} />
  ) : (
    <NavLeaf item={item} active={item.label === activeLabel} />
  );
}

/** Admin-only "View platform as" switcher. Lets a Platform Admin preview the app
 *  through any stakeholder's eyes without leaving their own identity. Expands upward. */
function ViewAsSwitcher() {
  const { role, viewAs, isImpersonating } = useRole();
  const [open, setOpen] = useState(false);

  return (
    <div className="relative px-3 pb-1">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-metadata transition-colors ${
          isImpersonating
            ? 'border-primary bg-secondary-container text-primary'
            : 'border-border-hairline text-on-surface-variant hover:bg-surface-container-high'
        }`}
      >
        <Icon name="switch_account" className="text-[18px] shrink-0" />
        <span className="flex-grow min-w-0 text-left truncate">
          {isImpersonating ? `Viewing as ${ROLE_DEFS[role].label}` : 'View platform as…'}
        </span>
        <Icon name={open ? 'expand_less' : 'expand_more'} className="text-[18px] shrink-0" />
      </button>

      {open && (
        <div className="absolute bottom-full left-3 right-3 mb-1 z-40 max-h-72 overflow-y-auto rounded-lg border border-border-hairline bg-surface-pure shadow-lg p-1">
          <button
            type="button"
            onClick={() => {
              viewAs(null);
              setOpen(false);
            }}
            className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-left transition-colors ${
              !isImpersonating ? 'bg-secondary-container text-primary' : 'text-on-surface-variant hover:bg-surface-container-high'
            }`}
          >
            <Icon name="admin_panel_settings" className="text-[18px] shrink-0" />
            <span className="text-metadata font-semibold flex-grow">Platform Admin (you)</span>
            {!isImpersonating && <Icon name="check" className="text-[16px] shrink-0" />}
          </button>
          {ROLE_ORDER.filter((id) => id !== 'admin').map((id) => {
            const r = ROLE_DEFS[id];
            const active = isImpersonating && id === role;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  viewAs(id);
                  setOpen(false);
                }}
                className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-left transition-colors ${
                  active ? 'bg-secondary-container text-primary' : 'text-on-surface-variant hover:bg-surface-container-high'
                }`}
              >
                <Icon name={r.icon} fill={active} className="text-[18px] shrink-0" />
                <div className="min-w-0 flex-grow">
                  <div className="text-metadata font-semibold truncate">{r.label}</div>
                  <div className="text-mono-eyebrow text-text-faint truncate">{r.persona}</div>
                </div>
                {active && <Icon name="check" className="text-[16px] shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/** Compact light/dark switch, styled as a nav row so it sits naturally in the footer stack. */
function DarkModeRow() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';
  return (
    <button
      type="button"
      onClick={toggleTheme}
      className={`${rowClass(false)} w-full justify-between`}
      aria-pressed={isDark}
    >
      <span className="flex items-center gap-3">
        <Icon name={isDark ? 'dark_mode' : 'light_mode'} />
        <span>Dark mode</span>
      </span>
      <span
        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
          isDark ? 'bg-primary-container' : 'bg-surface-container-highest'
        }`}
      >
        <span
          className={`inline-block h-3.5 w-3.5 transform rounded-full bg-surface-pure transition-transform ${
            isDark ? 'translate-x-[18px]' : 'translate-x-[3px]'
          }`}
        />
      </span>
    </button>
  );
}

/** Signed-in identity card + sign-out. RBAC is bound to this identity; a Platform
 *  Admin additionally gets a "View platform as" preview switcher. */
function SessionFooter() {
  const { identityRole, signOut } = useRole();
  const navigate = useNavigate();
  const def = ROLE_DEFS[identityRole];
  const isAdmin = identityRole === 'admin';

  const handleSignOut = () => {
    signOut();
    navigate('/sign-in');
  };

  return (
    <div>
      {isAdmin && <ViewAsSwitcher />}
      <span className="block text-mono-eyebrow text-text-faint uppercase tracking-widest px-3 mb-1">Signed in as</span>
      <div className="flex items-center gap-3 px-3 py-2">
        <div className="w-8 h-8 rounded-full bg-primary-container text-on-primary flex items-center justify-center text-metadata font-bold shrink-0">
          {def.initials}
        </div>
        <div className="flex-grow min-w-0">
          <div className="text-body-base text-on-surface truncate">{def.persona}</div>
          <div className="text-metadata text-on-surface-variant truncate">{def.label}</div>
        </div>
      </div>
      <button
        type="button"
        onClick={handleSignOut}
        className={`${rowClass(false)} w-full`}
      >
        <Icon name="logout" />
        <span>Sign Out</span>
      </button>
    </div>
  );
}

/** Internal app sidebar. `activeLabel` marks the current section. */
export function SideNav({ activeLabel = 'Suppliers' }: { activeLabel?: string }) {
  const { pathname } = useLocation();
  const { role } = useRole();

  const mainItems = visibleItems(SIDE_NAV_ITEMS, role);
  // Sign Out lives in the session footer now; the rest of the footer is role-filtered.
  const footerItems = visibleItems(
    SIDE_NAV_FOOTER.filter((i) => i.label !== 'Sign Out'),
    role,
  );

  return (
    <nav className="hidden md:flex flex-col h-screen py-6 px-4 w-64 fixed left-0 top-0 bg-surface-container-low border-r border-border-hairline z-30">
      <Link to="/" className="mb-8 px-2 flex items-center gap-3 shrink-0">
        <div className="w-8 h-8 rounded bg-primary-container flex items-center justify-center text-on-primary font-bold">
          N
        </div>
        <div>
          <div className="text-headline-md text-on-surface">Northwind Traders</div>
          <div className="text-metadata text-on-surface-variant">Procurement workspace</div>
        </div>
      </Link>

      {/* Scrolls when the open dropdowns exceed the viewport height. */}
      <div className="flex-grow min-h-0 overflow-y-auto space-y-1 -mr-2 pr-2">
        {mainItems.map((item) => (
          <NavNode key={item.label} item={item} activeLabel={activeLabel} pathname={pathname} />
        ))}
      </div>

      <div className="mt-auto shrink-0 space-y-1 pt-4 border-t border-border-hairline">
        {footerItems.map((item) => (
          <NavNode key={item.label} item={item} activeLabel={activeLabel} pathname={pathname} />
        ))}
        <DarkModeRow />
        <SessionFooter />
      </div>
    </nav>
  );
}
