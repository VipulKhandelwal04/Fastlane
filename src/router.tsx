import { createBrowserRouter, Navigate } from 'react-router-dom';
import Gallery from './screens/Gallery';
import { SCREENS } from './screens/registry';

export const router = createBrowserRouter([
  // Home is the Fastlane platform landing. The design-system gallery lives at /gallery.
  { path: '/', element: <Navigate to="/fastlane" replace /> },
  { path: '/gallery', element: <Gallery /> },
  ...SCREENS.map((s) => ({ path: s.path, element: s.element })),
]);
