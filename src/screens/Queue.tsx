import { useNavigate } from 'react-router-dom';
import { Card } from '../components/Card';
import { Badge, type BadgeTone } from '../components/Badge';
import { AppShell } from '../components/shells/AppShell';
import { useRole, ROLE_DEFS } from '../data/roles';
import { queueForRole, TRACK_ORDER, type TrackLabel, type TrackState } from '../data/records';

/**
 * Queue — the signed-in role's actionable records, in one table.
 * Previously 3 hardcoded rows (Acme Corp Logistics, Stellar Solutions,
 * Globex Infrastructure) unconnected to any real record, plus a "Scoped to
 * Operations Lead" label that never actually scoped anything. Now shares
 * `queueForRole()` with Reviewer Panel (src/data/records.ts), so this
 * screen and that one can't disagree about how many records a role has to
 * act on.
 */

// --- Types ------------------------------------------------------------

interface QueueRow {
  ref: string;
  vendor: string;
  category: string;
  track: TrackLabel | null;
  state: TrackState;
  raisedOn: string;
}

const TRACK_STATE_TONE: Record<TrackState, BadgeTone> = {
  approved: 'success',
  in_review: 'info',
  pending: 'neutral',
  stalled: 'error',
};
const TRACK_STATE_LABEL: Record<TrackState, string> = {
  approved: 'Approved',
  in_review: 'In review',
  pending: 'Not started',
  stalled: 'SLA breached',
};

const COLUMNS = ['Ref', 'Vendor / Category', 'Track', 'State', 'Raised'];

// --- Regions --------------------------------------------------------------

function QueueTable({ rows }: { rows: QueueRow[] }) {
  const navigate = useNavigate();
  return (
    <Card as="section">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[720px]">
          <thead>
            <tr className="border-b border-border-hairline bg-surface-container-lowest">
              {COLUMNS.map((h) => (
                <th key={h} className="px-4 py-3 text-metadata text-text-faint uppercase font-semibold">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="text-body-base text-on-surface">
            {rows.map((row) => (
              <tr
                key={row.ref}
                onClick={() => navigate(`/record-compliance/${row.ref}`)}
                className="border-b border-border-hairline last:border-0 hover:bg-surface-sunken transition-colors cursor-pointer"
              >
                <td className="px-4 py-3 align-middle tabular-nums text-tabular-mono text-primary hover:underline">
                  {row.ref}
                </td>
                <td className="px-4 py-3 align-middle">
                  <div className="font-medium text-on-surface">{row.vendor}</div>
                  <div className="text-metadata text-text-faint">{row.category}</div>
                </td>
                <td className="px-4 py-3 align-middle">{row.track ?? '—'}</td>
                <td className="px-4 py-3 align-middle">
                  <Badge tone={TRACK_STATE_TONE[row.state]}>{TRACK_STATE_LABEL[row.state]}</Badge>
                </td>
                <td className="px-4 py-3 align-middle tabular-nums text-tabular-mono text-text-faint">{row.raisedOn}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

// --- Screen ---------------------------------------------------------------

export default function Queue() {
  const { role } = useRole();
  const track = ROLE_DEFS[role].track;
  const queue = queueForRole(role);

  const rows: QueueRow[] = queue.map((r) => {
    // Track-scoped roles (Finance/Legal/IT-Security) only ever see their own
    // track here — queueForRole already filtered to it. Full-oversight roles
    // (Director/Admin) see whichever track is currently blocking the record,
    // the same computation Overview's Blocked by Track card uses.
    const rowTrack = track ?? r.blocker?.team ?? TRACK_ORDER.find((t) => r.tracks[t] !== 'approved') ?? null;
    return {
      ref: r.ref,
      vendor: r.name,
      category: r.category,
      track: rowTrack,
      state: rowTrack ? r.tracks[rowTrack] : 'approved',
      raisedOn: r.raisedOn,
    };
  });

  return (
    <AppShell activeNav="Assessments">
      <div className="flex-grow p-margin-mobile md:p-margin-desktop space-y-gutter max-w-7xl mx-auto w-full">
        <header className="flex items-baseline gap-4 flex-wrap">
          <h1 className="text-display-h1-mobile md:text-display-h1 text-text-near-black">Queue</h1>
          <Badge tone="info" className="px-2.5">
            {rows.length}
          </Badge>
          <span className="text-metadata text-text-faint ml-auto">
            Scoped to {ROLE_DEFS[role].label}
            {track ? ` — ${track} track` : ' — full oversight, anything not yet approved'}.
          </span>
        </header>

        {rows.length === 0 ? (
          <Card className="p-10 flex flex-col items-center text-center gap-2">
            <p className="text-body-base text-text-near-black font-semibold">Nothing in your queue</p>
            <p className="text-metadata text-text-faint">Every record on your track is either not started yet or already approved.</p>
          </Card>
        ) : (
          <QueueTable rows={rows} />
        )}
      </div>
    </AppShell>
  );
}
