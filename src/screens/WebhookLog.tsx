import { Icon } from '../components/Icon';
import { Card } from '../components/Card';
import { Badge, type BadgeTone } from '../components/Badge';
import { Button } from '../components/Button';
import { AppShell } from '../components/shells/AppShell';

/**
 * Webhook Log — inbound webhook delivery-receipt log.
 * (app-shell + rejected-signature alert + receipts table). Uses the shared component library.
 */

// --- Types & data (would come from your API layer) ------------------------

type Signature = 'valid' | 'rejected';

interface Receipt {
  received: string;
  provider: string;
  event: string;
  signature: Signature;
  processed: string;
}

const SIGNATURE_META: Record<Signature, { tone: BadgeTone; icon: string; label: string }> = {
  valid: { tone: 'success', icon: 'check_circle', label: 'valid' },
  rejected: { tone: 'error', icon: 'cancel', label: 'rejected' },
};

const RECEIPTS: Receipt[] = [
  { received: 'Today, 14:32:01', provider: 'Stripe Identity', event: 'verification_session.verified', signature: 'valid', processed: '14:32:02' },
  { received: 'Today, 13:15:44', provider: 'Plaid', event: 'IDENTITY_VERIFICATION.status_updated', signature: 'rejected', processed: 'not processed' },
  { received: 'Today, 11:05:12', provider: 'DocuSign', event: 'envelope.completed', signature: 'valid', processed: '11:05:15' },
  { received: 'Yesterday, 16:45:00', provider: 'SendGrid', event: 'email.delivered', signature: 'valid', processed: '16:45:02' },
  { received: 'Yesterday, 09:22:11', provider: 'Unknown', event: 'malformed_payload', signature: 'rejected', processed: 'not processed' },
];

export const TOTAL_ENTRIES = '24,492';
export const REJECTED_COUNT = RECEIPTS.filter((r) => r.signature === 'rejected').length;

// --- Regions --------------------------------------------------------------

function RejectedAlert() {
  return (
    <Card as="section" className="p-gutter flex items-start gap-4">
      <div className="text-status-red mt-0.5">
        <Icon name="warning" fill />
      </div>
      <div>
        <h3 className="text-headline-md text-text-near-black mb-1">{REJECTED_COUNT} rejected signatures</h3>
        <p className="text-body-base text-secondary max-w-3xl">
          {REJECTED_COUNT} payload(s) failed verification. Either a shared secret has rotated, or something is posting to
          this endpoint that should not be. Neither resolves itself.
        </p>
      </div>
    </Card>
  );
}

function ReceiptsTable() {
  return (
    <Card as="section">
      <div className="px-6 py-4 border-b border-border-hairline flex items-center justify-between bg-surface-pure">
        <h2 className="text-headline-md text-text-near-black">Receipts</h2>
        <Button variant="quiet" size="sm" icon="filter_list">
          Filter
        </Button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-border-hairline bg-surface-sunken">
              <th className="px-6 py-3 text-metadata text-text-faint uppercase font-semibold w-48">Received</th>
              <th className="px-6 py-3 text-metadata text-text-faint uppercase font-semibold">Provider</th>
              <th className="px-6 py-3 text-metadata text-text-faint uppercase font-semibold">Event</th>
              <th className="px-6 py-3 text-metadata text-text-faint uppercase font-semibold">Signature</th>
              <th className="px-6 py-3 text-metadata text-text-faint uppercase font-semibold text-right">Processed</th>
            </tr>
          </thead>
          <tbody className="text-body-base">
            {RECEIPTS.map((row, i) => {
              const sig = SIGNATURE_META[row.signature];
              const notProcessed = row.processed === 'not processed';
              return (
                <tr
                  key={i}
                  className={`h-[48px] border-b border-border-hairline last:border-0 hover:bg-surface-sunken transition-colors ${
                    row.signature === 'rejected' ? 'bg-error-container/5' : ''
                  }`}
                >
                  <td className="px-6 py-2 tabular-nums text-tabular-mono text-secondary">{row.received}</td>
                  <td className="px-6 py-2 text-text-near-black font-medium">{row.provider}</td>
                  <td className="px-6 py-2 text-secondary">{row.event}</td>
                  <td className="px-6 py-2">
                    <Badge tone={sig.tone} icon={sig.icon}>
                      {sig.label}
                    </Badge>
                  </td>
                  <td
                    className={`px-6 py-2 tabular-nums text-tabular-mono text-right ${
                      notProcessed ? 'text-status-amber' : 'text-secondary'
                    }`}
                  >
                    {row.processed}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="px-6 py-4 bg-surface-pure flex items-center justify-between border-t border-border-hairline">
        <span className="text-metadata text-secondary">
          Showing 1 to {RECEIPTS.length} of {TOTAL_ENTRIES} entries
        </span>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" disabled>
            Previous
          </Button>
          <Button variant="secondary" size="sm">
            Next
          </Button>
        </div>
      </div>
    </Card>
  );
}

// --- Screen ---------------------------------------------------------------

export default function WebhookLog() {
  return (
    <AppShell activeNav="Settings">
      <div className="flex-grow p-margin-mobile md:p-margin-desktop space-y-gutter max-w-[1400px] mx-auto w-full">
        <header>
          <h1 className="text-display-h1-mobile md:text-display-h1 text-text-near-black flex items-baseline gap-3 mb-2">
            Webhooks
            <span className="tabular-nums text-headline-md text-text-faint font-normal">{TOTAL_ENTRIES}</span>
          </h1>
          <p className="text-body-base text-secondary max-w-2xl">
            What providers actually sent, stored before anything was made of it.
          </p>
        </header>

        <RejectedAlert />
        <ReceiptsTable />
      </div>
    </AppShell>
  );
}
