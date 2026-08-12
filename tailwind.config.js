/**
 * Fastlane design system — refreshed.
 * Extracted ONCE and reused by every screen (this is the single layer that keeps
 * all screens visually consistent). Design language blends Airbnb's craft (warm
 * near-white canvas, warm-neutral ink, a single accent used scarcely, one subtle
 * shadow tier, soft radii, generous spacing) with a Headout-leaning indigo voltage.
 */
import forms from '@tailwindcss/forms';

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // --- Warm neutral canvas & surfaces (Airbnb-leaning) ---
        background: '#fafaf9',
        surface: '#fafaf9',
        'surface-pure': '#ffffff',
        'surface-sunken': '#f4f4f2',
        'surface-bright': '#fafaf9',
        'surface-dim': '#e4e2df',
        'surface-tint': '#4f46e5',
        'surface-container-lowest': '#ffffff',
        'surface-container-low': '#f6f6f4',
        'surface-container': '#f0efec',
        'surface-container-high': '#eae8e4',
        'surface-container-highest': '#e4e2de',
        'surface-variant': '#e7e5e2',
        // --- Accent: indigo voltage (Fastlane blue × Headout purple) ---
        primary: '#4338ca',
        'primary-container': '#4f46e5',
        'primary-fixed': '#e0e7ff',
        'primary-fixed-dim': '#c7d2fe',
        'on-primary': '#ffffff',
        'on-primary-container': '#c7d2fe',
        'on-primary-fixed': '#1e1b4b',
        'on-primary-fixed-variant': '#3730a3',
        'inverse-primary': '#c7d2fe',
        // `secondary` is the muted-grey text role; the -container tints are soft accent surfaces.
        secondary: '#6a6a6a',
        'secondary-container': '#eef2ff',
        'secondary-fixed': '#eef2ff',
        'secondary-fixed-dim': '#c7d2fe',
        'on-secondary': '#ffffff',
        'on-secondary-container': '#4338ca',
        'on-secondary-fixed': '#1e1b4b',
        'on-secondary-fixed-variant': '#3730a3',
        // --- Tertiary: warm amber accent (unchanged intent) ---
        tertiary: '#7f2500',
        'tertiary-container': '#a73400',
        'tertiary-fixed': '#ffdbcf',
        'tertiary-fixed-dim': '#ffb59c',
        'on-tertiary': '#ffffff',
        'on-tertiary-container': '#ffc9b7',
        'on-tertiary-fixed': '#390c00',
        'on-tertiary-fixed-variant': '#832700',
        // --- Ink & lines (warm-neutral, never pure black) ---
        'on-surface': '#222222',
        'on-surface-variant': '#3f3f3f',
        'inverse-surface': '#292524',
        'inverse-on-surface': '#faf9f7',
        outline: '#8f8f8f',
        'outline-variant': '#d6d3d0',
        'text-near-black': '#222222',
        'text-faint': '#6f6f6f',
        'border-hairline': '#e7e5e1',
        'border-strong': '#d6d3d0',
        // --- Semantic status (kept distinct from the accent) ---
        error: '#ba1a1a',
        'error-container': '#ffdad6',
        'on-error': '#ffffff',
        'on-error-container': '#93000a',
        'status-green': '#15803d',
        'status-amber': '#a16207',
        'status-red': '#b91c1c',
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
