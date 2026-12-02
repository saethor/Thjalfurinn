import { Plural, Trans, useLingui } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { createFileRoute, Link } from '@tanstack/react-router';
import { formatDuration } from '@thjalfurinn/ui/lib/format';
import { localized } from '../../../i18n/localized.ts';
import { orpc } from '../../../lib/orpc.ts';
import { deviceQuery } from '../../../player-mode/device.ts';
import { useLastIntensity } from '../../../session-run/first-intensity.ts';
import { keptRunsQuery } from '../../../session-run/kept-runs.ts';
import { savedRunQuery } from '../../../session-run/saved-run.ts';
import { parentMustSignInQuery } from '../../../session-run/sending.ts';
import { sessionLength } from '../../../session-run/session-length.ts';

// The Player Mode home: who is training on this device, the way to their Player Card, the built-in
// Session cards, and Switch Player for a sibling.
export const Route = createFileRoute('/_signed-in/_player/player')({
  component: PlayerModeHome,
});

function PlayerModeHome() {
  const { data: device } = useQuery(deviceQuery);
  const saved = useQuery(savedRunQuery);
  const { data: kept = [] } = useQuery(keptRunsQuery);
  const { data: parentMustSignIn } = useQuery(parentMustSignInQuery);
  if (device?.mode !== 'player') return null;
  const { player } = device;

  return (
    <>
      <h1 className="flex items-baseline gap-4 font-black uppercase">
        <span className="text-5xl tabular-nums">{player.number}</span>
        <span className="text-4xl">{player.name}</span>
      </h1>
      {/* The Parent's session ended while runs wait: they only send once the Parent signs in (ADR 0012). */}
      {parentMustSignIn && kept.some((run) => run.status === 'waiting') && (
        <p role="alert" className="text-xl font-bold">
          <Trans>A Parent needs to sign in</Trans>
        </p>
      )}
      <Link
        to="/card"
        className="self-start rounded-full bg-print-ink px-6 py-3 font-extrabold text-tier-silfur uppercase shadow-[0_6px_14px_rgba(0,0,0,0.35),0_1px_2px_rgba(0,0,0,0.3)]"
      >
        <Trans>Player Card</Trans>
      </Link>
      {saved.data && (
        <Link
          to="/run"
          className="rounded-[14px] bg-sticker-white px-5 py-4 text-2xl font-black text-album-cobalt uppercase"
        >
          <Trans>Continue the run</Trans>
        </Link>
      )}
      <SessionCards />
      {/* Hidden during a run: the run belongs to this Player. */}
      {saved.data === null && (
        <Link
          to="/pick-player"
          className="mt-auto self-start rounded-full bg-sticker-white px-6 py-3 font-extrabold text-print-ink"
        >
          <Trans>Switch Player</Trans>
        </Link>
      )}
      <Link to="/leave-player-mode" className="self-start underline">
        <Trans>Leave Player Mode</Trans>
      </Link>
    </>
  );
}

function SessionCards() {
  const { i18n } = useLingui();
  const sessions = useQuery(orpc.library.sessions.queryOptions());
  const intensity = useLastIntensity();

  if (sessions.isError) {
    return (
      <p role="alert">
        <Trans>The Sessions couldn't be loaded. Try again.</Trans>
      </p>
    );
  }
  return (
    <ul className="flex flex-col gap-4">
      {sessions.data?.map((session) => {
        const count = session.exerciseIds.length;
        const length = formatDuration(sessionLength(count, intensity));
        return (
          <li key={session.id}>
            <Link
              to="/sessions/$sessionId"
              params={{ sessionId: session.id }}
              className="flex flex-col gap-1 rounded-[14px] bg-sticker-white px-5 py-4 text-album-cobalt shadow-[0_6px_14px_rgba(0,0,0,0.35),0_1px_2px_rgba(0,0,0,0.3)]"
            >
              <span className="text-2xl font-black uppercase">{localized(session.name, i18n.locale)}</span>
              <span className="font-bold tabular-nums">
                <Plural value={count} one="# Exercise" other="# Exercises" /> · {length}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
