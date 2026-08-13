import { useState } from 'react';
import { Icon } from '../components/Icon';
import { Card } from '../components/Card';
import { Badge, type BadgeTone } from '../components/Badge';
import { Button } from '../components/Button';
import { AppShell } from '../components/shells/AppShell';

/**
 * Support Centre — supplier support hub / ticket threads.
 * (app-shell + ticket cards with message threads + per-thread reply composer).
 * Uses the shared component library.
 */

// --- Types & data (would come from your API layer) ------------------------

type TicketStatus = 'Answered' | 'With us';
type MessageAuthor = 'you' | 'northwind';

interface TicketMessage {
  author: MessageAuthor;
  meta: string;
  body: string;
}

interface Ticket {
  id: string;
  status: TicketStatus;
  category: string;
  title: string;
  date: string;
  messages: TicketMessage[];
}

const STATUS_META: Record<TicketStatus, { tone: BadgeTone; icon: string }> = {
  Answered: { tone: 'success', icon: 'check_circle' },
  'With us': { tone: 'warning', icon: 'pending' },
};

const TICKETS: Ticket[] = [
  {
    id: 'DOC-2024-089',
    status: 'Answered',
    category: 'Documents & Verification',
    title: 'GST certificate verification status',
    date: 'Oct 24, 2024',
    messages: [
      {
        author: 'you',
        meta: 'You • Oct 24, 10:15 AM',
        body: "Hello, I uploaded my GST certificate last week but it still shows as 'Pending Verification'. Could you check if there are any issues with the document?",
      },
      {
        author: 'northwind',
        meta: 'Northwind • Oct 24, 2:30 PM',
        body: "Hi there, apologies for the delay. We had a slight backlog in review. I've checked your GST certificate and everything looks good. It has been verified and your IT/Security step is now complete — no further action is needed.",
      },
    ],
  },
  {
    id: 'ISO-14001',
    status: 'With us',
    category: 'IT/Security',
    title: 'Updated Environmental Certification',
    date: 'Oct 26, 2024',
    messages: [
      {
        author: 'you',
        meta: 'You • Oct 26, 09:00 AM',
        body: 'I have uploaded our renewed ISO 14001 certification to the Documents portal. Can you please confirm receipt and update our compliance status?',
      },
    ],
  },
];

// --- Regions --------------------------------------------------------------

function MessageBubble({ message }: { message: TicketMessage }) {
  const isYou = message.author === 'you';
  return (
    <div className={`flex flex-col gap-1 w-11/12 max-w-2xl ${isYou ? '' : 'self-end items-end'}`}>
      <span className={`text-metadata text-text-faint ${isYou ? 'ml-2' : 'mr-2'}`}>{message.meta}</span>
      <div
        className={
          isYou
            ? 'bg-surface-sunken p-4 rounded-lg rounded-tl-sm text-text-near-black text-body-base border border-border-hairline'
            : 'bg-secondary-fixed p-4 rounded-lg rounded-tr-sm text-on-secondary-fixed text-body-base border border-primary-fixed-dim'
        }
      >
        <p>{message.body}</p>
      </div>
    </div>
  );
}

function ReplyComposer() {
  const [draft, setDraft] = useState('');
  return (
    <div className="p-4 bg-surface-bright border-t border-border-hairline flex gap-3 items-center">
      <input
        type="text"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        placeholder="Reply to this thread..."
        className="flex-grow bg-surface-pure border border-border-hairline rounded-lg px-4 py-2 text-body-base focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary-fixed-dim transition-all"
      />
      <button
        aria-label="Send reply"
        className="bg-primary-container text-on-primary p-2 rounded-lg hover:bg-primary transition-colors flex items-center justify-center"
      >
        <Icon name="send" className="text-[20px]" />
      </button>
    </div>
  );
}

function TicketCard({ ticket }: { ticket: Ticket }) {
  const status = STATUS_META[ticket.status];
  return (
    <Card as="section">
      <div className="p-6 border-b border-border-hairline bg-surface-bright flex justify-between items-start gap-4">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <Badge tone={status.tone} icon={status.icon} className="px-2.5 py-1">
              {ticket.status}
            </Badge>
            <span className="text-mono-eyebrow text-text-faint uppercase">{ticket.category}</span>
          </div>
          <h2 className="text-headline-md text-text-near-black">{ticket.title}</h2>
        </div>
        <span className="text-tabular-mono text-text-faint tabular-nums whitespace-nowrap">{ticket.date}</span>
      </div>

      <div className="p-6 flex flex-col gap-6">
        {ticket.messages.map((message, i) => (
          <MessageBubble key={i} message={message} />
        ))}
      </div>

      <ReplyComposer />
    </Card>
  );
}

// --- Screen ---------------------------------------------------------------

export default function SupportCentre() {
  return (
    <AppShell activeNav="Support">
      <div className="flex-grow p-margin-mobile md:p-margin-desktop space-y-gutter max-w-4xl mx-auto w-full">
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border-hairline pb-4">
          <div>
            <h1 className="text-display-h1-mobile md:text-display-h1 text-text-near-black">Your questions</h1>
            <p className="text-body-base text-text-faint mt-2">Manage your support tickets and communications.</p>
          </div>
          <Button variant="secondary" icon="add">
            New Ticket
          </Button>
        </header>

        <div className="flex flex-col gap-6">
          {TICKETS.map((ticket) => (
            <TicketCard key={ticket.id} ticket={ticket} />
          ))}
        </div>
      </div>
    </AppShell>
  );
}
