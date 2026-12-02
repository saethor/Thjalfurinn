import { Trans } from '@lingui/react/macro';
import type { QueryClient } from '@tanstack/react-query';
import { createRootRouteWithContext, Outlet, useRouter } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import { LanguagePicker } from '../i18n/language-picker.tsx';
import { useSendingKeptRuns } from '../session-run/sending.ts';

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: App,
  // Þjálfurinn couldn't be reached or failed.
  errorComponent: SomethingWentWrong,
});

function App() {
  // Finished runs waiting on the device are sent from every screen (ADR 0012).
  useSendingKeptRuns();
  return (
    <Page>
      <Outlet />
    </Page>
  );
}

function Page({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex items-center justify-between gap-4 px-5 py-4">
        {/* The brand is a name, the same in every language. */}
        <span className="font-black tracking-tight">Þjálfurinn</span>
        <LanguagePicker />
      </header>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 py-6">{children}</main>
    </div>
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
