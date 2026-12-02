import { Plural, Trans } from '@lingui/react/macro';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { orpc } from '../../../lib/orpc.ts';
import { deviceQuery } from '../../../player-mode/device-query.ts';
import { outboxQuery } from '../../../session-run/outbox-store.ts';
import { PasskeyReminder } from '../../../sign-in/passkey.tsx';
import { signOut } from '../../../sign-in/sign-in.ts';

// The Parent home: their Players by name and shirt number, and the way to create one.
export const Route = createFileRoute('/_signed-in/_parent/')({
  component: ParentHome,
});

/** How many of the signed-in Parent's finished runs are waiting to be sent, and how many were rejected. */
function useOutboxCounts() {
  const { data: device } = useQuery(deviceQuery);
  const { data: outbox = [] } = useQuery(outboxQuery);
  const theirs = outbox.filter((run) => run.parentId === device?.parentId);
  return {
    waiting: theirs.filter((run) => run.status === 'waiting').length,
    failed: theirs.filter((run) => run.status === 'failed').length,
  };
}

function ParentHome() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const players = useQuery(orpc.family.players.queryOptions());
  const counts = useOutboxCounts();
  // Signing out with runs waiting asks first: they stay on the device, but only send once this
  // Parent signs in here again (ADR 0012).
  const [askingToSignOut, setAskingToSignOut] = useState(false);
  const signingOut = useMutation({
    mutationFn: signOut,
    onSuccess: async () => {
      // Nothing read for this Parent may outlive their session on this device.
      queryClient.clear();
      await navigate({ to: '/sign-in' });
    },
  });

  return (
    <>
      <PasskeyReminder />
      {counts.failed > 0 && (
        <p role="alert">
          <Plural
            value={counts.failed}
            one="# finished run couldn't be counted. It has been reported."
            other="# finished runs couldn't be counted. They have been reported."
          />
        </p>
      )}
      <h1 className="text-4xl font-black">
        <Trans>Your Players</Trans>
      </h1>
      {players.isError && (
        <p role="alert">
          <Trans>Your Players couldn't be loaded. Try again.</Trans>
        </p>
      )}
      {players.data?.length === 0 && (
        <p>
          <Trans>No Players yet. Create one so they can start training.</Trans>
        </p>
      )}
      {players.data !== undefined && players.data.length > 0 && (
        <ul className="flex flex-col gap-3">
          {players.data.map((player) => (
            <li key={player.id}>
              <Link
                to="/players/$playerId"
                params={{ playerId: player.id }}
                className="flex items-center gap-4 rounded-lg bg-sticker-white px-4 py-3 text-print-ink"
              >
                <span className="text-2xl font-black tabular-nums">{player.number}</span>
                <span className="font-extrabold">{player.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {players.data !== undefined && players.data.length > 0 && (
        <Link
          to="/pick-player"
          className="self-start rounded-full bg-sticker-white px-6 py-3 font-extrabold text-print-ink"
        >
          <Trans>Enter Player Mode</Trans>
        </Link>
      )}
      <Link
        to="/players/new"
        className="self-start rounded-full bg-sticker-white px-6 py-3 font-extrabold text-print-ink"
      >
        <Trans>Create Player</Trans>
      </Link>
      <Link to="/devices" className="mt-auto self-start underline">
        <Trans>Signed-in devices</Trans>
      </Link>
      <button
        type="button"
        className="self-start underline"
        disabled={signingOut.isPending}
        onClick={() => (counts.waiting > 0 ? setAskingToSignOut(true) : signingOut.mutate())}
      >
        <Trans>Sign out</Trans>
      </button>
      {askingToSignOut && (
        <div role="alertdialog" aria-labelledby="runs-waiting" className="flex flex-col gap-3">
          <p id="runs-waiting" className="font-extrabold">
            <Plural value={counts.waiting} one="# run hasn't been sent" other="# runs haven't been sent" />
          </p>
          <div className="flex gap-4">
            <button
              type="button"
              className="rounded-full bg-sticker-white px-6 py-3 font-extrabold text-print-ink"
              onClick={() => setAskingToSignOut(false)}
            >
              <Trans>Wait</Trans>
            </button>
            <button
              type="button"
              className="underline"
              disabled={signingOut.isPending}
              onClick={() => signingOut.mutate()}
            >
              <Trans>Sign out anyway</Trans>
            </button>
          </div>
        </div>
      )}
      {signingOut.isError && (
        <p role="alert">
          <Trans>Signing out failed. Try again.</Trans>
        </p>
      )}
    </>
  );
}
