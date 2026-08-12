import { createBrowserRouter, Navigate, Outlet } from 'react-router-dom';
import Gallery from './screens/Gallery';
import { SCREENS } from './screens/registry';
import { useDocumentTitle } from './useDocumentTitle';

/** Root layout: no chrome of its own, just keeps the tab title in sync per route. */
function RootLayout() {
  useDocumentTitle();
  return <Outlet />;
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
