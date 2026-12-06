import { Trans } from '@lingui/react/macro';
import type { QueryClient } from '@tanstack/react-query';
import { createRootRouteWithContext, Link, Outlet, useMatches, useRouter } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import { Lockup } from '../brand/wordmark.tsx';
import { LanguagePicker } from '../i18n/language-picker.tsx';
import { useSendingOutbox } from '../session-run/sending.ts';

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: App,
  // Þjálfurinn couldn't be reached or failed.
  errorComponent: SomethingWentWrong,
});

function App() {
  // Finished runs waiting on the device are sent from every screen (ADR 0012).
  useSendingOutbox();
  return (
    <Page>
      <Outlet />
    </Page>
  );
}

function Page({ children }: { children: ReactNode }) {
  // A screen held to a phone's width unless its route says otherwise.
  const page = useMatches({ select: (matches) => matches.findLast((match) => match.staticData.page)?.staticData.page });
  const centredLogo = useMatches({ select: (matches) => matches.some((match) => match.staticData.logo === 'centred') });
  if (page === 'album') {
    return (
      <main className="flex min-h-dvh flex-col gap-6 px-5 py-6 sm:gap-[3vh] sm:px-[3vw] sm:py-[4vh]">
        <HomeLockup />
        {children}
      </main>
    );
  }
  const wide = page === 'wide';
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex items-center justify-between gap-4 px-5 pt-5 pb-2">
        {centredLogo ? <span /> : <HomeLockup />}
        <LanguagePicker />
      </header>
      <main
        className={`mx-auto flex w-full flex-1 flex-col gap-6 px-5 py-6 ${wide ? 'max-w-[1360px] md:gap-8 md:px-8' : 'max-w-md'}`}
      >
        {children}
      </main>
    </div>
  );
}

/** The app's name in the top-left corner, the way home. */
function HomeLockup() {
  return (
    // Above the page, so Steini flying in from the sign-in screen passes over it.
    <Link to="/" className="relative z-10 self-start rounded-[6px] text-[clamp(17px,4.6vw,22px)]">
      <Lockup travels />
    </Link>
  );
}

function SomethingWentWrong() {
  const router = useRouter();

  return (
    <Page>
      <p role="alert">
        <Trans>Something went wrong.</Trans>
      </p>
      <button type="button" className="self-start underline" onClick={() => void router.invalidate()}>
        <Trans>Try again</Trans>
      </button>
    </Page>
  );
}
