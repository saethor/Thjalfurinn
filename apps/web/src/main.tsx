import '@thjalfurinn/ui/styles.css';
import { I18nProvider } from '@lingui/react';
import { ORPCError } from '@orpc/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createRouter, RouterProvider } from '@tanstack/react-router';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { noteSignInArrival } from './brand/arrival.ts';
import { startErrorReports } from './error-reports.ts';
import { activateRememberedLanguage } from './i18n/i18n.ts';
import { couldNotReach } from './offline/could-not-reach.ts';
import { startServiceWorker } from './offline/service-worker.ts';
import { routeTree } from './routeTree.gen.ts';

startErrorReports();

const i18n = activateRememberedLanguage();

function refused(error: unknown): boolean {
  return error instanceof ORPCError && error.status >= 400 && error.status < 500;
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Asked even with no wifi, as the service worker may answer from the device. When nothing
      // answers, the query fails at once rather than retrying, so a screen can say it needs a
      // connection (and a route guard isn't held up); it's asked again when the wifi is back.
      networkMode: 'offlineFirst',
      // A refusal (4xx, such as a session that has ended) is the server's answer: asking again won't change it.
      retry: (failures, error) => !couldNotReach(error) && !refused(error) && failures < 3,
    },
  },
});

// Before the router reads the address, which may carry a sign-in link's mark.
noteSignInArrival();

const router = createRouter({
  routeTree,
  context: { queryClient },
  defaultPreload: 'intent',
  // Moving to another screen cross-fades it and carries Steini to his place there. Changing only the
  // search (the Intensity picked on the start screen) isn't a new screen, so it doesn't fade.
  // Going back to the sign-in screen is a return, quicker than the way in.
  defaultViewTransition: {
    types: ({ pathChanged, toLocation }) => {
      if (!pathChanged) return false;
      return toLocation.pathname === '/sign-in' ? ['screen', 'return'] : ['screen'];
    },
  },
});

startServiceWorker(router);

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
  interface StaticDataRouteOption {
    /**
     * How the page holds the screen. Unsaid, it is held to a phone's width under the app's header.
     * `wide` lays out side by side on a wide screen. `album` is a Player Mode screen read from across
     * the room: the whole album page, edge to edge, with only the app's name above it.
     */
    page?: 'wide' | 'album';
    /** `centred`: the screen shows the app's name itself, big in the middle, so the header doesn't. */
    logo?: 'centred';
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
