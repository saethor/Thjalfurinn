import { Trans } from '@lingui/react/macro';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { orpc } from '../../../lib/orpc.ts';
import { PasskeyReminder } from '../../../sign-in/passkey.tsx';
import { signOut } from '../../../sign-in/sign-in.ts';

// The Parent home: their Players by name and shirt number, and the way to create one.
export const Route = createFileRoute('/_signed-in/_parent/')({
  component: ParentHome,
});

function ParentHome() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const players = useQuery(orpc.family.players.queryOptions());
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
        onClick={() => signingOut.mutate()}
      >
        <Trans>Sign out</Trans>
      </button>
      {signingOut.isError && (
        <p role="alert">
          <Trans>Signing out failed. Try again.</Trans>
        </p>
      )}
    </>
  );
}
