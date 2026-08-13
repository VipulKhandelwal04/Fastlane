import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { Card } from '../components/Card';
import { Badge, type BadgeTone } from '../components/Badge';
import { Button } from '../components/Button';
import { Field } from '../components/Field';
import { AiCard } from '../components/AiCard';
import { AppShell } from '../components/shells/AppShell';

/**
 * Triage — prioritized review workspace for unmatched inbound messages.
 * (app-shell + sticky matching-health rail + triage message cards with AI
 * record suggestions). Uses the shared component library.
 */

// --- Types & data (would come from your API layer) ------------------------

type TriageStatus = 'Unmatched' | 'Needs Review' | 'Cleared';

interface HealthRow {
  label: string;
  value: string;
  emphasis?: boolean;
}

interface RecordSuggestion {
  title: string;
  rationale: string;
  confidence: number;
  ref: string;
}

interface TriageMessage {
  id: string;
  subject: string;
  status: TriageStatus;
  category: string;
  receivedAt: string;
  from: string;
  messageId: string;
  inReplyTo: string | null;
  auth: { label: string; pass: boolean }[];
  suggestions: RecordSuggestion[];
}

const STATUS_TONE: Record<TriageStatus, BadgeTone> = {
  Unmatched: 'error',
  'Needs Review': 'warning',
  Cleared: 'success',
};

const HEALTH_ROWS: HealthRow[] = [
  { label: 'Header chain', value: '14,203' },
  { label: 'Reply token', value: '2,410' },
  { label: 'Heuristic', value: '841' },
  { label: 'Unmatched', value: '3', emphasis: true },
];

const MESSAGES: TriageMessage[] = [
  {
    id: 'MSG-892',
    subject: 'Re: GST certificate re-upload',
    status: 'Unmatched',
    category: 'Document Query',
    receivedAt: 'Oct 24, 14:32 UTC',
    from: 'a.smith@example-supplier.com',
    messageId: '<CABxyz=892@mail.gmail.com>',
    inReplyTo: null,
    auth: [
      { label: 'DKIM', pass: true },
      { label: 'SPF', pass: true },
      { label: 'DMARC', pass: true },
    ],
    suggestions: [
      {
        title: 'Supplier Record: APP-2024-08841',
        rationale: 'Exact subject match. Sender domain matches supplier.',
        confidence: 92,
        ref: 'APP-2024-08841',
      },
    ],
  },
  {
    id: 'MSG-1044',
    subject: 'Bank account details correction — Acme Corp',
    status: 'Needs Review',
    category: 'Banking Update',
    receivedAt: 'Oct 24, 12:07 UTC',
    from: 'finance@acme-corp.com',
    messageId: '<CDl9v=8924@mail.acme-corp.com>',
    inReplyTo: '<orig-vr-8924@northwind.internal>',
    auth: [
      { label: 'DKIM', pass: true },
      { label: 'SPF', pass: true },
      { label: 'DMARC', pass: false },
    ],
    suggestions: [
      {
        title: 'Supplier Record: VR-8924',
        rationale: 'Reply token resolved. Application reference found in body.',
        confidence: 78,
        ref: 'VR-8924',
      },
    ],
  },
  {
    id: 'MSG-1190',
    subject: 'PAN refresh for Contoso Heavy Industries',
    status: 'Unmatched',
    category: 'IT/Security',
    receivedAt: 'Oct 23, 09:51 UTC',
    from: 'ap@contoso-heavy.com',
    messageId: '<9f2a=panrefresh@mail.contoso.com>',
    inReplyTo: null,
    auth: [
      { label: 'DKIM', pass: true },
      { label: 'SPF', pass: false },
      { label: 'DMARC', pass: false },
    ],
    suggestions: [
      {
        title: 'Supplier Record: SUP-8924',
        rationale: 'Legal name match in state registry. New sender domain.',
        confidence: 64,
        ref: 'SUP-8924',
      },
    ],
  },
];

// --- Regions --------------------------------------------------------------

function MatchingHealthCard() {
  return (
    <Card className="p-6">
      <h2 className="text-mono-eyebrow text-secondary uppercase mb-4">Matching Health</h2>

      <div className="mb-6 pb-6 border-b border-border-hairline">
        <div className="text-metadata text-secondary mb-1">Resolved on the header chain</div>
        <div className="flex items-baseline gap-3 flex-wrap">
          <span className="text-display-h1 text-status-green tabular-nums">98.4%</span>
          <Badge tone="success" icon="check_circle">
            Within target
          </Badge>
        </div>
      </div>

      <div className="flex flex-col gap-4">
        {HEALTH_ROWS.map((row) => (
          <div
            key={row.label}
            className={`flex justify-between items-center ${
              row.emphasis ? 'pt-4 border-t border-border-hairline' : ''
            }`}
          >
            <span
              className={
                row.emphasis
                  ? 'text-body-base font-semibold text-status-red'
                  : 'text-metadata text-secondary'
              }
            >
              {row.label}
            </span>
            <span
              className={`tabular-nums ${
                row.emphasis ? 'text-body-base font-semibold text-status-red' : 'text-text-near-black'
              }`}
            >
              {row.value}
            </span>
          </div>
        ))}
      </div>
    </Card>
  );
}

