import type { InputHTMLAttributes, ReactNode } from 'react';

/** Labeled, controlled text input with the shared focus ring + optional hint/error/adornment. */
interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  hint?: string;
  error?: boolean;
  trailing?: ReactNode;
}

export function TextField({ label, hint, error = false, trailing, id, className = '', ...rest }: TextFieldProps) {
  const inputId = id ?? label.toLowerCase().replace(/\s+/g, '-');
  return (
    <div className="space-y-1">
      <label htmlFor={inputId} className="block text-body-base text-on-surface">
        {label}
      </label>
      <div className="relative">
        <input
          id={inputId}
          className={`w-full text-body-base bg-surface-pure border rounded-lg px-3.5 py-2.5 text-on-surface placeholder:text-text-faint transition-colors focus:outline-none focus:border-primary-container focus:ring-1 focus:ring-primary-container ${
            error ? 'border-status-red' : 'border-border-hairline'
          } ${trailing ? 'pr-10' : ''} ${className}`}
          {...rest}
        />
        {trailing && (
          <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">{trailing}</div>
        )}
      </div>
      {hint && <p className="text-metadata text-secondary">{hint}</p>}
    </div>
  );
}
