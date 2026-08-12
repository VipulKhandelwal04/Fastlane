import { Link } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { Card } from '../components/Card';
import { Badge, type BadgeTone } from '../components/Badge';
import { Button } from '../components/Button';
import { TextField } from '../components/TextField';
import { AppShell } from '../components/shells/AppShell';
import { SUPPLIER_ACCOUNTS } from '../data/supplier';
import { INVITATION } from '../data/invitation';

/**
 * Invitations Management — internal staff view for managing sent supplier invitations.
 * (app-shell + summary stat tiles + invitations table). Uses the shared component library.
 *
 * This list stays in sync with the Suppliers Directory: every `Used` invitation is a
 * company that appears there (its email/record pulled from SUPPLIER_ACCOUNTS so they
 * can't drift), while `Live`/`Expired` invitations are the ones that correctly have no
 * supplier record yet. Acme is the same pending invite a supplier sees at /invitation.
 */

/** Pull the canonical supplier account by id so invitee emails/records mirror the directory. */
const acct = (id: string) => SUPPLIER_ACCOUNTS.find((a) => a.id === id)!;

// --- Types & data (would come from your API layer) ------------------------

type InvitationState = 'Live' | 'Used' | 'Expired' | 'Superseded';

interface StatTile {
  label: string;
  value: string;
  caption: string;
  icon: string;
  keyline: string; // full static class so Tailwind JIT keeps it
  iconColor: string;
}

interface Invitation {
  ref: string;
  sentTo: string;
  purpose: string;
  state: InvitationState;
  sentAt: string;
  relative: string;
  relativeTone: string; // per-row: not derivable from state alone
}

const STATE_TONE: Record<InvitationState, { tone: BadgeTone; icon: string }> = {
  Live: { tone: 'warning', icon: 'schedule' },
  Used: { tone: 'success', icon: 'check' },
  Expired: { tone: 'error', icon: 'close' },
  Superseded: { tone: 'neutral', icon: 'sync' },
};

const STAT_TILES: StatTile[] = [
  {
    label: 'Live',
    value: '12',
    caption: 'Waiting on the supplier.',
    icon: 'pending',
    keyline: 'bg-status-amber',
    iconColor: 'text-status-amber',
  },
  {
    label: 'Expired unused',
    value: '3',
    caption: 'Lapsed without a response — candidates to re-invite.',
    icon: 'error',
    keyline: 'bg-status-red',
    iconColor: 'text-status-red',
  },
  {
    label: 'Exercised',
    value: '231',
    caption: 'Accepted and onboarded to a supplier record.',
    icon: 'check_circle',
    keyline: 'bg-status-green',
    iconColor: 'text-status-green',
  },
];

const INVITATIONS: Invitation[] = [
  // Live — Acme is still deciding; correctly has no supplier record yet.
  {
    ref: INVITATION.reference, // INV-2024-8992
    sentTo: INVITATION.email,
    purpose: 'Supplier onboarding',
    state: 'Live',
    sentAt: 'Oct 25, 2024 · 14:00',
    relative: 'in 3 days',
    relativeTone: 'text-status-amber',
  },
  // Used — each maps to a live row in the Suppliers Directory.
  {
    ref: 'INV-2024-8841',
    sentTo: acct('globetrek').email,
    purpose: 'Supplier onboarding',
    state: 'Used',
    sentAt: 'Nov 04, 2024 · 10:00',
    relative: 'exercised',
    relativeTone: 'text-text-faint',
  },
  {
    ref: 'INV-2024-8924',
    sentTo: acct('contoso').email,
    purpose: 'Supplier onboarding',
    state: 'Used',
    sentAt: 'Oct 27, 2024 · 09:30',
    relative: 'exercised',
    relativeTone: 'text-text-faint',
  },
  {
    ref: 'INV-2024-8815',
    sentTo: acct('technova').email,
    purpose: 'Supplier onboarding',
    state: 'Used',
    sentAt: 'Oct 18, 2024 · 11:20',
    relative: 'exercised',
    relativeTone: 'text-text-faint',
  },
  // Expired — Orbit's link lapsed unused; correctly absent from the directory.
  {
    ref: acct('orbit').applicationRef, // INV-2024-8994
    sentTo: acct('orbit').email,
    purpose: 'Supplier onboarding',
    state: 'Expired',
    sentAt: 'Oct 27, 2024 · 17:00',
    relative: 'expired',
    relativeTone: 'text-status-red',
  },
];

