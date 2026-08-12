import { useNavigate } from 'react-router-dom';
import { Card } from '../components/Card';
import { Badge, type BadgeTone } from '../components/Badge';
import { Field } from '../components/Field';
import { Button } from '../components/Button';
import { AiCard } from '../components/AiCard';
import { TextAreaField } from '../components/TextAreaField';
import { Icon } from '../components/Icon';
import { AppShell } from '../components/shells/AppShell';

/**
 * Name Match Review — reviewer workspace for fuzzy name-match adjudication.
 * (app-shell + queue of review cards; each = supplier-vs-bank name diff +
 * evidence facts + optional AI analysis + accept/reject decision form).
 * Uses the shared component library.
 */

// --- Types & data (would come from your API layer) ------------------------

/** One whitespace-delimited name token. `extra` = present only on this side. */
interface DiffToken {
  text: string;
  extra?: boolean;
}

interface DetailField {
  label: string;
  value: string;
  mono?: boolean;
}

interface MatchReview {
  ref: string;
  score: number;
  band: string;
  /** Sole-proprietorship PAN callout — only some records carry one. */
  proprietor?: string;
  submitted: DiffToken[];
  received: DiffToken[];
  summary: string;
  /** AI narrative — not every record has one. */
  aiAnalysis?: string;
  details: DetailField[];
}

/** Score → tone: high (auto-pass-ish) success, middle band warning, low mismatch. */
function scoreTone(score: number): BadgeTone {
  if (score >= 0.85) return 'success';
  if (score >= 0.6) return 'warning';
  return 'error';
}

/** Highlight classes are full static strings so Tailwind's JIT keeps them. */
const DIFF_HIGHLIGHT = {
  submitted: 'bg-error-container text-on-error-container px-1 rounded',
  bank: 'bg-tertiary-container/20 text-tertiary-container px-1 rounded',
} as const;

const REVIEWS: MatchReview[] = [
  {
    ref: 'REF-74892-A',
    score: 0.68,
    band: 'Middle (0.60 - 0.85)',
    proprietor: 'ALEXANDER JAMES SMITH',
    submitted: [
      { text: 'Alex', extra: true },
      { text: 'J' },
      { text: 'Smith' },
      { text: 'Trading', extra: true },
      { text: 'Co', extra: true },
    ],
    received: [{ text: 'Alexander', extra: true }, { text: 'J' }, { text: 'Smith' }],
    summary: 'Only on the submitted side: "Alex", "Trading", "Co" — Only from the bank: "Alexander"',
    aiAnalysis:
      'The submitted name includes a shortened first name and business suffixes ("Trading Co") not present in the bank record, while the bank record uses the full legal first name.',
    details: [
      { label: 'Entity type', value: 'Sole Proprietorship' },
      { label: 'Account holder as submitted', value: 'Alex J Smith Trading Co' },
      { label: 'Received', value: 'Alexander J Smith' },
      { label: 'UTR', value: 'UTR-883921004', mono: true },
      { label: 'Band', value: 'Middle (0.60 - 0.85)', mono: true },
    ],
  },
  {
    ref: 'REF-90211-C',
    score: 0.72,
    band: 'Middle (0.60 - 0.85)',
    submitted: [{ text: 'Tech' }, { text: 'Solutions', extra: true }, { text: 'LLC', extra: true }],
    received: [{ text: 'Tech' }, { text: 'Sol', extra: true }, { text: 'Limited', extra: true }],
    summary: 'Only on the submitted side: "Solutions", "LLC" — Only from the bank: "Sol", "Limited"',
    details: [
      { label: 'Entity type', value: 'Corporate' },
      { label: 'Account holder as submitted', value: 'Tech Solutions LLC' },
      { label: 'Received', value: 'Tech Sol Limited' },
      { label: 'UTR', value: '**MASKED**', mono: true },
      { label: 'Band', value: 'Middle (0.60 - 0.85)', mono: true },
    ],
  },
];

// --- Regions --------------------------------------------------------------

/** Renders a name as space-joined tokens, highlighting the side-only ones. */
function DiffPanel({ heading, tokens, side }: { heading: string; tokens: DiffToken[]; side: 'submitted' | 'bank' }) {
  return (
    <div className="border border-border-hairline rounded-lg p-4 bg-surface">
      <h4 className="text-mono-eyebrow text-text-faint uppercase mb-2">{heading}</h4>
      <p className="text-body-base text-text-near-black break-words leading-7">
        {tokens.map((token, i) => (
          <span key={i}>
            {i > 0 && ' '}
            {token.extra ? <span className={DIFF_HIGHLIGHT[side]}>{token.text}</span> : token.text}
          </span>
        ))}
      </p>
    </div>
  );
}

