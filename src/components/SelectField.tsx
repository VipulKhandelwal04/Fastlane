import type { SelectHTMLAttributes } from 'react';

/** Labeled <select> matching TextField's chrome + focus ring. */
interface Option {
  value: string;
  label: string;
}

interface SelectFieldProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  options: Option[];
  hint?: string;
  error?: boolean;
}

export function SelectField({ label, options, hint, error = false, id, className = '', ...rest }: SelectFieldProps) {
  const inputId = id ?? label.toLowerCase().replace(/\s+/g, '-');
  return (
    <div className="space-y-1">
      <label htmlFor={inputId} className="block text-body-base text-on-surface">
        {label}
      </label>
      <select
        id={inputId}
        className={`w-full text-body-base bg-surface-pure border rounded-lg px-3 py-2 text-on-surface transition-colors focus:outline-none focus:border-primary-container focus:ring-1 focus:ring-primary-container ${
          error ? 'border-status-red' : 'border-border-hairline'
        } ${className}`}
        {...rest}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {hint && <p className="text-metadata text-secondary">{hint}</p>}
    </div>
  );
}
