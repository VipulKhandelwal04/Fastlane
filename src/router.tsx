import { createBrowserRouter } from 'react-router-dom';
import Gallery from './screens/Gallery';
import { SCREENS } from './screens/registry';

export const router = createBrowserRouter([
  { path: '/', element: <Gallery /> },
  ...SCREENS.map((s) => ({ path: s.path, element: s.element })),
]);
