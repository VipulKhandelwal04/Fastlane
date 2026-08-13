import { useState } from 'react';
import { Icon } from '../components/Icon';
import { Card } from '../components/Card';
import { Badge, type BadgeTone } from '../components/Badge';
import { Button } from '../components/Button';
import { TextField } from '../components/TextField';
import { SelectField } from '../components/SelectField';
import { AppShell } from '../components/shells/AppShell';
import { ROLE_DEFS, ROLE_ORDER } from '../data/roles';

/**
 * Users & Roles — RBAC administration. The role options and roster align with the
 * platform's actual stakeholder roles (data/roles), so granting a role here maps
 * directly to what that person can see and do.
 * (app-shell + users/roles table + "add someone" form). Uses the shared component library.
 */

// --- Types & data (would come from your API layer) ------------------------

type UserStatus = 'Active' | 'Inactive';

interface User {
  name: string;
  email: string;
  ssoOnly?: boolean;
  role: string;
  openReviews: number;
  cover: string;
  awayUntil?: string;
  coverNote?: string;
  lastSeen: string;
  status: UserStatus;
}

const STATUS_TONE: Record<UserStatus, BadgeTone> = {
  Active: 'success',
  Inactive: 'neutral',
};

const STATUS_DOT: Record<UserStatus, string> = {
  Active: 'bg-status-green',
  Inactive: 'bg-outline',
};

// Role options come straight from the platform's stakeholder roles, so an
// assignment here means exactly what that role grants everywhere else.
const ROLES = ROLE_ORDER.map((id) => ROLE_DEFS[id].label);
const COVER_OPTIONS = ['Nobody', 'Anita R.', 'Sarah J.', 'Michael C.', 'Rahul M.'];

const USERS: User[] = [
  {
    name: 'Vikram Singh',
    email: 'v.singh@northwind.com',
    ssoOnly: true,
    role: ROLE_DEFS.admin.label,
    openReviews: 0,
    cover: 'Nobody',
    lastSeen: '1h ago',
    status: 'Active',
  },
  {
    name: 'Anita Rao',
    email: 'a.rao@northwind.com',
    role: ROLE_DEFS.procurement_head.label,
    openReviews: 0,
    cover: 'Nobody',
    lastSeen: '2h ago',
    status: 'Active',
  },
  {
    name: 'Sarah Jenkins',
    email: 's.jenkins@northwind.com',
    ssoOnly: true,
    role: ROLE_DEFS.it_security.label,
    openReviews: 12,
    cover: 'Nobody',
    lastSeen: '30m ago',
    status: 'Active',
  },
  {
    name: 'Michael Chen',
    email: 'm.chen@northwind.com',
    role: ROLE_DEFS.finance.label,
    openReviews: 2,
    cover: 'Sarah J.',
    awayUntil: '2024-11-15',
    coverNote: 'Bank checks route to Sarah J. while away',
    lastSeen: '1d ago',
    status: 'Active',
  },
  {
    name: 'Rahul Menon',
    email: 'r.menon@northwind.com',
    role: ROLE_DEFS.legal.label,
    openReviews: 3,
    cover: 'Nobody',
    lastSeen: '4h ago',
    status: 'Active',
  },
  {
    name: 'Deepa Iyer',
    email: 'd.iyer@northwind.com',
    role: ROLE_DEFS.director.label,
    openReviews: 1,
    cover: 'Nobody',
    lastSeen: '1d ago',
    status: 'Active',
  },
  {
    name: 'Rohan Gupta',
    email: 'r.gupta@northwind.com',
    role: ROLE_DEFS.requestor.label,
    openReviews: 0,
    cover: 'Anita R.',
    lastSeen: '3d ago',
    status: 'Inactive',
  },
];

const TABLE_HEADERS = ['Person', 'Role', 'Open reviews', 'Cover', 'Last seen', 'Status'];

// --- Regions --------------------------------------------------------------

/** Inline <select> styled to match the shared TextField/SelectField chrome (no label). */
function InlineSelect({
  options,
  defaultValue,
  className = '',
  title,
}: {
  options: string[];
  defaultValue?: string;
  className?: string;
  title?: string;
}) {
  return (
    <select
      title={title}
      defaultValue={defaultValue}
      className={`text-body-base bg-surface-pure border border-border-hairline rounded-lg px-2.5 py-1.5 text-text-near-black transition-colors focus:outline-none focus:border-primary-container focus:ring-1 focus:ring-primary-container ${className}`}
    >
      {options.map((o) => (
        <option key={o} value={o}>
          {o}
        </option>
      ))}
    </select>
  );
}

function SuccessBanner() {
  return (
    <Card as="section" className="px-4 py-3 flex items-start gap-3">
      <Icon name="check_circle" fill className="text-status-green mt-0.5" />
      <div>
        <p className="text-body-base text-text-near-black font-medium">Account created.</p>
        <p className="text-metadata text-text-faint">
          An invitation email has been sent to j.doe@northwind.com.
        </p>
      </div>
    </Card>
  );
}

