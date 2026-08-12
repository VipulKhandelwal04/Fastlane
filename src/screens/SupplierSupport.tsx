import { useNavigate } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { Badge, type BadgeTone } from '../components/Badge';
import { PortalShell } from '../components/shells/PortalShell';
import { useSupplier } from '../data/supplier';
import { useSupportTickets, type SupportTicket, type TicketStatus, type TicketPriority } from '../data/supportTickets';

/**
 * Supplier Support — the signed-in vendor's support tickets. Reached from the
 * "Support" link in the portal top bar. Lists every ticket the vendor has raised
 * (seeded history + anything they raise here or via a rate-card revision), with a
 * "Raise ticket" action top-right. Works for any vendor: it keys tickets off the
 * signed-in supplier's application ref (falling back to the generic applicant ref
 * when no one is signed in, so the screen never dead-ends).
 */

const STATUS_META: Record<TicketStatus, { tone: BadgeTone; label: string; icon: string }> = {
  open: { tone: 'warning', label: 'Open', icon: 'schedule' },
  in_progress: { tone: 'info', label: 'In progress', icon: 'sync' },
  resolved: { tone: 'success', label: 'Resolved', icon: 'check_circle' },
};

const PRIORITY_LABEL: Record<TicketPriority, string> = {
  low: 'Low priority',
  medium: 'Medium priority',
  high: 'High priority',
};

function TicketCard({ ticket }: { ticket: SupportTicket }) {
  const status = STATUS_META[ticket.status];
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className="text-metadata text-text-faint tabular-nums">{ticket.id}</span>
            <Badge tone={status.tone} icon={status.icon}>
              {status.label}
            </Badge>
          </div>
          <h3 className="text-headline-md text-text-near-black">{ticket.subject}</h3>
        </div>
        <span className="text-metadata text-text-faint whitespace-nowrap">{ticket.createdAt}</span>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-metadata text-on-surface-variant">
        <span className="flex items-center gap-1">
          <Icon name="label" className="text-[16px] text-text-faint" />
          {ticket.category}
        </span>
        <span className="flex items-center gap-1">
          <Icon name="groups" className="text-[16px] text-text-faint" />
          {ticket.team}
        </span>
        <span className="flex items-center gap-1">
          <Icon name="flag" className="text-[16px] text-text-faint" />
          {PRIORITY_LABEL[ticket.priority]}
        </span>
      </div>

      <p className="mt-3 pt-3 border-t border-border-hairline text-body-base text-on-surface-variant flex items-start gap-2">
        <Icon name="chat" className="text-[16px] text-text-faint mt-0.5 shrink-0" />
        {ticket.lastUpdate}
      </p>
    </Card>
  );
}

export default function SupplierSupport() {
  const navigate = useNavigate();
  const { supplier } = useSupplier();
  const { ticketsFor } = useSupportTickets();

  const ref = supplier?.applicationRef ?? 'APP-2024-08999';
  const company = supplier?.company ?? 'Your company';
  const tickets = ticketsFor(ref);

  return (
    <PortalShell activeNav="Support">
      <div className="flex flex-col gap-8">
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-display-h1-mobile md:text-display-h1 text-text-near-black">Support</h1>
            <p className="text-body-base text-secondary mt-1">
              {company} · {tickets.length} {tickets.length === 1 ? 'ticket' : 'tickets'}
            </p>
          </div>
          <Button variant="primary" icon="add" onClick={() => navigate('/raise-support-ticket')}>
            Raise ticket
          </Button>
        </header>

        {tickets.length === 0 ? (
          <Card className="p-10 flex flex-col items-center text-center gap-4">
            <div className="w-16 h-16 rounded-full bg-surface-container-low flex items-center justify-center">
              <Icon name="support_agent" className="text-text-faint text-4xl" />
            </div>
            <div>
              <h2 className="text-headline-md text-text-near-black mb-1">No tickets yet</h2>
              <p className="text-body-base text-secondary max-w-md">
                When you raise a question with the Northwind team, it will appear here so you can track its status.
              </p>
            </div>
            <Button variant="primary" icon="add" onClick={() => navigate('/raise-support-ticket')}>
              Raise your first ticket
            </Button>
          </Card>
        ) : (
          <div className="flex flex-col gap-4">
            {tickets.map((t) => (
              <TicketCard key={t.id} ticket={t} />
            ))}
          </div>
        )}
      </div>
    </PortalShell>
  );
}
