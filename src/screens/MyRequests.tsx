import { useEffect, useMemo, useRef, useState } from 'react';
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

type DatePreset = 'lastMonth' | 'last3Months' | 'last6Months' | 'last12Months' | 'custom';

const DATE_PRESETS: { key: DatePreset; label: string; months?: number }[] = [
  { key: 'lastMonth', label: 'Last Month', months: 1 },
  { key: 'last3Months', label: 'Last 3 Months', months: 3 },
  { key: 'last6Months', label: 'Last 6 Months', months: 6 },
  { key: 'last12Months', label: 'Last 12 Months', months: 12 },
  { key: 'custom', label: 'Custom Range' },
];

const WEEKDAY_LABELS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const MONTH_LABELS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

/** Format a Date as a local (not UTC) 'YYYY-MM-DD' — Date#toISOString
 *  converts through UTC first, which silently shifts the date near midnight
 *  for anyone west of UTC. */
function toIsoLocal(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatDateDisplay(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

/** [from, to] for "the last N months up to today", as local ISO dates. */
function presetRange(months: number): [string, string] {
  const to = new Date();
  const from = new Date();
  from.setMonth(from.getMonth() - months);
  return [toIsoLocal(from), toIsoLocal(to)];
}

/** 42 cells (6 full weeks) covering `month`, including grayed-out leading/
 *  trailing days from adjacent months so every row is a complete week. */
function monthGrid(year: number, month: number): { date: Date; inMonth: boolean }[] {
  const first = new Date(year, month, 1);
  const gridStart = new Date(year, month, 1 - first.getDay());
  return Array.from({ length: 42 }, (_, i) => {
    const date = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i);
    return { date, inMonth: date.getMonth() === month };
  });
}

function MonthCalendar({
  year,
  month,
  draftFrom,
  draftTo,
  onPick,
}: {
  year: number;
  month: number;
  draftFrom: string;
  draftTo: string;
  onPick: (iso: string) => void;
}) {
  return (
    <div className="flex-1 min-w-0">
      <div className="text-center text-body-base font-semibold text-on-surface mb-2">
        {MONTH_LABELS[month]} {year}
      </div>
      <div className="grid grid-cols-7 gap-y-1">
        {WEEKDAY_LABELS.map((w) => (
          <div key={w} className="text-mono-eyebrow text-text-faint uppercase text-center py-1">
            {w}
          </div>
        ))}
        {monthGrid(year, month).map(({ date, inMonth }, i) => {
          const iso = toIsoLocal(date);
          const inRange = !!draftFrom && !!draftTo && iso >= draftFrom && iso <= draftTo;
          const isEdge = iso === draftFrom || iso === draftTo;
          return (
            <button
              key={i}
              type="button"
              tabIndex={inMonth ? 0 : -1}
              onClick={() => inMonth && onPick(iso)}
              className={`text-body-base py-1.5 rounded-full transition-colors tabular-nums ${
                !inMonth
                  ? 'text-text-faint cursor-default'
                  : isEdge
                    ? 'bg-primary-container text-on-primary font-semibold cursor-pointer'
                    : inRange
                      ? 'bg-primary-container/15 text-on-surface cursor-pointer'
                      : 'text-on-surface hover:bg-surface-container-low cursor-pointer'
              }`}
            >
              {date.getDate()}
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface DateRangePickerProps {
  preset: DatePreset | null;
  dateFrom: string;
  dateTo: string;
  onApply: (preset: DatePreset | null, from: string, to: string) => void;
}

/** Preset + dual-month calendar range picker for "raised on" filtering.
 *  Selections are staged locally (draftPreset/draftFrom/draftTo) and only
 *  committed to the parent on Apply — Cancel (or closing without applying)
 *  discards them, so a half-made custom selection never leaks into the
 *  active filter. */
function DateRangePicker({ preset, dateFrom, dateTo, onApply }: DateRangePickerProps) {
  const [open, setOpen] = useState(false);
  const [draftPreset, setDraftPreset] = useState<DatePreset | null>(preset);
  const [draftFrom, setDraftFrom] = useState(dateFrom);
  const [draftTo, setDraftTo] = useState(dateTo);
  const [viewMonth, setViewMonth] = useState(() => {
    const anchor = dateFrom ? new Date(dateFrom) : new Date();
    return new Date(anchor.getFullYear(), anchor.getMonth() - 1, 1);
  });
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, [open]);

  const openPicker = () => {
    setDraftPreset(preset);
    setDraftFrom(dateFrom);
    setDraftTo(dateTo);
    const anchor = dateFrom ? new Date(dateFrom) : new Date();
    setViewMonth(new Date(anchor.getFullYear(), anchor.getMonth() - 1, 1));
    setOpen(true);
  };

  const pickPreset = (p: (typeof DATE_PRESETS)[number]) => {
    setDraftPreset(p.key);
    if (p.months) {
      const [from, to] = presetRange(p.months);
      setDraftFrom(from);
      setDraftTo(to);
      setViewMonth(new Date(new Date(to).getFullYear(), new Date(to).getMonth() - 1, 1));
    }
  };

  const pickDay = (iso: string) => {
    setDraftPreset('custom');
    if (!draftFrom || (draftFrom && draftTo)) {
      setDraftFrom(iso);
      setDraftTo('');
    } else if (iso < draftFrom) {
      setDraftTo(draftFrom);
      setDraftFrom(iso);
    } else {
      setDraftTo(iso);
    }
  };

  const apply = () => {
    onApply(draftPreset, draftFrom, draftTo);
    setOpen(false);
  };

  const cancel = () => setOpen(false);

  const label = preset === 'custom' && dateFrom && dateTo
    ? `${formatDateDisplay(dateFrom)} – ${formatDateDisplay(dateTo)}`
    : (DATE_PRESETS.find((p) => p.key === preset)?.label ?? 'Raised date');

  const rightMonth = new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 1);

  return (
    <div className="relative" ref={containerRef}>
      <label className="block text-body-base text-on-surface mb-1">Raised date</label>
      <button
        type="button"
        onClick={() => (open ? setOpen(false) : openPicker())}
        className="w-full flex items-center justify-between gap-2 text-body-base bg-surface-pure border border-border-hairline rounded-lg px-3.5 py-2.5 text-left transition-colors focus:outline-none focus:border-primary-container focus:ring-1 focus:ring-primary-container"
      >
        <span className={`flex items-center gap-2 truncate ${preset ? 'text-on-surface' : 'text-text-faint'}`}>
          <Icon name="calendar_today" className="text-[16px] text-text-faint shrink-0" />
          <span className="truncate">{label}</span>
        </span>
        <Icon name={open ? 'expand_less' : 'expand_more'} className="text-[18px] text-text-faint shrink-0" />
      </button>

      {open && (
        <div className="absolute z-10 mt-2 right-0 flex bg-surface-pure border border-border-hairline rounded-xl shadow-card overflow-hidden w-[min(90vw,700px)]">
          <div className="w-40 shrink-0 border-r border-border-hairline p-2 flex flex-col">
            {DATE_PRESETS.map((p) => (
              <button
                key={p.key}
                type="button"
                onClick={() => pickPreset(p)}
                className={`text-left px-3 py-2.5 rounded-lg text-body-base transition-colors ${
                  draftPreset === p.key
                    ? 'bg-primary-container text-on-primary font-semibold'
                    : 'text-on-surface hover:bg-surface-container-low'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="flex-1 min-w-0 flex flex-col">
            <div className="p-4 flex-1">
              <div className="flex items-center justify-between mb-2">
                <button
                  type="button"
                  aria-label="Previous month"
                  onClick={() => setViewMonth(new Date(viewMonth.getFullYear(), viewMonth.getMonth() - 1, 1))}
                  className="p-1 rounded-lg hover:bg-surface-container-low text-on-surface-variant"
                >
                  <Icon name="chevron_left" className="text-[20px]" />
                </button>
                <button
                  type="button"
                  aria-label="Next month"
                  onClick={() => setViewMonth(new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 1))}
                  className="p-1 rounded-lg hover:bg-surface-container-low text-on-surface-variant"
                >
                  <Icon name="chevron_right" className="text-[20px]" />
                </button>
              </div>
              <div className="flex gap-6">
                <MonthCalendar
                  year={viewMonth.getFullYear()}
                  month={viewMonth.getMonth()}
                  draftFrom={draftFrom}
                  draftTo={draftTo}
                  onPick={pickDay}
                />
                <MonthCalendar
                  year={rightMonth.getFullYear()}
                  month={rightMonth.getMonth()}
                  draftFrom={draftFrom}
                  draftTo={draftTo}
                  onPick={pickDay}
                />
              </div>
            </div>
            <div className="flex items-center justify-between gap-3 px-4 py-3 border-t border-border-hairline">
              <span className="text-metadata text-text-faint tabular-nums">
                {draftFrom && draftTo ? `${draftFrom} - ${draftTo}` : 'Pick a start and end date'}
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <Button variant="secondary" size="sm" onClick={cancel}>
                  Cancel
                </Button>
                <Button variant="primary" size="sm" onClick={apply} disabled={!draftFrom || !draftTo}>
                  Apply
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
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
  const [datePreset, setDatePreset] = useState<DatePreset | null>(null);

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
    setDatePreset(null);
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

        <div className="relative bg-surface-pure border border-border-hairline rounded-xl shadow-card p-5">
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
            <div className="w-full lg:w-64">
              <DateRangePicker
                preset={datePreset}
                dateFrom={dateFrom}
                dateTo={dateTo}
                onApply={(preset, from, to) => {
                  setDatePreset(preset);
                  setDateFrom(from);
                  setDateTo(to);
                }}
              />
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
        </div>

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
