import { Plural, Trans, useLingui } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { createFileRoute, Link } from '@tanstack/react-router';
import { formatDuration } from '@thjalfurinn/ui/lib/format';
import { useEffect, useState } from 'react';
import { reportError } from '../../../error-reports.ts';
import { type Difficulty, difficultyNames } from '../../../i18n/difficulty-names.ts';
import { localized } from '../../../i18n/localized.ts';
import { bigAction, lift } from '../../../lib/lift.ts';
import { orpc } from '../../../lib/orpc.ts';
import { lastDeviceQuery } from '../../../offline/on-device.ts';
import { deviceQuery } from '../../../player-mode/device-query.ts';
import { scoreboardQuery } from '../../../progress/kept-scoreboard.ts';
import { LockIcon, OpenLockIcon } from '../../../progress/lock-icons.tsx';
import { isLocked, type OpenDifficulties } from '../../../progress/locks.ts';
import { isNew } from '../../../progress/new-sessions.ts';
import { Scoreboard } from '../../../progress/scoreboard.tsx';
import { markSeen, seenDifficultyQuery } from '../../../progress/seen-difficulty.ts';
import { useLastIntensity } from '../../../session-run/last-intensity.ts';
import { Minis } from '../../../session-run/minis.tsx';
import { outboxQuery } from '../../../session-run/outbox-store.ts';
import { useParentMustSignIn } from '../../../session-run/parent-must-sign-in.ts';
import { savedRunQuery } from '../../../session-run/saved-run.ts';
import { sessionLength } from '../../../session-run/session-length.ts';
import { signedInQuery } from '../../../sign-in/signed-in.ts';

