import '@thjalfurinn/ui/styles.css';
import { I18nProvider } from '@lingui/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createRouter, RouterProvider } from '@tanstack/react-router';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { startErrorReports } from './error-reports.ts';
import { activateRememberedLanguage } from './i18n/i18n.ts';
import { couldNotReach } from './offline/could-not-reach.ts';
import { startServiceWorker } from './offline/service-worker.ts';
import { routeTree } from './routeTree.gen.ts';

startErrorReports();

const i18n = activateRememberedLanguage();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Asked even with no wifi, as the service worker may answer from the device. When nothing
      // answers, the query fails at once rather than retrying, so a screen can say it needs a
      // connection (and a route guard isn't held up); it's asked again when the wifi is back.
      networkMode: 'offlineFirst',
      retry: (failures, error) => !couldNotReach(error) && failures < 3,
    },
  },
});

const router = createRouter({
  routeTree,
  context: { queryClient },
  defaultPreload: 'intent',
});

startServiceWorker(router);

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}

const root = document.getElementById('root');
if (!root) throw new Error('Missing #root element');

createRoot(root).render(
  <StrictMode>
    <I18nProvider i18n={i18n}>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </I18nProvider>
  </StrictMode>,
);
