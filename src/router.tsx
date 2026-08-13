import { lazy, Suspense } from 'react';
import { createBrowserRouter, Navigate, Outlet } from 'react-router-dom';
import { Icon } from './components/Icon';
import { SCREENS } from './screens/registry';
import { useDocumentTitle } from './useDocumentTitle';

const Gallery = lazy(() => import('./screens/Gallery'));

/** Shown while a route's chunk is fetched — same spinner + timing already used
 *  for in-flow async waits (see OnboardingSubmitting/OnboardingBanking), so a
 *  chunk load reads as the same kind of brief wait rather than a new pattern. */
function RouteFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <Icon name="progress_activity" className="animate-spin text-[28px] text-secondary" />
    </div>
  );
}

/** Root layout: no chrome of its own, just keeps the tab title in sync per route
 *  and gives every lazy-loaded screen one shared Suspense boundary to fall back to. */
function RootLayout() {
  useDocumentTitle();
  return (
    <Suspense fallback={<RouteFallback />}>
      <Outlet />
    </Suspense>
  );
}

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
      // Home is the Fastlane platform landing. The design-system gallery lives at /gallery.
      { path: '/', element: <Navigate to="/fastlane" replace /> },
      { path: '/gallery', element: <Gallery /> },
      ...SCREENS.map((s) => ({ path: s.path, element: s.element })),
    ],
  },
]);
