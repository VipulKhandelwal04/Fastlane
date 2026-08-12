import { Link } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { Card } from '../components/Card';
import { Badge, type BadgeTone } from '../components/Badge';
import { Button } from '../components/Button';
import { TextField } from '../components/TextField';
import { AppShell } from '../components/shells/AppShell';
import { SUPPLIER_ACCOUNTS, invitationRef, type SupplierAccount, type SupplierState } from '../data/supplier';
import { INVITATION } from '../data/invitation';

/**
 * Invitations Management — internal staff view for managing sent supplier invitations.
 * (app-shell + summary stat tiles + invitations table). Uses the shared component library.
 *
 * The table is DERIVED from the same SUPPLIER_ACCOUNTS roster the supplier sign-in
 * lists (plus Acme, the one pending invite), so the two can't show different vendors:
 * every account maps to exactly one invitation whose state mirrors its onboarding
 * lifecycle. Ref/email come straight from the account, so they never drift.
 */

// --- Types & data (would come from your API layer) ------------------------

type InvitationState = 'Live' | 'Used' | 'Expired' | 'Superseded' | 'Declined';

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
  Declined: { tone: 'neutral', icon: 'cancel' },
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
    caption: 'Accepted the invite and started onboarding.',
    icon: 'check_circle',
    keyline: 'bg-status-green',
    iconColor: 'text-status-green',
  },
];

/** Every account came from an invitation — map its onboarding state to the invitation's. */
const LIST_STATE: Record<SupplierState, InvitationState> = {
  in_review: 'Used',
  action_needed: 'Used',
  approved: 'Used',
  onboarding: 'Used', // link consumed, onboarding still in progress
  expired: 'Expired',
  declined: 'Declined',
};

/** The "Expires" cell — only Live/Expired have a meaningful expiry; Used shows when it
 *  was exercised, and onboarding/declined have no date to show. */
function expiryCell(a: SupplierAccount): Pick<Invitation, 'sentAt' | 'relative' | 'relativeTone'> {
  switch (a.state) {
    case 'in_review':
    case 'action_needed':
    case 'approved':
      return { sentAt: a.submittedOn, relative: 'exercised', relativeTone: 'text-text-faint' };
    case 'onboarding':
      return { sentAt: '—', relative: 'in progress', relativeTone: 'text-text-faint' };
    case 'expired':
      return { sentAt: 'Oct 27, 2024 · 17:00', relative: 'expired', relativeTone: 'text-status-red' };
    case 'declined':
      return { sentAt: '—', relative: 'declined', relativeTone: 'text-text-faint' };
  }
}

const STATE_ORDER: Record<InvitationState, number> = {
  Live: 0,
  Used: 1,
  Expired: 2,
  Declined: 3,
  Superseded: 4,
};

// Acme — the one live, not-yet-accepted invite (mirrors /invitation).
const ACME_INVITE: Invitation = {
  ref: INVITATION.reference,
  sentTo: INVITATION.email,
  purpose: 'Supplier onboarding',
  state: 'Live',
  sentAt: 'Oct 25, 2024 · 14:00',
  relative: 'in 3 days',
  relativeTone: 'text-status-amber',
};

// Derived from the account roster (+ Acme's pending invite) so it always lists the
// same vendors as the supplier sign-in. Grouped by state, otherwise roster order.
const INVITATIONS: Invitation[] = [
  ACME_INVITE,
  ...SUPPLIER_ACCOUNTS.map(
    (a): Invitation => ({
      ref: invitationRef(a),
      sentTo: a.email,
      purpose: 'Supplier onboarding',
      state: LIST_STATE[a.state],
      ...expiryCell(a),
    }),
  ),
].sort((x, y) => STATE_ORDER[x.state] - STATE_ORDER[y.state]);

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
