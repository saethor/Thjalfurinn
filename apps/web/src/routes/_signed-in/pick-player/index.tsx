import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { createFileRoute, Link } from '@tanstack/react-router';
import { orpc } from '../../../lib/orpc.ts';

// The Player Card picker: the family's Players, to enter Player Mode from the Parent home or to
// Switch Player from the Player Mode home (ADR 0011). Shown even when there is only one Player.
export const Route = createFileRoute('/_signed-in/pick-player/')({
  component: PickPlayer,
});

function PickPlayer() {
  const players = useQuery(orpc.family.players.queryOptions());

  return (
    <>
      <h1 className="text-4xl font-black uppercase">
        <Trans>Who's training?</Trans>
      </h1>
      {players.isError && (
        <p role="alert">
          <Trans>The Players couldn't be loaded. Try again.</Trans>
        </p>
      )}
      {players.data !== undefined && (
        <ul className="grid grid-cols-2 gap-4">
          {players.data.map((player) => (
            <li key={player.id}>
              <Link
                to="/pick-player/$playerId"
                params={{ playerId: player.id }}
                className="flex aspect-5/7 flex-col items-center justify-center gap-2 rounded-xl border-4 border-sticker-white bg-sticker-white p-4 text-print-ink shadow-md"
              >
                <span className="text-5xl font-black tabular-nums">{player.number}</span>
                <span className="text-center text-xl font-black uppercase">{player.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {/* The Parent home, or the Player Mode home: the guards send each mode to its own. */}
      <Link to="/" className="mt-auto self-start underline">
        <Trans>Back</Trans>
      </Link>
    </>
  );
}
