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
      <h1 className="text-[clamp(30px,8.5vw,36px)] leading-[1.05] font-black text-balance uppercase">
        <Trans>Who's training?</Trans>
      </h1>
      {players.isError && (
        <p role="alert">
          <Trans>The Players couldn't be loaded. Try again.</Trans>
        </p>
      )}
      {players.data !== undefined && (
        <ul className="grid grid-cols-2 gap-[clamp(12px,4vw,16px)]">
          {players.data.map((player) => (
            <li key={player.id}>
              <Link
                to="/pick-player/$playerId"
                params={{ playerId: player.id }}
                className="grid aspect-5/6 grid-rows-[1fr_auto_1fr] place-items-center gap-1 rounded-[14px] bg-sticker-white p-3 text-print-ink shadow-[0_6px_14px_rgba(0,0,0,0.35),0_1px_2px_rgba(0,0,0,0.3)] sm:aspect-5/7"
              >
                {/* The number on the card's middle line, whatever the name's length, so the numbers line up. */}
                <span className="row-start-2 text-[clamp(44px,13vw,48px)] leading-none font-black tabular-nums [font-stretch:125%]">
                  {player.number}
                </span>
                <span className="row-start-3 self-start text-center text-[clamp(17px,5vw,20px)] leading-tight font-black text-balance uppercase">
                  {player.name}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {/* The Parent home, or the Player Mode home: the guards send each mode to its own. */}
      <Link to="/" className="mt-auto self-start rounded-full bg-sticker-white px-6 py-3 font-extrabold text-print-ink">
        <Trans>Back</Trans>
      </Link>
    </>
  );
}