function UsersTable() {
  return (
    <Card as="section" className="overflow-x-auto">
      <table className="w-full text-left border-collapse min-w-[900px]">
        <thead>
          <tr>
            {TABLE_HEADERS.map((h, i) => (
              <th
                key={h}
                className={`px-4 py-3 border-b border-border-hairline text-metadata font-semibold text-text-faint uppercase tracking-wider ${
                  i === 2 ? 'text-right' : ''
                }`}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border-hairline">
          {USERS.map((user) => (
            <tr key={user.email} className="group hover:bg-surface-sunken/40 transition-colors">
              <td className="px-4 py-3 align-top">
                <div className="flex flex-col">
                  <span className="font-medium text-text-near-black">{user.name}</span>
                  <span className="text-metadata text-text-faint">{user.email}</span>
                  {user.ssoOnly && (
                    <span className="text-status-amber text-[10px] uppercase font-bold mt-1 tracking-wider">
                      No Password — SSO Only
                    </span>
                  )}
                </div>
              </td>
              <td className="px-4 py-3 align-top">
                <div className="flex items-start gap-2">
                  <InlineSelect options={ROLES} defaultValue={user.role} className="w-36" />
                  <button className="opacity-0 group-hover:opacity-100 focus:opacity-100 text-primary text-metadata font-medium py-1.5 transition-opacity hover:underline">
                    Save
                  </button>
                </div>
              </td>
              <td
                className={`px-4 py-3 align-top text-right tabular-nums text-tabular-mono ${
                  user.openReviews === 0 ? 'text-text-faint' : 'text-text-near-black'
                }`}
              >
                {user.openReviews}
              </td>
              <td className="px-4 py-3 align-top">
                <div className="flex flex-col gap-2">
                  <div className="flex items-start gap-2">
                    <InlineSelect options={COVER_OPTIONS} defaultValue={user.cover} className="w-32" />
                    <input
                      type="date"
                      title="Away until"
                      defaultValue={user.awayUntil}
                      className="text-body-base bg-surface-pure border border-border-hairline rounded-lg px-2.5 py-1.5 text-text-near-black w-36 transition-colors focus:outline-none focus:border-primary-container focus:ring-1 focus:ring-primary-container"
                    />
                    {user.awayUntil && (
                      <button className="opacity-0 group-hover:opacity-100 focus:opacity-100 text-primary text-metadata font-medium py-1.5 transition-opacity hover:underline">
                        Save
                      </button>
                    )}
                  </div>
                  {user.coverNote && (
                    <span className="text-metadata text-text-faint">{user.coverNote}</span>
                  )}
                </div>
              </td>
              <td className="px-4 py-3 align-top text-body-base text-text-faint">{user.lastSeen}</td>
              <td className="px-4 py-3 align-top">
                <div className="flex flex-col items-start gap-2">
                  <Badge tone={STATUS_TONE[user.status]}>
                    <span className={`w-1.5 h-1.5 rounded-full ${STATUS_DOT[user.status]}`} />
                    {user.status}
                  </Badge>
                  {user.status === 'Active' ? (
                    <button className="text-status-red text-metadata font-medium hover:underline">
                      Deactivate
                    </button>
                  ) : (
                    <button className="text-primary text-metadata font-medium hover:underline">
                      Reactivate
                    </button>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}

function AddSomeoneForm() {
  return (
    <div>
      <h2 className="text-headline-md text-text-near-black mb-4">Add someone</h2>
      <Card as="section" className="p-6 w-full max-w-max-width-form">
        <form className="space-y-5" onSubmit={(e) => e.preventDefault()}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <TextField label="Name" type="text" placeholder="e.g. Jane Doe" />
            <TextField label="Work email" type="email" placeholder="jane@company.com" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <SelectField
              label="Role"
              options={ROLES.map((r) => ({ value: r, label: r }))}
              defaultValue={ROLE_DEFS.requestor.label}
            />
            <TextField label="Initial password" type="password" hint="Min 8 chars" />
          </div>
          <div className="pt-2 flex justify-end">
            <Button variant="primary" type="submit">
              Create account
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

// --- Screen ---------------------------------------------------------------

export default function UsersRoles() {
  const [userCount] = useState(USERS.length ? 24 : 0);

  return (
    <AppShell activeNav="Settings">
      <div className="flex-grow p-margin-mobile md:p-margin-desktop space-y-gutter max-w-[1400px] mx-auto w-full">
        <SuccessBanner />

        <header className="flex flex-col gap-2 pt-2">
          <div className="flex items-baseline gap-3">
            <h1 className="text-display-h1-mobile md:text-display-h1 text-text-near-black">Users &amp; roles</h1>
            <span className="text-headline-md font-normal text-text-faint">{userCount}</span>
          </div>
          <p className="text-body-base text-on-surface-variant max-w-3xl">
            Granting a role grants access. Every change here takes effect on the person's next request.
          </p>
        </header>

        <UsersTable />

        <AddSomeoneForm />

        <div className="pt-2 pb-8">
          <p className="text-metadata text-text-faint flex items-center gap-2">
            <Icon name="info" className="text-[16px]" />
            The last active super administrator cannot be demoted or deactivated to prevent system lockouts.
          </p>
        </div>
      </div>
    </AppShell>
  );
}
