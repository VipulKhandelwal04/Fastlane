import { useEffect } from 'react';
import { matchPath, useLocation } from 'react-router-dom';
import { SCREENS } from './screens/registry';

const SITE = 'Fastlane';
const HOME_TITLE = `${SITE} — Procurement platform`;

/**
 * Derives the browser-tab title from the current route. The registry already
 * names every screen, so we match the path against it (dynamic `:ref` segments
 * included) rather than hard-coding a title per screen. Falls back to the home
 * title — which mirrors the static `<title>` in index.html — for unmatched paths.
 */
function titleFor(pathname: string): string {
  if (pathname === '/fastlane') return HOME_TITLE;
  if (pathname === '/gallery') return `Design gallery · ${SITE}`;
  const screen = SCREENS.find((s) => matchPath(s.path, pathname));
  return screen ? `${screen.title} · ${SITE}` : HOME_TITLE;
}

/** Keeps `document.title` in sync with the active route. */
export function useDocumentTitle() {
  const { pathname } = useLocation();
  useEffect(() => {
    document.title = titleFor(pathname);
  }, [pathname]);
}
