import { useNavigate } from 'react-router-dom';
import { Card } from '../components/Card';
import { Badge, type BadgeTone } from '../components/Badge';
import { Field } from '../components/Field';
import { Button } from '../components/Button';
import { AiCard } from '../components/AiCard';
import { TextAreaField } from '../components/TextAreaField';
import { AppShell } from '../components/shells/AppShell';

/**
 * Reviewer Panel — a reviewer's decision workspace.
 * (app-shell + queue of review tasks; each = record context + evidence facts +
 * AI recommendation + a decision/notes form). Uses the shared component library.
 */

// --- Types & data (would come from your API layer) ------------------------

type SlaUrgency = 'critical' | 'warning' | 'ok';

interface ReviewTask {
  ref: string;
  title: string;
  sla: { label: string; urgency: SlaUrgency };
  vendor: string;
  category: string;
  gstin: string;
  entity: string;
  scope: string;
  aiSummary: string;
}

const SLA_META: Record<SlaUrgency, { tone: BadgeTone; icon: string }> = {
  critical: { tone: 'error', icon: 'warning' },
  warning: { tone: 'warning', icon: 'timer' },
  ok: { tone: 'success', icon: 'check_circle' },
};

const REVIEW_TASKS: ReviewTask[] = [
  {
    ref: 'APP-8992-A',
    title: 'Supplier onboarding — TechCorp Inc.',
    sla: { label: 'SLA: 2h', urgency: 'warning' },
    vendor: 'TechCorp Inc.',
    category: 'IT Services',
    gstin: '27AAACT2727Q1Z7',
    entity: 'NW-NA',
    scope:
      'Scope: New supplier onboarding for the North American IT services panel — company, tax, and banking details submitted for verification.',
    aiSummary:
      'GSTIN and PAN verified against the GST Network. Bank account confirmed with the supplier’s bank. All mandatory documents present and legible. No red flags detected.',
  },
  {
    ref: 'APP-8995-B',
    title: 'Supplier onboarding — SecureSite LLC',
    sla: { label: 'SLA: 30m', urgency: 'critical' },
    vendor: 'SecureSite LLC',
    category: 'Infrastructure',
    gstin: '29AABCS4321M1Z8',
    entity: 'NW-EMEA',
    scope:
      'Scope: Onboarding of a new EMEA facilities supplier operating across the London and Berlin regional offices.',
    aiSummary:
      'Company and tax details verified. Awaiting secondary sign-off from the Regional Compliance Lead due to cross-border data handling. Documents complete.',
  },
  {
    ref: 'APP-9001-C',
    title: 'Supplier onboarding — Creative Spark Agency',
    sla: { label: 'SLA: 48h', urgency: 'ok' },
    vendor: 'Creative Spark Agency',
    category: 'Marketing',
    gstin: '07AADCC7788P1Z3',
    entity: 'NW-GLOBAL',
    scope:
      'Scope: Onboarding a global marketing agency as an approved Northwind supplier.',
    aiSummary:
      'All onboarding steps complete and consistent across legal name, PAN, and banking. Compliance checks passed. Ready for final approval.',
  },
];

// --- Regions --------------------------------------------------------------

function ReviewTaskCard({ task }: { task: ReviewTask }) {
  const navigate = useNavigate();
  const sla = SLA_META[task.sla.urgency];

  return (
    <Card as="section" className="flex flex-col p-6">
      <header className="flex items-start justify-between gap-3 mb-4">
        <div>
          <span className="block text-mono-eyebrow text-text-faint uppercase mb-1 tabular-nums">{task.ref}</span>
          <h2 className="text-headline-md text-text-near-black">{task.title}</h2>
        </div>
        <Badge tone={sla.tone} icon={sla.icon} className="flex-shrink-0 tabular-nums">
          {task.sla.label}
        </Badge>
      </header>

      <div className="grid grid-cols-2 gap-4 pb-4 mb-4 border-b border-border-hairline">
        <Field label="Vendor" value={task.vendor} />
        <Field label="Category" value={task.category} />
        <Field label="GSTIN" value={task.gstin} mono />
        <Field label="Entity" value={task.entity} />
      </div>

      <p className="text-body-base text-on-surface-variant mb-4 line-clamp-2">{task.scope}</p>

      <AiCard title="Record summary" className="mb-4 shadow-none">
        <p className="text-body-base text-text-near-black">{task.aiSummary}</p>
      </AiCard>

      <div className="mt-auto pt-4 border-t border-border-hairline space-y-4">
        <TextAreaField
          label="Decision notes"
          id={`notes-${task.ref}`}
          rows={2}
          placeholder="Add notes (optional)..."
          className="resize-none"
        />

        <div className="space-y-2">
          <Button variant="primary" fullWidth>
            Approve
          </Button>
          <div className="flex gap-2">
            <Button variant="secondary" className="flex-1 text-status-amber border-status-amber">
              Approve w/ cond.
            </Button>
            <Button variant="secondary" className="flex-1 text-status-red border-status-red">
              Block
            </Button>
          </div>
          <Button variant="secondary" icon="upload_file" fullWidth>
            Legal: Upload NDA
          </Button>
        </div>

        <div className="flex items-center justify-between">
          <Button variant="quiet" size="sm" icon="open_in_new" onClick={() => navigate('/record-compliance')}>
            Open record
          </Button>
          <Button variant="quiet" size="sm" icon="description">
            View Documents
          </Button>
        </div>
      </div>
    </Card>
  );
}

// --- Screen ---------------------------------------------------------------

export default function ReviewerPanel() {
  return (
    <AppShell activeNav="Assessments">
      <div className="flex-grow p-margin-mobile md:p-margin-desktop space-y-gutter max-w-7xl mx-auto w-full">
        <header className="flex flex-col md:flex-row md:items-end justify-between border-b border-border-hairline pb-6">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-display-h1-mobile md:text-display-h1 text-text-near-black">Compliance review</h1>
              <Badge tone="neutral" className="tabular-nums">
                12 pending
              </Badge>
            </div>
            <p className="text-body-base text-on-surface-variant mt-1">Your function only.</p>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-gutter">
          {REVIEW_TASKS.map((task) => (
            <ReviewTaskCard key={task.ref} task={task} />
          ))}
        </div>
      </div>
    </AppShell>
  );
}
