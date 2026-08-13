/**
 * Fastlane design system — refreshed.
 * Extracted ONCE and reused by every screen (this is the single layer that keeps
 * all screens visually consistent). Design language blends Airbnb's craft (warm
 * near-white canvas, warm-neutral ink, a single accent used scarcely, one subtle
 * shadow tier, soft radii, generous spacing) with a Headout-leaning indigo voltage.
 */
import forms from '@tailwindcss/forms';

/**
 * Every color below resolves through a CSS custom property (defined in
 * `src/index.css` under `:root` and `.dark`), not a fixed hex — that's what lets
 * `darkMode: 'class'` re-theme all 46 screens from one place instead of a `dark:`
 * variant on every className. The `<alpha-value>` placeholder is Tailwind's hook
 * for opacity modifiers (e.g. `border-primary/30`) to keep working through the
 * indirection. Add a token here AND a light+dark pair in index.css — never a
 * fixed hex per screen, same rule as before, just one layer deeper now.
 */
/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Fixed Fastlane brand indigo for the two always-on-brand gradients
        // (AuthShell panel, FastlaneHome hero) — never themed, see index.css.
        brand: 'rgb(var(--color-brand) / <alpha-value>)',
        // --- Warm neutral canvas & surfaces (Airbnb-leaning) ---
        background: 'rgb(var(--color-background) / <alpha-value>)',
        surface: 'rgb(var(--color-surface) / <alpha-value>)',
        'surface-pure': 'rgb(var(--color-surface-pure) / <alpha-value>)',
        'surface-sunken': 'rgb(var(--color-surface-sunken) / <alpha-value>)',
        'surface-bright': 'rgb(var(--color-surface-bright) / <alpha-value>)',
        'surface-dim': 'rgb(var(--color-surface-dim) / <alpha-value>)',
        'surface-tint': 'rgb(var(--color-surface-tint) / <alpha-value>)',
        'surface-container-lowest': 'rgb(var(--color-surface-container-lowest) / <alpha-value>)',
        'surface-container-low': 'rgb(var(--color-surface-container-low) / <alpha-value>)',
        'surface-container': 'rgb(var(--color-surface-container) / <alpha-value>)',
        'surface-container-high': 'rgb(var(--color-surface-container-high) / <alpha-value>)',
        'surface-container-highest': 'rgb(var(--color-surface-container-highest) / <alpha-value>)',
        'surface-variant': 'rgb(var(--color-surface-variant) / <alpha-value>)',
        // --- Accent: indigo voltage (Fastlane blue × Headout purple) ---
        primary: 'rgb(var(--color-primary) / <alpha-value>)',
        'primary-container': 'rgb(var(--color-primary-container) / <alpha-value>)',
        'primary-fixed': 'rgb(var(--color-primary-fixed) / <alpha-value>)',
        'primary-fixed-dim': 'rgb(var(--color-primary-fixed-dim) / <alpha-value>)',
        'on-primary': 'rgb(var(--color-on-primary) / <alpha-value>)',
        'on-primary-container': 'rgb(var(--color-on-primary-container) / <alpha-value>)',
        'on-primary-fixed': 'rgb(var(--color-on-primary-fixed) / <alpha-value>)',
        'on-primary-fixed-variant': 'rgb(var(--color-on-primary-fixed-variant) / <alpha-value>)',
        'inverse-primary': 'rgb(var(--color-inverse-primary) / <alpha-value>)',
        // `secondary` is the muted-grey text role; the -container tints are soft accent surfaces.
        secondary: 'rgb(var(--color-secondary) / <alpha-value>)',
        'secondary-container': 'rgb(var(--color-secondary-container) / <alpha-value>)',
        'secondary-fixed': 'rgb(var(--color-secondary-fixed) / <alpha-value>)',
        'secondary-fixed-dim': 'rgb(var(--color-secondary-fixed-dim) / <alpha-value>)',
        'on-secondary': 'rgb(var(--color-on-secondary) / <alpha-value>)',
        'on-secondary-container': 'rgb(var(--color-on-secondary-container) / <alpha-value>)',
        'on-secondary-fixed': 'rgb(var(--color-on-secondary-fixed) / <alpha-value>)',
        'on-secondary-fixed-variant': 'rgb(var(--color-on-secondary-fixed-variant) / <alpha-value>)',
        // --- Tertiary: warm amber accent (unchanged intent) ---
        tertiary: 'rgb(var(--color-tertiary) / <alpha-value>)',
        'tertiary-container': 'rgb(var(--color-tertiary-container) / <alpha-value>)',
        'tertiary-fixed': 'rgb(var(--color-tertiary-fixed) / <alpha-value>)',
        'tertiary-fixed-dim': 'rgb(var(--color-tertiary-fixed-dim) / <alpha-value>)',
        'on-tertiary': 'rgb(var(--color-on-tertiary) / <alpha-value>)',
        'on-tertiary-container': 'rgb(var(--color-on-tertiary-container) / <alpha-value>)',
        'on-tertiary-fixed': 'rgb(var(--color-on-tertiary-fixed) / <alpha-value>)',
        'on-tertiary-fixed-variant': 'rgb(var(--color-on-tertiary-fixed-variant) / <alpha-value>)',
        // --- Ink & lines (warm-neutral, never pure black) ---
        'on-surface': 'rgb(var(--color-on-surface) / <alpha-value>)',
        'on-surface-variant': 'rgb(var(--color-on-surface-variant) / <alpha-value>)',
        'inverse-surface': 'rgb(var(--color-inverse-surface) / <alpha-value>)',
        'inverse-on-surface': 'rgb(var(--color-inverse-on-surface) / <alpha-value>)',
        outline: 'rgb(var(--color-outline) / <alpha-value>)',
        'outline-variant': 'rgb(var(--color-outline-variant) / <alpha-value>)',
        'text-near-black': 'rgb(var(--color-text-near-black) / <alpha-value>)',
        'text-faint': 'rgb(var(--color-text-faint) / <alpha-value>)',
        'border-hairline': 'rgb(var(--color-border-hairline) / <alpha-value>)',
        'border-strong': 'rgb(var(--color-border-strong) / <alpha-value>)',
        // --- Semantic status (kept distinct from the accent) ---
        error: 'rgb(var(--color-error) / <alpha-value>)',
        'error-container': 'rgb(var(--color-error-container) / <alpha-value>)',
        'on-error': 'rgb(var(--color-on-error) / <alpha-value>)',
        'on-error-container': 'rgb(var(--color-on-error-container) / <alpha-value>)',
        'status-green': 'rgb(var(--color-status-green) / <alpha-value>)',
        'status-amber': 'rgb(var(--color-status-amber) / <alpha-value>)',
        'status-red': 'rgb(var(--color-status-red) / <alpha-value>)',
      },
      // Soft shape language — no hard corners on interactive elements.
      borderRadius: { DEFAULT: '0.5rem', lg: '0.75rem', xl: '1rem', '2xl': '1.25rem', full: '9999px' },
      spacing: {
        'grid-unit': '4px',
        gutter: '24px',
        'margin-mobile': '16px',
        'margin-desktop': '48px',
        'max-width-auth': '420px',
        'max-width-form': '640px',
        'max-width-supplier': '768px',
      },
      fontFamily: { sans: ['Inter', 'sans-serif'] },
      // Named text roles carry their own weight + line-height + tracking.
      fontSize: {
        'mono-eyebrow': ['11px', { lineHeight: '16px', letterSpacing: '0.05em', fontWeight: '600' }],
        // Full-bleed landing hero only (Fastlane home). Larger than display-h1's 32px app ceiling.
        'display-hero': ['52px', { lineHeight: '56px', letterSpacing: '-0.03em', fontWeight: '600' }],
        'display-hero-mobile': ['34px', { lineHeight: '40px', letterSpacing: '-0.02em', fontWeight: '600' }],
        'display-h1': ['32px', { lineHeight: '40px', letterSpacing: '-0.02em', fontWeight: '600' }],
        'display-h1-mobile': ['24px', { lineHeight: '32px', fontWeight: '600' }],
        'headline-md': ['18px', { lineHeight: '24px', fontWeight: '600' }],
        'body-base': ['14px', { lineHeight: '20px', fontWeight: '400' }],
        'tabular-mono': ['14px', { lineHeight: '20px', fontWeight: '400' }],
        metadata: ['12px', { lineHeight: '16px', fontWeight: '400' }],
        'status-label': ['12px', { lineHeight: '12px', fontWeight: '600' }],
      },
      // One subtle elevation tier + a hover lift (Airbnb-style; hairlines do most separation).
      boxShadow: {
        card: '0 1px 2px rgba(0, 0, 0, 0.04), 0 4px 16px rgba(0, 0, 0, 0.05)',
        'card-hover': '0 2px 8px rgba(0, 0, 0, 0.06), 0 14px 28px rgba(0, 0, 0, 0.08)',
      },
      keyframes: {
        shake: {
          '0%, 100%': { transform: 'translateX(0)' },
          '20%, 60%': { transform: 'translateX(-4px)' },
          '40%, 80%': { transform: 'translateX(4px)' },
        },
      },
      animation: { shake: 'shake 0.35s ease-in-out' },
    },
  },
  plugins: [forms],
};