// The Player Mode home: who is training on this device, their scoreboard, the way to their Player
// Card, the built-in Session cards (locked ones taped over), and Switch Player for a sibling. Once
// the Parent's session has ended with runs waiting, it stays, saying a Parent needs to sign in, with
// the way to (story 88).
export const Route = createFileRoute('/_signed-in/_player/player')({
  component: PlayerModeHome,
  staticData: { page: 'album' },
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
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="flex items-baseline gap-3">
          <span className="num text-5xl">{player.number}</span>
          <span className="wide text-3xl">{player.name}</span>
        </h1>
        {!signedOut && (
          <Link
            to="/card"
            className={`wide rounded-full bg-print-ink px-6 py-3 text-tier-silfur ${lift} transition-transform hover:-translate-y-0.5`}
          >
            <Trans>Player Card</Trans>
          </Link>
        )}
      </header>
      {signedOut ? <ParentMustSignIn /> : <Training playerId={player.id} />}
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

function Training({ playerId }: { playerId: string }) {
  const saved = useQuery(savedRunQuery);
  const { data: outbox = [] } = useQuery(outboxQuery);
  const parentMustSignIn = useParentMustSignIn();
  // Asked again each time the home opens; with no wifi, the last answer kept here (ADR 0020).
  const scoreboard = useQuery(scoreboardQuery(playerId));
  // What was open when the Player last looked, read as the home opens: newer cards carry "Nýtt".
  const seen = useQuery(seenDifficultyQuery(playerId));
  // Taps on a locked card: each pulses the Næst opnast cell again.
  const [lockedTaps, setLockedTaps] = useState(0);
  const openIsKnown = !scoreboard.isPending && seen.isSuccess;
  const open = scoreboard.data?.difficulties.open ?? 'beginner';

  // The Player now sees what's open, so the device remembers it (it only ever moves up).
  useEffect(() => {
    if (openIsKnown) markSeen(playerId, open).catch(reportError);
  }, [openIsKnown, playerId, open]);

  return (
    <>
      {scoreboard.data && (
        <Scoreboard scoreboard={scoreboard.data} layout="band" lockedTaps={lockedTaps} celebrateWeek={false} />
      )}
      {/* The Parent's session ended while runs wait: they only send once the Parent signs in (ADR 0012). */}
      {parentMustSignIn && outbox.some((run) => run.status === 'waiting') && (
        <p role="alert" className="text-xl font-bold">
          <Trans>A Parent needs to sign in</Trans>
        </p>
      )}
      {saved.data && (
        <Link to="/run" className={`self-start ${bigAction}`}>
          <Trans>Continue the run</Trans>
        </Link>
      )}
      {/* Until the device knows what's open, fresh or kept, no card shows as open or locked. */}
      {openIsKnown && (
        <SessionCards
          open={scoreboard.data?.difficulties ?? null}
          seen={seen.data ?? null}
          onLockedTap={() => setLockedTaps((taps) => taps + 1)}
        />
      )}
      <nav className="mt-auto flex flex-wrap items-center gap-x-6 gap-y-3 pt-2">
        {/* Hidden during a run: the run belongs to this Player. */}
        {saved.data === null && (
          <Link to="/pick-player" className="wide rounded-full bg-sticker-white px-5 py-2.5 text-sm text-print-ink">
            <Trans>Switch Player</Trans>
          </Link>
        )}
        <Link to="/leave-player-mode" className="font-bold text-cobalt-ink-tint underline">
          <Trans>Leave Player Mode</Trans>
        </Link>
      </nav>
    </>
  );
}

function SessionCards({
  open,
  seen,
  onLockedTap,
}: {
  open: OpenDifficulties | null;
  seen: Difficulty | null;
  onLockedTap: () => void;
}) {
  const { i18n, t } = useLingui();
  const sessions = useQuery(orpc.library.sessions.queryOptions());
  const intensity = useLastIntensity();
  // The locked card last tapped, and which tap, so a second tap wiggles it again.
  const [tapped, setTapped] = useState<{ id: string; tap: number } | null>(null);

  if (sessions.isError) {
    return (
      <p role="alert">
        <Trans>The Sessions couldn't be loaded. Try again.</Trans>
      </p>
    );
  }
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
      {sessions.data?.map((session) => {
        const count = session.exerciseIds.length;
        const length = formatDuration(sessionLength(count, intensity));
        const name = localized(session.name, i18n.locale);
        const difficulty = i18n._(difficultyNames[session.difficulty]);

        if (isLocked(session.difficulty, open)) {
          const wiggling = tapped?.id === session.id;
          return (
            <li
              key={wiggling ? `${session.id}-${tapped.tap}` : session.id}
              className={wiggling ? 'motion-safe:animate-wiggle' : undefined}
            >
              {/* Not a link: a locked Session has no start screen. A tap shows the way to open it. */}
              <button
                type="button"
                aria-label={t`${name}, locked until ${difficulty} opens`}
                onClick={() => {
                  setTapped({ id: session.id, tap: (tapped?.tap ?? 0) + 1 });
                  onLockedTap();
                }}
                className="relative flex h-full w-full flex-col gap-3 overflow-hidden rounded-[14px] bg-sticker-white/35 p-4 text-left text-album-cobalt-deep"
              >
                <span className="wide text-2xl leading-none">{name}</span>
                <Minis exerciseSkills={session.exerciseSkills} />
                <span className="text-sm font-bold tabular-nums">
                  <Plural value={count} one="# Exercise" other="# Exercises" /> · {length}
                </span>
                {/* Over the minis and the meta line, so the card's name stays readable above it. */}
                <span className="tape wide absolute inset-x-[-10%] top-[68%] flex -translate-y-1/2 -rotate-3 items-center justify-center gap-2 border-y-4 border-sticker-white py-2 text-xl text-sticker-white">
                  <LockIcon className="size-6" /> {difficulty}
                </span>
              </button>
            </li>
          );
        }
        const fresh = isNew(session.difficulty, { seen, open: open?.open ?? 'beginner' });
        return (
          <li key={session.id} className={fresh ? 'motion-safe:animate-slap' : undefined}>
            <Link
              to="/sessions/$sessionId"
              params={{ sessionId: session.id }}
              className={`relative flex h-full flex-col gap-3 rounded-[14px] bg-sticker-white p-4 text-album-cobalt ${lift} transition-transform hover:-translate-y-0.5`}
            >
              {fresh && (
                <span className="wide absolute -top-3 -left-2 flex -rotate-3 items-center gap-1 rounded-[6px] bg-print-ink px-2.5 py-1 text-sm text-sticker-white">
                  <OpenLockIcon className="size-4" /> <Trans>New</Trans>
                </span>
              )}
              <span className="wide text-2xl leading-none">{name}</span>
              <Minis exerciseSkills={session.exerciseSkills} />
              <span className="text-sm font-bold text-print-ink/70 tabular-nums">
                {difficulty} · <Plural value={count} one="# Exercise" other="# Exercises" /> · {length}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
