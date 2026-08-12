import type { ReactNode } from 'react';

/** Eyebrow-label + value pair used across record/detail summaries. */
interface FieldProps {
  label: string;
  value?: ReactNode;
  mono?: boolean;
  children?: ReactNode;
}

export function Field({ label, value, mono = false, children }: FieldProps) {
  return (
    <div>
      <div className="text-mono-eyebrow text-text-faint mb-1 uppercase">{label}</div>
      <div className={`${mono ? 'tabular-nums' : ''} text-body-base text-text-near-black`}>{children ?? value}</div>
    </div>
  );
}
