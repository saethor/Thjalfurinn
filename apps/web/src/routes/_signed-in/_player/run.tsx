import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { createFileRoute, redirect } from '@tanstack/react-router';
import { useReducer } from 'react';
import { orpc } from '../../../lib/orpc.ts';
import { onScreen, usePausedWhenHidden, useSavedOnDevice, useTicking } from '../../../session-run/run-on-device.ts';
import { RunningScreen } from '../../../session-run/running-screen.tsx';
import { readSavedRun } from '../../../session-run/saved-run.ts';
import { ScoringScreen } from '../../../session-run/scoring-screen.tsx';
import { type SessionRun, sessionRun } from '../../../session-run/session-run.ts';

// The Session Run: the one run saved on this device, from the lead-in to the scoring screen. With
// no saved run there is nothing to show, so the Player goes home.
export const Route = createFileRoute('/_signed-in/_player/run')({
  loader: async () => {
    const saved = await readSavedRun();
    if (saved === null) throw redirect({ to: '/player' });
    return saved;
  },
  // Read once on the way in, never again while the run is on screen (it owns the run from then on),
  // and never reused on the next visit, when the saved run may be another one.
  staleTime: Number.POSITIVE_INFINITY,
  gcTime: 0,
  component: RunScreen,
  staticData: { page: 'album' },
});

function RunScreen() {
  const saved = Route.useLoaderData();
  return <Player key={saved.plan.id} saved={saved} />;
}

function Player({ saved }: { saved: SessionRun }) {
  const [run, dispatch] = useReducer(sessionRun, saved, onScreen);
  const session = useQuery(orpc.library.session.queryOptions({ input: { sessionId: run.plan.sessionId } }));

  const finishedRunSafe = useSavedOnDevice(run);
  usePausedWhenHidden(dispatch);
  useTicking(run, dispatch);

  if (run.phase === 'finished') {
    // The scoring screen shows once the run is safe in the outbox (ADR 0012).
    return finishedRunSafe ? <ScoringScreen run={run} exercises={session.data?.exercises ?? []} /> : null;
  }
  if (session.isError) {
    return (
      <p role="alert">
        <Trans>The Session couldn't be loaded. Try again.</Trans>
      </p>
    );
  }
  if (session.data === undefined) return null;
  return <RunningScreen run={run} dispatch={dispatch} name={session.data.name} exercises={session.data.exercises} />;
}