// --- Regions --------------------------------------------------------------

function StatTileCard({ tile }: { tile: StatTile }) {
  // Card is relative + overflow-hidden; its `accent` keyline is a fixed
  // primary color, so we render our own colored keyline for amber/red/green.
  return (
    <Card className="p-6">
      <div className={`absolute top-0 left-0 w-1 h-full ${tile.keyline}`} />
      <div className="flex justify-between items-start mb-4">
        <h3 className="text-headline-md text-on-surface">{tile.label}</h3>
        <Icon name={tile.icon} fill className={tile.iconColor} />
      </div>
      <div className="text-display-h1 text-text-near-black mb-2">{tile.value}</div>
      <p className="text-metadata text-on-surface-variant">{tile.caption}</p>
    </Card>
  );
}

function InvitationsTableCard() {
  return (
    <Card as="section">
      <div className="p-6 border-b border-border-hairline bg-surface-bright flex flex-col gap-4 sm:flex-row sm:justify-between sm:items-end">
        <h2 className="text-headline-md text-on-surface">All invitations</h2>
        <div className="w-full sm:w-64">
          <TextField
            label="Search invitations"
            placeholder="Search invitations... (⌘K)"
            trailing={<Icon name="search" className="text-[18px] text-text-faint" />}
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-border-hairline bg-surface-container-low">
              {['Record', 'Sent to', 'Purpose', 'State'].map((h) => (
                <th key={h} className="py-3 px-6 text-mono-eyebrow text-text-faint uppercase font-semibold">
                  {h}
                </th>
              ))}
              <th className="py-3 px-6 text-mono-eyebrow text-text-faint uppercase font-semibold text-right">
                Expires
              </th>
            </tr>
          </thead>
          <tbody className="text-body-base text-on-surface">
            {INVITATIONS.map((inv) => (
              <tr
                key={inv.ref}
                className="border-b border-border-hairline last:border-0 hover:bg-surface-container-low transition-colors"
              >
                <td className="py-3 px-6 tabular-nums text-tabular-mono">
                  <Link className="text-primary-container hover:underline" to={`/invitation-detail/${inv.ref}`}>
                    {inv.ref}
                  </Link>
                </td>
                <td className="py-3 px-6">{inv.sentTo}</td>
                <td className="py-3 px-6 text-on-surface-variant">{inv.purpose}</td>
                <td className="py-3 px-6">
                  <Badge tone={STATE_TONE[inv.state].tone} icon={STATE_TONE[inv.state].icon}>
                    {inv.state}
                  </Badge>
                </td>
                <td className="py-3 px-6 tabular-nums text-tabular-mono text-right text-on-surface-variant">
                  {inv.sentAt}
                  <br />
                  <span className={`text-metadata ${inv.relativeTone}`}>{inv.relative}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bg-surface-bright p-4 border-t border-border-hairline">
        <p className="text-metadata text-on-surface-variant flex items-center gap-2">
          <Icon name="info" className="text-[16px]" />
          Links are not shown. An invitation link is a bearer credential and should be treated securely.
        </p>
      </div>
    </Card>
  );
}

// --- Screen ---------------------------------------------------------------

export default function InvitationsManagement() {
  return (
    <AppShell activeNav="Suppliers">
      <div className="flex-grow p-margin-mobile md:p-margin-desktop space-y-8 max-w-7xl mx-auto w-full">
        <header className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div>
            <h1 className="text-display-h1-mobile md:text-display-h1 text-text-near-black">Invitations</h1>
            <p className="text-body-base text-on-surface-variant mt-2">
              Manage access and onboarding credentials for suppliers.
            </p>
          </div>
          <Button variant="primary" icon="send">
            Send invitation
          </Button>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter">
          {STAT_TILES.map((tile) => (
            <StatTileCard key={tile.label} tile={tile} />
          ))}
        </div>

        <InvitationsTableCard />
      </div>
    </AppShell>
  );
}
