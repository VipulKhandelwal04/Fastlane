import { useNavigate } from 'react-router-dom';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { AppShell } from '../components/shells/AppShell';
import { PRODUCT_REQUESTS, REQUEST_STAGES, vendorIdDays, type ProductRequest } from '../data/requests';

/**
 * My Requests — the requestor's single viewport for everything they've raised.
 * Each card is a compact status readout: what was asked for, how long it's been
 * in flight, the current stage in the sourcing lifecycle, and the Vendor ID
 * needed to raise a PO in ERP once approval lands.
 */

function RequestCard({ request }: { request: ProductRequest }) {
  const navigate = useNavigate();
  const currentStage = REQUEST_STAGES[request.stageIndex];
  const canOpenRecord = request.recordRef !== null;
  const vid = vendorIdDays(request);
  // A declined/expired invitation is a dead end, not a stage in flight — show
  // its actual status instead of the generic "Invited" the stage index would
  // otherwise imply, and stop implying a Vendor ID is still coming.
  const isDeadEnd = request.statusTone === 'error';
  const parent = request.parentRef ? PRODUCT_REQUESTS.find((r) => r.ref === request.parentRef) : undefined;

  return (
    <Card as="section" className="p-6 h-full flex flex-col">
      <div className="flex items-start justify-between gap-3 mb-5">
        <div className="flex items-center gap-3 flex-wrap">
          <span className="tabular-nums text-tabular-mono uppercase text-status-label px-3 py-1 rounded-full bg-inverse-surface text-inverse-on-surface">
            {request.ref}
          </span>
          <span className="text-status-label px-3 py-1 rounded-full border border-border-strong text-text-near-black">
            {request.status}
          </span>
        </div>
        <div className="flex items-stretch gap-3 shrink-0">
          <div className="text-right">
            <div className="text-mono-eyebrow text-text-faint uppercase">
              {vid.done ? 'Vendor ID in' : 'Days elapsed'}
            </div>
            <div className="text-display-h1 leading-none text-text-near-black tabular-nums">{vid.days}</div>
          </div>
          <div className="w-0.5 rounded-full bg-status-green" />
        </div>
      </div>

      <h3 className="text-headline-md text-text-near-black">{request.product}</h3>
      <p className="text-metadata text-text-faint mt-1">
        {request.category} · Preferred: {request.preferredVendor}
      </p>
      <p className="text-metadata text-text-faint">Raised {request.raisedOn}</p>
      {parent && (
        <p className="text-metadata text-text-faint mt-1">
          Re-raised from <span className="font-semibold">{parent.ref}</span> — {parent.status.toLowerCase()}
        </p>
      )}

      <div className="flex-1" />

      <div className="mt-5 grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-surface-container-low px-4 py-3">
          <div className="text-mono-eyebrow text-text-faint uppercase">Current status</div>
          <div className={`text-headline-md mt-0.5 ${isDeadEnd ? 'text-status-red' : 'text-status-green'}`}>
            {isDeadEnd ? request.status : currentStage.shortLabel}
          </div>
        </div>
        <div className="rounded-2xl border border-dashed border-border-strong px-4 py-3 flex items-center justify-between gap-2">
          <span className="text-body-base text-on-surface-variant">Vendor ID</span>
          {request.vendorId ? (
            <span className="tabular-nums text-tabular-mono font-semibold text-status-green">{request.vendorId}</span>
          ) : isDeadEnd ? (
            <span className="text-body-base font-semibold text-text-faint">—</span>
          ) : (
            <span className="text-body-base font-semibold text-status-amber">Awaiting</span>
          )}
        </div>
      </div>

      <button
        onClick={() => canOpenRecord && navigate(`/record-compliance/${request.recordRef}`)}
        disabled={!canOpenRecord}
        title={canOpenRecord ? undefined : request.recordUnavailableReason}
        className={`mt-3 w-full rounded-2xl font-semibold py-4 transition-colors ${
          canOpenRecord
            ? 'bg-primary-container text-on-primary hover:bg-primary cursor-pointer'
            : 'bg-surface-container-low text-text-faint cursor-not-allowed'
        }`}
      >
        {canOpenRecord ? 'View record' : (request.recordUnavailableReason ?? 'Not yet available')}
      </button>
    </Card>
  );
}

function SummaryStat({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <Card className="p-5">
      <div className="text-mono-eyebrow text-text-faint uppercase mb-2">{label}</div>
      <div className={`tabular-nums text-display-h1 ${tone}`}>{value}</div>
    </Card>
  );
}

export default function MyRequests() {
  const navigate = useNavigate();
  const total = PRODUCT_REQUESTS.length;
  const approved = PRODUCT_REQUESTS.filter((r) => r.stageIndex === 4).length;
  const inProgress = PRODUCT_REQUESTS.filter((r) => r.stageIndex > 0 && r.stageIndex < 4).length;
  const awaiting = PRODUCT_REQUESTS.filter((r) => r.stageIndex === 0).length;

  return (
    <AppShell activeNav="My Requests">
      <div className="flex-grow p-margin-mobile md:p-margin-desktop space-y-gutter max-w-5xl mx-auto w-full">
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border-hairline pb-4">
          <div>
            <h1 className="text-display-h1-mobile md:text-display-h1 text-text-near-black">My requests</h1>
            <p className="text-body-base text-on-surface-variant mt-1">
              Every product request you’ve raised, and where each one is in sourcing.
            </p>
          </div>
          <Button variant="primary" icon="add" onClick={() => navigate('/raise-vendor-request')}>
            New product request
          </Button>
        </header>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <SummaryStat label="Total requests" value={total} tone="text-text-near-black" />
          <SummaryStat label="In progress" value={inProgress} tone="text-status-amber" />
          <SummaryStat label="Approved" value={approved} tone="text-status-green" />
          <SummaryStat label="Awaiting pickup" value={awaiting} tone="text-text-faint" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter">
          {PRODUCT_REQUESTS.map((r) => (
            <RequestCard key={r.ref} request={r} />
          ))}
        </div>
      </div>
    </AppShell>
  );
}
