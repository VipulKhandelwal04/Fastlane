import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Icon } from './Icon';

/**
 * Canonical button. Design MD: solid #1d4ed8 (primary-container) primary,
 * white-on-fill, 8px radius (rounded-lg). One place, three variants.
 */
type Variant = 'primary' | 'secondary' | 'quiet';
type Size = 'sm' | 'md';

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-primary-container text-on-primary hover:bg-primary',
  secondary: 'bg-surface-pure border border-border-hairline text-text-near-black hover:bg-surface-container-low',
  quiet: 'bg-transparent text-secondary hover:bg-surface-container-low',
};

const SIZES: Record<Size, string> = {
  sm: 'px-3.5 py-2 text-metadata',
  md: 'px-5 py-2.5 text-body-base',
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  icon?: string;
  iconPosition?: 'left' | 'right';
  fullWidth?: boolean;
  children: ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  icon,
  iconPosition = 'left',
  fullWidth = false,
  className = '',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-[background-color,transform,box-shadow] duration-150 active:translate-y-px focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-container/50 ${VARIANTS[variant]} ${SIZES[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...rest}
    >
      {icon && iconPosition === 'left' && <Icon name={icon} className="text-[18px]" />}
      {children}
      {icon && iconPosition === 'right' && <Icon name={icon} className="text-[18px]" />}
    </button>
  );
}