function DecisionPanel({ review }: { review: MatchReview }) {
  const navigate = useNavigate();
  return (
    <div className="lg:col-span-4 bg-surface border border-border-hairline rounded-lg p-5 flex flex-col">
      <h3 className="text-headline-md text-text-near-black mb-4 flex items-center gap-2">
        <Icon name="gavel" className="text-text-faint text-[20px]" />
        Decision
      </h3>

      <div className="flex-1 flex flex-col gap-4">
        {/* TextAreaField.label is a string, so the required marker is folded into the text. */}
        <TextAreaField
          label="Rationale *"
          id={`rationale-${review.ref}`}
          rows={3}
          placeholder="Why are you accepting or rejecting this match?"
          className="resize-none"
        />

        <div className="mt-auto flex flex-col gap-3 pt-4">
          <Button variant="primary" icon="check_circle" fullWidth>
            Accept the match
          </Button>
          {/* No destructive variant in the library — hand-style red per ReviewerPanel precedent. */}
          <Button
            variant="secondary"
            icon="cancel"
            fullWidth
            className="text-status-red border-status-red hover:bg-error-container"
          >
            Reject — consumes a supplier retry
          </Button>
          <Button
            variant="quiet"
            size="sm"
            icon="open_in_new"
            iconPosition="right"
            className="mx-auto"
            onClick={() => navigate('/record-compliance')}
          >
            Open the record
          </Button>
        </div>
      </div>
    </div>
  );
}

function MatchReviewCard({ review }: { review: MatchReview }) {
  return (
    <Card as="section">
      {/* Card header: reference + match score */}
      <div className="px-6 py-4 border-b border-border-hairline flex justify-between items-center bg-surface-bright">
        <div className="flex items-center gap-3">
          <Icon name="receipt_long" className="text-text-faint" />
          <h2 className="text-headline-md text-text-near-black tabular-nums">{review.ref}</h2>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-mono-eyebrow text-text-faint uppercase">Match score</span>
          <Badge tone={scoreTone(review.score)} className="tabular-nums font-semibold">
            {review.score.toFixed(2)}
          </Badge>
        </div>
      </div>

      {/* Optional proprietorship callout */}
      {review.proprietor && (
        <div className="px-6 py-3 bg-surface-container-low border-b border-border-hairline flex items-center gap-2">
          <Icon name="info" className="text-secondary text-[16px]" />
          <span className="text-metadata text-on-surface-variant">
            <strong>Proprietorship detected.</strong> PAN holder: <em>{review.proprietor}</em>
          </span>
        </div>
      )}

      <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: diff + evidence */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <DiffPanel heading="Submitted by the supplier" tokens={review.submitted} side="submitted" />
            <DiffPanel heading="Name received from the bank" tokens={review.received} side="bank" />
          </div>

          <p className="text-metadata text-on-surface-variant italic border-l-2 border-border-strong pl-3">
            {review.summary}
          </p>

          {review.aiAnalysis && (
            <AiCard title="AI analysis" className="shadow-none">
              <p className="text-body-base text-on-surface-variant">{review.aiAnalysis}</p>
            </AiCard>
          )}

          <div className="grid grid-cols-2 md:grid-cols-3 gap-y-4 gap-x-6 pt-4 border-t border-border-hairline">
            {review.details.map((field) => (
              <Field key={field.label} label={field.label} value={field.value} mono={field.mono} />
            ))}
          </div>
        </div>

        {/* Right: decision form */}
        <DecisionPanel review={review} />
      </div>
    </Card>
  );
}

// --- Screen ---------------------------------------------------------------

export default function NameMatchReview() {
  return (
    <AppShell activeNav="Assessments">
      <div className="flex-grow p-margin-mobile md:p-margin-desktop space-y-gutter max-w-7xl mx-auto w-full">
        <header className="border-b border-border-hairline pb-6">
          <div className="flex items-center gap-3">
            <h1 className="text-display-h1-mobile md:text-display-h1 text-text-near-black">Name match review</h1>
            <Badge tone="neutral" className="tabular-nums">
              {REVIEWS.length} pending
            </Badge>
          </div>
          <p className="text-body-base text-on-surface-variant mt-1 max-w-3xl">
            The name on the remitting account did not clearly match what was submitted. Your call.
          </p>
        </header>

        <div className="flex flex-col gap-gutter">
          {REVIEWS.map((review) => (
            <MatchReviewCard key={review.ref} review={review} />
          ))}
        </div>
      </div>
    </AppShell>
  );
}
