import { useNavigate } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { AppShell } from '../components/shells/AppShell';
import { PRODUCT_REQUESTS, REQUEST_STAGES, vendorIdDays, type ProductRequest } from '../data/requests';

/**
 * My Requests — the requestor's single viewport for everything they've raised.
 * Each request shows a sourcing-lifecycle tracker (raised → picked by sourcing →
 * invitation sent → onboarding → approved/Vendor ID) so they can see exactly where
 * it is without asking. The tracker is sequential by construction: each step's
 * state derives from the request's `stageIndex`.
 */

type StepState = 'done' | 'current' | 'upcoming';

function ProgressTracker({
  stageIndex,
  complete,
  stageDates,
}: {
  stageIndex: number;
  complete?: boolean;
  stageDates: (string | null)[];
}) {
  const stateFor = (i: number): StepState =>
    complete || i < stageIndex ? 'done' : i === stageIndex ? 'current' : 'upcoming';

  return (
    <div className="overflow-x-auto pb-1">
      <div className="flex min-w-[680px]">
        {REQUEST_STAGES.map((stage, i) => {
          const state = stateFor(i);
          const connectorDone = i > 0 && stateFor(i - 1) === 'done';
          const at = stageDates[i];
          return (
            <div key={stage.key} className="relative flex-1 flex flex-col items-center text-center px-1">
              {i > 0 && (
                <div
                  className={`absolute top-4 -translate-y-1/2 right-1/2 left-[-50%] h-0.5 ${
                    connectorDone ? 'bg-status-green' : 'bg-border-hairline'
                  }`}
                />
              )}
              <Marker state={state} icon={stage.icon} />
              <span className="mt-2 text-metadata font-semibold text-text-near-black">{stage.label}</span>
              <span
                className={`text-metadata ${
                  state === 'done' ? 'text-status-green' : state === 'current' ? 'text-primary' : 'text-text-faint'
                }`}
              >
                {state === 'done' ? 'Done' : state === 'current' ? 'In progress' : 'Pending'}
              </span>
              <span className="mt-0.5 text-mono-eyebrow tabular-nums text-text-faint">{at ?? '—'}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Marker({ state, icon }: { state: StepState; icon: string }) {
  if (state === 'done')
    return (
      <div className="relative z-10 w-8 h-8 rounded-full bg-status-green flex items-center justify-center">
        <Icon name="check" fill className="text-on-primary text-[18px]" />
      </div>
    );
  if (state === 'current')
    return (
      <div className="relative z-10 w-8 h-8 rounded-full bg-surface-pure border-2 border-primary flex items-center justify-center">
        <Icon name={icon} className="text-primary text-[16px]" />
      </div>
    );
  return (
    <div className="relative z-10 w-8 h-8 rounded-full bg-surface-pure border-2 border-border-strong flex items-center justify-center">
      <Icon name={icon} className="text-text-faint text-[16px]" />
    </div>
  );
}

function RequestCard({ request }: { request: ProductRequest }) {
  const navigate = useNavigate();
  const currentStage = REQUEST_STAGES[request.stageIndex];
  const canOpenRecord = request.recordRef !== null;
  const vid = vendorIdDays(request);

  return (
    <Card as="section">
      <div className="p-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-5">
          <div className="min-w-0">
            <div className="flex items-center gap-3 flex-wrap">
              <span className="tabular-nums text-tabular-mono text-text-faint uppercase text-metadata">{request.ref}</span>
              <Badge tone={request.statusTone}>{request.status}</Badge>
            </div>
            <h3 className="text-headline-md text-text-near-black mt-1">{request.product}</h3>
            <p className="text-metadata text-text-faint mt-1">
              {request.category} · Preferred: {request.preferredVendor} · Raised {request.raisedOn}
            </p>
          </div>
          <div className="flex gap-6 shrink-0">
            <div className="text-right">
              <div className="text-mono-eyebrow text-text-faint uppercase">Budget</div>
              <div className="text-body-base font-semibold text-text-near-black tabular-nums">{request.budget}</div>
            </div>
            <div className="text-right">
              <div className="text-mono-eyebrow text-text-faint uppercase">
                {vid.done ? 'Vendor ID in' : 'Days elapsed'}
              </div>
              <div
                className={`text-body-base font-semibold tabular-nums ${
                  vid.done ? 'text-status-green' : 'text-text-faint'
                }`}
              >
                {vid.days} days
              </div>
            </div>
          </div>
        </div>

        <ProgressTracker stageIndex={request.stageIndex} complete={request.complete} stageDates={request.stageDates} />

        <div className="mt-5 pt-4 border-t border-border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-metadata text-on-surface-variant flex items-center gap-2">
            <Icon name="person" className="text-[16px] text-text-faint" />
            <span>
              <span className="font-semibold text-text-near-black">{currentStage.label}:</span> {request.handledBy}
            </span>
          </p>
          <div className="flex items-center gap-4">
            {request.vendorId ? (
              <span className="text-metadata text-on-surface-variant">
                Vendor ID{' '}
                <span className="tabular-nums text-tabular-mono text-status-green font-semibold">{request.vendorId}</span>{' '}
                — ready for PO
              </span>
            ) : (
              <span className="text-metadata text-text-faint">Vendor ID issued on approval</span>
            )}
            {canOpenRecord && (
              <button
                onClick={() => navigate(`/record-compliance/${request.recordRef}`)}
                className="text-metadata font-semibold text-primary-container hover:underline shrink-0"
              >
                View record
              </button>
            )}
          </div>
        </div>
      </div>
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

        <div className="flex flex-col gap-gutter">
          {PRODUCT_REQUESTS.map((r) => (
            <RequestCard key={r.ref} request={r} />
          ))}
        </div>
      </div>
    </AppShell>
  );
}
