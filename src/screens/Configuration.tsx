import { useState } from 'react';
import { Icon } from '../components/Icon';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { SelectField } from '../components/SelectField';
import { AppShell } from '../components/shells/AppShell';

/**
 * Configuration — operational settings / policy decisions form.
 * Composed from the shared library (AppShell + Card + SelectField + Button + Badge).
 * These are editable config rows, not code: each takes effect on the next request.
 */

// --- Types & data (would come from your API layer) ------------------------

interface PolicyDecision {
  key: string;
  description: string;
  options: string[];
  defaultValue: string;
  rationale: string;
}

export const POLICY_DECISIONS: PolicyDecision[] = [
  {
    key: 'TRANSFER_TIMEOUT_ACTION',
    description:
      'Action to take when a bank transfer exceeds standard processing time without confirmation.',
    options: ['REVERT', 'HOLD_MANUAL_REVIEW', 'PROCEED_AT_RISK'],
    defaultValue: 'REVERT',
    rationale:
      'If a transfer times out, REVERT cancels the transaction to prevent limbo states. Changing this to HOLD routes it to the ops queue.',
  },
];

// --- Regions --------------------------------------------------------------

function PolicyRow({ decision }: { decision: PolicyDecision }) {
  const [value, setValue] = useState(decision.defaultValue);
  const [saving, setSaving] = useState(false);
  const [overridden, setOverridden] = useState(false);
  const [showRationale, setShowRationale] = useState(false);

  const handleSave = () => {
    setSaving(true);
    // would come from your API layer
    setTimeout(() => {
      setSaving(false);
      setOverridden(value !== decision.defaultValue);
    }, 800);
  };

  return (
    <div className="p-6 hover:bg-surface-bright transition-colors flex flex-col lg:flex-row lg:items-start gap-4 lg:gap-8 group">
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <code className="text-tabular-mono tabular-nums text-secondary">{decision.key}</code>
          <Badge tone={overridden ? 'warning' : 'neutral'}>{overridden ? 'overridden' : 'default'}</Badge>
        </div>
        <p className="text-body-base text-on-surface-variant">{decision.description}</p>
      </div>

      <div className="flex-shrink-0 w-full lg:w-72 flex flex-col gap-2">
        <div className="flex gap-2 items-end">
          {/* Compact inline control: label is accessible but visually hidden to match the row layout */}
          <SelectField
            label={decision.key}
            id={decision.key}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            options={decision.options.map((o) => ({ value: o, label: o }))}
            className="flex-1 [&_label]:sr-only"
          />
          <Button variant="secondary" size="sm" onClick={handleSave} disabled={saving} className="h-[42px]">
            {saving ? 'Saving…' : 'Save'}
          </Button>
        </div>

        {/* AI helper (unique inline rationale — kept local) */}
        <button
          type="button"
          onClick={() => setShowRationale((v) => !v)}
          className="text-left flex items-center gap-1.5 text-metadata text-primary opacity-0 group-hover:opacity-100 transition-opacity w-fit"
        >
          <Icon name="auto_awesome" fill className="text-primary text-[14px]" />
          Explain this setting
        </button>
        {showRationale && (
          <div className="bg-surface-pure border-l-4 border-primary-container p-3 mt-1 shadow-card rounded-r-lg text-body-base text-on-surface-variant">
            <div className="font-semibold text-primary-container mb-1 flex items-center gap-1">
              <Icon name="robot_2" className="text-[16px]" />
              AI Rationale
            </div>
            {decision.rationale}
          </div>
        )}
      </div>
    </div>
  );
}

function PolicyDecisionsCard() {
  return (
    <Card as="section" className="flex flex-col">
      <div className="bg-surface-container-low px-6 py-4 border-b border-border-hairline">
        <h2 className="text-headline-md text-text-near-black">Policy decisions</h2>
        <p className="text-metadata text-text-faint mt-1">The judgement calls.</p>
      </div>
      <div className="divide-y divide-border-hairline">
        {POLICY_DECISIONS.map((decision) => (
          <PolicyRow key={decision.key} decision={decision} />
        ))}
      </div>
    </Card>
  );
}

// --- Screen ---------------------------------------------------------------

export default function Configuration() {
  return (
    <AppShell activeNav="Settings">
      <div className="flex-1 overflow-y-auto w-full max-w-[1280px] mx-auto px-margin-mobile md:px-margin-desktop py-8 md:py-12 space-y-gutter">
        <header className="flex flex-col md:flex-row md:items-end justify-between border-b border-border-hairline pb-6 gap-4">
          <div>
            <h1 className="text-display-h1-mobile md:text-display-h1 text-text-near-black">Configuration</h1>
            <p className="text-body-base text-on-surface-variant mt-2 max-w-2xl">
              These are rows, not code. Changing one takes effect on the next request — no deploy.
            </p>
          </div>
        </header>

        <PolicyDecisionsCard />
      </div>
    </AppShell>
  );
}
