import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import { router } from './router';
import { ThemeProvider } from './data/theme';
import { RoleProvider } from './data/roles';
import { OnboardingProvider } from './data/onboardingProgress';
import { SupplierProvider } from './data/supplier';
import { SupportTicketsProvider } from './data/supportTickets';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <RoleProvider>
        <OnboardingProvider>
          <SupplierProvider>
            <SupportTicketsProvider>
              <RouterProvider router={router} />
            </SupportTicketsProvider>
          </SupplierProvider>
        </OnboardingProvider>
      </RoleProvider>
    </ThemeProvider>
  </StrictMode>,
);
