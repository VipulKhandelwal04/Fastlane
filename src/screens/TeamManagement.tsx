import { useState } from 'react';
import { Icon } from '../components/Icon';
import { Card } from '../components/Card';
import { Badge, type BadgeTone } from '../components/Badge';
import { Button } from '../components/Button';
import { TextField } from '../components/TextField';
import { SelectField } from '../components/SelectField';
import { PortalShell } from '../components/shells/PortalShell';

/**
 * Team Management — the supplier's own team roster + invite control, on the
 * supplier portal. Lets a supplier add colleagues so different people can
 * complete different parts of onboarding.
 * (portal-shell + member table + add-colleague form). Uses the shared component library.
 */

// --- Types & data (would come from your API layer) ------------------------

type TeamRole = 'signatory' | 'member';
type MemberStatus = 'Active' | 'Pending';

interface TeamMember {
  name: string;
  email: string;
  initials: string;
  role: TeamRole;
  status: MemberStatus;
  added: string;
}

interface RoleOption {
  value: TeamRole;
  label: string;
}

const ROLE_TONE: Record<TeamRole, BadgeTone> = {
  signatory: 'info',
  member: 'neutral',
};

const STATUS_TONE: Record<MemberStatus, BadgeTone> = {
  Active: 'success',
  Pending: 'warning',
};

const MEMBERS: TeamMember[] = [
  {
    name: 'Jane Doe',
    email: 'jane.doe@example.com',
    initials: 'JD',
    role: 'signatory',
    status: 'Active',
    added: 'Mar 12, 2024',
  },
  {
    name: 'John Smith',
    email: 'john.smith@example.com',
    initials: 'JS',
    role: 'member',
    status: 'Pending',
    added: 'Mar 14, 2024',
  },
];

const ROLE_OPTIONS: RoleOption[] = [
  { value: 'member', label: 'Contribute to the form — view and edit, but cannot submit' },
  { value: 'signatory', label: 'Authorised signatory — full access, can submit' },
];

// --- Regions --------------------------------------------------------------

function TeamMembersCard() {
  return (
    <Card as="section">
      <div className="px-6 py-4 border-b border-border-hairline bg-background">
        <h2 className="text-headline-md text-on-surface">Current team</h2>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-border-hairline bg-surface-container-lowest">
              {['Name', 'Email', 'Role', 'Status'].map((h) => (
                <th key={h} className="px-6 py-3 text-metadata text-text-faint uppercase font-semibold">
                  {h}
                </th>
              ))}
              <th className="px-6 py-3 text-metadata text-text-faint uppercase font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="text-body-base text-on-surface">
            {MEMBERS.map((member) => (
              <tr
                key={member.email}
                className="group border-b border-border-hairline last:border-0 hover:bg-surface-container-lowest transition-colors"
              >
                <td className="px-6 py-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-surface-container-high flex items-center justify-center text-secondary font-semibold flex-shrink-0">
                      {member.initials}
                    </div>
                    <div>
                      <p className="text-body-base text-text-near-black font-semibold">{member.name}</p>
                      <p className="text-metadata text-secondary tabular-nums">Added {member.added}</p>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-3 text-on-surface-variant">{member.email}</td>
                <td className="px-6 py-3">
                  <Badge tone={ROLE_TONE[member.role]}>{member.role}</Badge>
                </td>
                <td className="px-6 py-3">
                  <Badge tone={STATUS_TONE[member.status]}>
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        member.status === 'Active' ? 'bg-status-green' : 'bg-status-amber'
                      }`}
                    />
                    {member.status}
                  </Badge>
                </td>
                <td className="px-6 py-3 text-right">
                  <button
                    className="text-secondary opacity-0 group-hover:opacity-100 transition-opacity hover:text-error"
                    aria-label={`Remove ${member.name}`}
                  >
                    <Icon name="delete" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function InviteMemberCard() {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<TeamRole>('member');

  return (
    <Card as="section">
      <div className="px-6 py-4 border-b border-border-hairline bg-background">
        <h2 className="text-headline-md text-on-surface">Add a colleague</h2>
      </div>
      <form className="p-6 flex flex-col gap-6" onSubmit={(e) => e.preventDefault()}>
        <div className="md:w-2/3">
          <TextField
            label="Email address"
            type="email"
            placeholder="colleague@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="md:w-2/3">
          <SelectField
            label="Role"
            options={ROLE_OPTIONS}
            value={role}
            onChange={(e) => setRole(e.target.value as TeamRole)}
          />
        </div>
        <div className="pt-2 flex justify-end">
          <Button type="submit" icon="add">
            Add them
          </Button>
        </div>
      </form>
    </Card>
  );
}

// --- Screen ---------------------------------------------------------------

export default function TeamManagement() {
  return (
    <PortalShell activeNav="Team">
      <div className="space-y-gutter max-w-4xl mx-auto w-full">
        <header>
          <h1 className="text-display-h1-mobile md:text-display-h1 text-text-near-black mb-2">Your team</h1>
          <p className="text-body-base text-secondary">Different people can complete different parts.</p>
        </header>

        <TeamMembersCard />
        <InviteMemberCard />
      </div>
    </PortalShell>
  );
}