function RecordSuggestionRow({ suggestion }: { suggestion: RecordSuggestion }) {
  const navigate = useNavigate();
  return (
    <button
      onClick={() => navigate('/record-compliance')}
      className="w-full text-left p-3 rounded-lg border border-border-hairline bg-surface hover:bg-surface-container-low transition-colors flex justify-between items-center gap-4 group"
    >
      <div>
        <div className="text-body-base font-medium text-text-near-black group-hover:text-primary-container transition-colors">
          {suggestion.title}
        </div>
        <div className="text-metadata text-secondary">{suggestion.rationale}</div>
      </div>
      <div className="tabular-nums text-status-green font-medium shrink-0">{suggestion.confidence}%</div>
    </button>
  );
}

function TriageCard({ message }: { message: TriageMessage }) {
  const [attachRef, setAttachRef] = useState('');
  const inputId = `attach-${message.id}`;

  return (
    <Card className="flex flex-col">
      {/* Header */}
      <div className="p-6 border-b border-border-hairline bg-surface flex flex-col gap-3">
        <div className="flex items-start justify-between gap-4">
          <h3 className="text-headline-md text-text-near-black">{message.subject}</h3>
          <div className="flex items-center gap-2 shrink-0">
            <Badge tone={STATUS_TONE[message.status]}>{message.status}</Badge>
            <Badge tone="neutral">{message.category}</Badge>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-metadata text-secondary">
          <span className="flex items-center gap-1">
            <Icon name="schedule" className="text-[16px]" />
            <span className="tabular-nums">{message.receivedAt}</span>
          </span>
          <span className="flex items-center gap-1">
            <Icon name="mail" className="text-[16px]" />
            From: {message.from}
          </span>
        </div>
      </div>

      {/* Facts grid */}
      <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 border-b border-border-hairline">
        <Field label="Message ID">
          <span className="tabular-nums text-text-near-black truncate block" title={message.messageId}>
            {message.messageId}
          </span>
        </Field>
        <Field label="In reply to">
          {message.inReplyTo ? (
            <span className="tabular-nums text-text-near-black truncate block" title={message.inReplyTo}>
              {message.inReplyTo}
            </span>
          ) : (
            <span className="text-body-base text-status-amber italic">none — this is why it needs triage</span>
          )}
        </Field>
        <Field label="Authentication">
          <div className="flex gap-3">
            {message.auth.map((a) => (
              <span
                key={a.label}
                className={`text-metadata ${a.pass ? 'text-status-green' : 'text-status-red'}`}
                title={a.pass ? 'Pass' : 'Fail'}
              >
                {a.label} {a.pass ? '✓' : '✕'}
              </span>
            ))}
          </div>
        </Field>
      </div>

      {/* AI suggestions */}
      <div className="p-6 border-b border-border-hairline">
        <AiCard title="Likely record suggestions">
          <p className="text-metadata text-secondary mb-3">
            Based on matching sender domain and subject keywords.
          </p>
          <div className="flex flex-col gap-2">
            {message.suggestions.map((s) => (
              <RecordSuggestionRow key={s.ref} suggestion={s} />
            ))}
          </div>
        </AiCard>
      </div>

      {/* Action area */}
      <div className="p-6 bg-surface-container-low flex flex-col sm:flex-row sm:items-center gap-4 justify-between">
        <label htmlFor={inputId} className="text-body-base text-text-near-black font-medium">
          Attach to record
        </label>
        <div className="flex w-full sm:w-auto items-center gap-2">
          <input
            id={inputId}
            type="text"
            value={attachRef}
            onChange={(e) => setAttachRef(e.target.value)}
            placeholder="e.g. VR-1183"
            className="flex-1 sm:w-64 h-10 px-3 border border-border-strong rounded-lg bg-surface-pure tabular-nums text-text-near-black placeholder:text-text-faint focus:outline-none focus:border-primary-container focus:ring-1 focus:ring-primary-container transition-all"
          />
          <Button variant="primary">Attach</Button>
        </div>
      </div>
    </Card>
  );
}

// --- Screen ---------------------------------------------------------------

export default function Triage() {
  return (
    <AppShell activeNav="Assessments">
      <header className="h-16 flex items-center justify-between px-6 border-b border-border-hairline bg-surface-pure sticky top-0 z-20 flex-shrink-0">
        <div className="flex items-baseline gap-3">
          <h1 className="text-display-h1-mobile md:text-display-h1 text-text-near-black">Triage</h1>
          <span className="bg-surface-container px-2 py-0.5 rounded-full tabular-nums text-secondary">
            {MESSAGES.length}
          </span>
        </div>
        <button className="text-secondary hover:text-primary transition-colors" aria-label="Refresh">
          <Icon name="refresh" />
        </button>
      </header>

      <div className="flex-1 p-6 md:p-gutter max-w-[1200px] mx-auto w-full grid grid-cols-1 xl:grid-cols-12 gap-gutter items-start">
        <div className="xl:col-span-4 xl:sticky xl:top-24">
          <MatchingHealthCard />
        </div>

        <div className="xl:col-span-8 flex flex-col gap-6 pb-12">
          {MESSAGES.map((message) => (
            <TriageCard key={message.id} message={message} />
          ))}
        </div>
      </div>
    </AppShell>
  );
}
