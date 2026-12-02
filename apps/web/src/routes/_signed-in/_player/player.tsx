import { Plural, Trans, useLingui } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { createFileRoute, Link } from '@tanstack/react-router';
import { formatDuration } from '@thjalfurinn/ui/lib/format';
import { difficultyNames } from '../../../i18n/difficulty-names.ts';
import { localized } from '../../../i18n/localized.ts';
import { orpc } from '../../../lib/orpc.ts';
import { lastDeviceQuery } from '../../../offline/on-device.ts';
import { deviceQuery } from '../../../player-mode/device-query.ts';
import { useLastIntensity } from '../../../session-run/last-intensity.ts';
import { outboxQuery } from '../../../session-run/outbox-store.ts';
import { useParentMustSignIn } from '../../../session-run/parent-must-sign-in.ts';
import { savedRunQuery } from '../../../session-run/saved-run.ts';
import { sessionLength } from '../../../session-run/session-length.ts';
import { signedInQuery } from '../../../sign-in/signed-in.ts';

// The Player Mode home: who is training on this device, the way to their Player Card, the built-in
// Session cards, and Switch Player for a sibling. Once the Parent's session has ended with runs
// waiting, it stays, saying a Parent needs to sign in, with the way to (story 88).
export const Route = createFileRoute('/_signed-in/_player/player')({
  component: PlayerModeHome,
});

function PlayerModeHome() {
  const { data: signedIn } = useQuery(signedInQuery);
  const signedOut = signedIn === false;
  const { data: device } = useQuery({ ...deviceQuery, enabled: !signedOut });
  // Signed out, the server won't say who was training here: the device kept its last answer.
  const { data: lastDevice } = useQuery({ ...lastDeviceQuery, enabled: signedOut });
  const shown = signedOut ? lastDevice : device;
  if (shown?.mode !== 'player') return null;
  const { player } = shown;

  return (
    <>
      <h1 className="flex items-baseline gap-4 font-black uppercase">
        <span className="text-5xl tabular-nums">{player.number}</span>
        <span className="text-4xl">{player.name}</span>
      </h1>
      {signedOut ? <ParentMustSignIn /> : <Training />}
    </>
  );
}

/** Nobody is signed in: the runs waiting send once the Parent signs in again (ADR 0012). */
function ParentMustSignIn() {
  return (
    <>
      <p role="alert" className="text-xl font-bold">
        <Trans>A Parent needs to sign in</Trans>
      </p>
      <Link to="/sign-in" className="self-start rounded-full bg-sticker-white px-6 py-3 font-extrabold text-print-ink">
        <Trans>Sign in</Trans>
      </Link>
    </>
  );
}

function Training() {
  const saved = useQuery(savedRunQuery);
  const { data: outbox = [] } = useQuery(outboxQuery);
  const parentMustSignIn = useParentMustSignIn();

  return (
    <>
      {/* The Parent's session ended while runs wait: they only send once the Parent signs in (ADR 0012). */}
      {parentMustSignIn && outbox.some((run) => run.status === 'waiting') && (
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
                {i18n._(difficultyNames[session.difficulty])} ·{' '}
                <Plural value={count} one="# Exercise" other="# Exercises" /> · {length}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
