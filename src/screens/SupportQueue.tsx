import { useNavigate } from 'react-router-dom';
import { Card } from '../components/Card';
import { Badge, type BadgeTone } from '../components/Badge';
import { Button } from '../components/Button';
import { AppShell } from '../components/shells/AppShell';

/**
 * Support Queue — support ticket list / triage queue.
 * (app-shell + filter toolbar + dense ticket table + "Friction Points" rail).
 * Uses the shared component library.
 */

// --- Types & data (would come from your API layer) ------------------------

type Priority = 'Urgent' | 'High' | 'Medium' | 'Low';
type TicketStatus = 'Open' | 'In progress' | 'Resolved';

interface Ticket {
  id: string;
  subject: string;
  requester: string;
  supplier: string;
  priority: Priority;
  status: TicketStatus;
  slaBreach?: boolean;
  age: string;
  raised: string;
}

interface FrictionPoint {
  section: string;
  count: string;
  tone: 'primary' | 'amber';
  reasons: string[];
}

const PRIORITY_TONE: Record<Priority, BadgeTone> = {
  Urgent: 'error',
  High: 'error',
  Medium: 'warning',
  Low: 'neutral',
};

const STATUS_TONE: Record<TicketStatus, BadgeTone> = {
  Open: 'warning',
  'In progress': 'info',
  Resolved: 'success',
};

const TICKETS: Ticket[] = [
  {
    id: 'TKT-8992',
    subject: 'Banking Details Update',
    requester: 'Jane Doe',
    supplier: 'Acme Corp',
    priority: 'Urgent',
    status: 'Open',
    slaBreach: true,
    age: '5d',
    raised: 'Oct 24',
  },
  {
    id: 'TKT-8987',
    subject: 'Compliance doc upload error',
    requester: 'Marcus Reid',
    supplier: 'Globex Infrastructure',
    priority: 'High',
    status: 'Open',
    age: '3d',
    raised: 'Oct 22',
  },
  {
    id: 'TKT-8981',
    subject: 'GST / PAN mismatch on Tax Details',
    requester: 'Priya Nair',
    supplier: 'Stellar Solutions',
    priority: 'Medium',
    status: 'In progress',
    age: '2d',
    raised: 'Oct 21',
  },
  {
    id: 'TKT-8975',
    subject: 'Certificate format not accepted',
    requester: 'Liam Chen',
    supplier: 'Contoso Heavy Industries',
    priority: 'Medium',
    status: 'In progress',
    age: '1d',
    raised: 'Oct 20',
  },
  {
    id: 'TKT-8968',
    subject: 'PAN missing from profile',
    requester: 'Sofia Alvarez',
    supplier: 'Northwind Foods',
    priority: 'Low',
    status: 'Resolved',
    age: '6d',
    raised: 'Oct 18',
  },
];

const FILTERS = ['All', 'Open', 'SLA Breach', 'Resolved'] as const;
const ACTIVE_FILTER: (typeof FILTERS)[number] = 'Open';

const COLUMNS = ['Ticket', 'Subject', 'Requester', 'Priority', 'Status', 'Age', 'Raised'];

const FRICTION_POINTS: FrictionPoint[] = [
  {
    section: 'Compliance Docs',
    count: '42 tickets',
    tone: 'primary',
    reasons: ['Upload error ×28', 'Format unsure ×14'],
  },
  {
    section: 'Tax Details',
    count: '18 tickets',
    tone: 'amber',
    reasons: ['GST/PAN mismatch ×15', 'PAN missing ×3'],
  },
];

// --- Regions --------------------------------------------------------------

function FilterToolbar() {
  return (
    <div className="flex flex-wrap gap-2">
      {FILTERS.map((filter) => (
        <Button
          key={filter}
          size="sm"
          variant={filter === ACTIVE_FILTER ? 'primary' : 'secondary'}
        >
          {filter}
        </Button>
      ))}
    </div>
  );
}

