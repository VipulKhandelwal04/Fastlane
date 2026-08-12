import type { TextareaHTMLAttributes } from 'react';

/** Labeled <textarea> matching TextField's chrome + focus ring. */
interface TextAreaFieldProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  hint?: string;
  error?: boolean;
}

export function TextAreaField({ label, hint, error = false, id, className = '', rows = 3, ...rest }: TextAreaFieldProps) {
  const inputId = id ?? label.toLowerCase().replace(/\s+/g, '-');
  return (
    <div className="space-y-1">
      <label htmlFor={inputId} className="block text-body-base text-on-surface">
        {label}
      </label>
      <textarea
        id={inputId}
        rows={rows}
        className={`w-full text-body-base bg-surface-pure border rounded-lg px-3 py-2 text-on-surface placeholder:text-text-faint transition-colors focus:outline-none focus:border-primary-container focus:ring-1 focus:ring-primary-container ${
          error ? 'border-status-red' : 'border-border-hairline'
        } ${className}`}
        {...rest}
      />
      {hint && <p className="text-metadata text-secondary">{hint}</p>}
    </div>
  );
}
