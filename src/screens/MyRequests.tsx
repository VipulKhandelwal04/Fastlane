import { useMemo, useState, type InputHTMLAttributes } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { Icon } from '../components/Icon';
import { TextField } from '../components/TextField';
import { SelectField } from '../components/SelectField';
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

/** Native date input matching TextField/SelectField's shared chrome — no
 *  DateField component exists yet elsewhere in the app, so this stays local. */
function DateField({ label, id, ...rest }: { label: string } & InputHTMLAttributes<HTMLInputElement>) {
  const inputId = id ?? label.toLowerCase().replace(/\s+/g, '-');
  return (
    <div className="space-y-1">
      <label htmlFor={inputId} className="block text-body-base text-on-surface">
        {label}
      </label>
      <input
        id={inputId}
        type="date"
        className="w-full text-body-base bg-surface-pure border border-border-hairline rounded-lg px-3.5 py-2.5 text-on-surface transition-colors focus:outline-none focus:border-primary-container focus:ring-1 focus:ring-primary-container"
        {...rest}
      />
    </div>
  );
}

const STATUS_OPTIONS = [
  { value: 'all', label: 'All statuses' },
  ...Array.from(new Set(PRODUCT_REQUESTS.map((r) => r.status)))
    .sort()
    .map((s) => ({ value: s, label: s })),
];

export default function MyRequests() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const total = PRODUCT_REQUESTS.length;
  const approved = PRODUCT_REQUESTS.filter((r) => r.stageIndex === 4).length;
  const inProgress = PRODUCT_REQUESTS.filter((r) => r.stageIndex > 0 && r.stageIndex < 4).length;
  const awaiting = PRODUCT_REQUESTS.filter((r) => r.stageIndex === 0).length;

  const filtersActive = search.trim() !== '' || status !== 'all' || dateFrom !== '' || dateTo !== '';

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return PRODUCT_REQUESTS.filter((r) => {
      const matchesSearch =
        q === '' ||
        r.ref.toLowerCase().includes(q) ||
        r.product.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        r.preferredVendor.toLowerCase().includes(q);
      const matchesStatus = status === 'all' || r.status === status;
      const matchesFrom = dateFrom === '' || r.raisedAt >= dateFrom;
      const matchesTo = dateTo === '' || r.raisedAt <= dateTo;
      return matchesSearch && matchesStatus && matchesFrom && matchesTo;
    });
  }, [search, status, dateFrom, dateTo]);

  const clearFilters = () => {
    setSearch('');
    setStatus('all');
    setDateFrom('');
    setDateTo('');
  };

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

        <Card className="p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:flex-wrap">
            <div className="w-full lg:w-64">
              <TextField
                label="Search"
                placeholder="Search by ref, product, or vendor"
                trailing={<Icon name="search" className="text-[18px] text-text-faint" />}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="w-full lg:w-56">
              <SelectField
                label="Status"
                options={STATUS_OPTIONS}
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              />
            </div>
            <div className="w-full lg:w-44">
              <DateField label="Raised from" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
            </div>
            <div className="w-full lg:w-44">
              <DateField label="Raised to" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
            </div>
            {filtersActive && (
              <Button variant="quiet" size="sm" onClick={clearFilters} className="lg:mb-0.5">
                Clear filters
              </Button>
            )}
          </div>
          {filtersActive && (
            <p className="text-metadata text-text-faint mt-4">
              Showing {filtered.length} of {total} requests
            </p>
          )}
        </Card>

        {filtered.length === 0 ? (
          <Card className="p-10 text-center">
            <p className="text-headline-md text-text-near-black">No requests match your filters</p>
            <p className="text-body-base text-on-surface-variant mt-1">
              Try a different search term, status, or date range.
            </p>
            <Button variant="secondary" size="sm" onClick={clearFilters} className="mt-4">
              Clear filters
            </Button>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter">
            {filtered.map((r) => (
              <RequestCard key={r.ref} request={r} />
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