function TicketsTable() {
  const navigate = useNavigate();
  return (
    <Card as="section">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[860px]">
          <thead>
            <tr className="border-b border-border-hairline bg-surface-container-lowest">
              {COLUMNS.map((h) => (
                <th
                  key={h}
                  className={`px-6 py-3 text-metadata text-text-faint uppercase font-semibold ${
                    h === 'Age' || h === 'Raised' ? 'text-right' : ''
                  }`}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="text-body-base text-on-surface">
            {TICKETS.map((ticket) => (
              <tr
                key={ticket.id}
                onClick={() => navigate('/record-compliance')}
                className="border-b border-border-hairline last:border-0 hover:bg-surface-container-lowest transition-colors cursor-pointer"
              >
                <td className="px-6 py-3 align-middle tabular-nums text-tabular-mono text-primary hover:underline">
                  {ticket.id}
                </td>
                <td className="px-6 py-3 align-middle">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-on-surface">{ticket.subject}</span>
                    {ticket.slaBreach && (
                      <Badge tone="error" icon="warning">
                        SLA Breach
                      </Badge>
                    )}
                  </div>
                </td>
                <td className="px-6 py-3 align-middle">
                  <div className="text-on-surface">{ticket.requester}</div>
                  <div className="text-metadata text-text-faint">{ticket.supplier}</div>
                </td>
                <td className="px-6 py-3 align-middle">
                  <Badge tone={PRIORITY_TONE[ticket.priority]}>{ticket.priority}</Badge>
                </td>
                <td className="px-6 py-3 align-middle">
                  <Badge tone={STATUS_TONE[ticket.status]}>{ticket.status}</Badge>
                </td>
                <td className="px-6 py-3 align-middle text-right tabular-nums text-tabular-mono">
                  {ticket.age}
                </td>
                <td className="px-6 py-3 align-middle text-right tabular-nums text-tabular-mono text-text-faint">
                  {ticket.raised}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function FrictionPointsCard() {
  const countColor: Record<FrictionPoint['tone'], string> = {
    primary: 'text-primary',
    amber: 'text-status-amber',
  };
  return (
    <Card as="section" className="p-6">
      <h3 className="text-headline-md text-on-surface mb-2">Friction Points</h3>
      <p className="text-metadata text-text-faint mb-6 border-b border-border-hairline pb-4">
        A section generating a disproportionate share of tickets is a badly worded section, not a set of
        suppliers who cannot read.
      </p>
      <ul className="flex flex-col gap-4">
        {FRICTION_POINTS.map((point) => (
          <li key={point.section} className="flex flex-col gap-1">
            <div className="flex justify-between items-baseline">
              <span className="text-body-base font-semibold text-on-surface">{point.section}</span>
              <span className={`tabular-nums text-tabular-mono font-bold ${countColor[point.tone]}`}>
                {point.count}
              </span>
            </div>
            <div className="flex flex-wrap gap-2 text-metadata text-text-faint">
              {point.reasons.map((reason, i) => (
                <span key={reason} className="flex items-center gap-2">
                  {i > 0 && <span aria-hidden>•</span>}
                  {reason}
                </span>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

// --- Screen ---------------------------------------------------------------

export default function SupportQueue() {
  return (
    <AppShell activeNav="Support">
      <div className="flex-1 p-margin-mobile md:p-margin-desktop w-full max-w-7xl mx-auto grid grid-cols-12 gap-gutter">
        <div className="col-span-12 xl:col-span-8 flex flex-col gap-gutter">
          <header className="flex items-baseline gap-4 flex-wrap">
            <h1 className="text-display-h1-mobile md:text-display-h1 text-on-surface">Support</h1>
            <span className="text-mono-eyebrow text-text-faint uppercase tracking-wider">12 open</span>
          </header>

          <FilterToolbar />

          <TicketsTable />
        </div>

        <div className="col-span-12 xl:col-span-4 flex flex-col gap-gutter">
          <FrictionPointsCard />
        </div>
      </div>
    </AppShell>
  );
}
