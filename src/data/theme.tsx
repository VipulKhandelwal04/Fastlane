import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

/**
 * App-wide color scheme. Source of truth for whether `<html>` carries the
 * `dark` class that every screen's Tailwind color token (see tailwind.config.js
 * + index.css) resolves against — there is no per-screen dark-mode wiring.
 *
 * Precedence: an explicit user choice (stored) always wins; absent that, it
 * follows the OS `prefers-color-scheme` live, so a user who never touches the
 * toggle still gets the right scheme and stays in sync if their OS changes it.
 */

export type Theme = 'light' | 'dark';

const STORAGE_KEY = 'nw-theme';

const readStored = (): Theme | null => {
  try {
    const stored = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
    return stored === 'light' || stored === 'dark' ? stored : null;
  } catch {
    return null;
  }
};

const systemPrefersDark = (): boolean =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches;

interface ThemeContextValue {
  theme: Theme;
  /** True once the user has explicitly picked a theme (vs. following the OS). */
  isExplicit: boolean;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  /** Drop the stored preference and go back to following the OS live. */
  followSystem: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: 'light',
  isExplicit: false,
  setTheme: () => {},
  toggleTheme: () => {},
  followSystem: () => {},
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [stored, setStored] = useState<Theme | null>(() => readStored());
  const [systemTheme, setSystemTheme] = useState<Theme>(() => (systemPrefersDark() ? 'dark' : 'light'));

  // Track the OS preference live, so an unset ("follow system") user is never stale.
  useEffect(() => {
    const mql = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemTheme(e.matches ? 'dark' : 'light');
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  const theme = stored ?? systemTheme;

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  const setTheme = (next: Theme) => {
    setStored(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* storage may be unavailable (private mode); theme still applies in-memory */
    }
  };

  const toggleTheme = () => setTheme(theme === 'dark' ? 'light' : 'dark');

  const followSystem = () => {
    setStored(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
  };

  const value: ThemeContextValue = { theme, isExplicit: stored !== null, setTheme, toggleTheme, followSystem };
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
