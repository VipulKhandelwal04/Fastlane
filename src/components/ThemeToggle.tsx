import { Icon } from './Icon';
import { useTheme } from '../data/theme';

/**
 * Light/dark toggle. `onDark` is for placements on a solid primary-gradient
 * surface (AuthShell's brand panel, the FastlaneHome hero) where the default
 * on-surface-variant tone would be invisible.
 */
export function ThemeToggle({ onDark = false, className = '' }: { onDark?: boolean; className?: string }) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className={`p-2 rounded-lg transition-colors ${
        onDark
          ? 'text-on-primary hover:bg-on-primary/10'
          : 'text-secondary hover:text-primary hover:bg-surface-container-high'
      } ${className}`}
    >
      <Icon name={isDark ? 'light_mode' : 'dark_mode'} className="text-[20px]" />
    </button>
  );
}
