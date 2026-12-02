import { Trans, useLingui } from '@lingui/react/macro';
import { isDefinedError } from '@orpc/client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createFileRoute, Link, Navigate, useNavigate } from '@tanstack/react-router';
import { INTENSITY_SECONDS, type Intensity, intensities } from '@thjalfurinn/shared/contract';
import { formatDuration } from '@thjalfurinn/ui/lib/format';
import { intensityNames } from '../../../../i18n/intensity-names.ts';
import { localized } from '../../../../i18n/localized.ts';
import { lift } from '../../../../lib/lift.ts';
import { orpc } from '../../../../lib/orpc.ts';
import { timeZoneHere } from '../../../../lib/time-zone.ts';
import { couldNotReach } from '../../../../offline/could-not-reach.ts';
import { AnimationNotOnDevice, sessionOnDeviceQuery } from '../../../../offline/on-device.ts';
import { askToKeepStorage } from '../../../../offline/service-worker.ts';
import { deviceQuery } from '../../../../player-mode/device-query.ts';
import { ChevronIcon } from '../../../../players/chevron-icon.tsx';
import { scoreboardQuery } from '../../../../progress/kept-scoreboard.ts';
import { isLocked } from '../../../../progress/locks.ts';
import { Scoreboard } from '../../../../progress/scoreboard.tsx';
import { ExerciseStill, stickerTilt } from '../../../../session-run/exercise-still.tsx';
import { useLastIntensity } from '../../../../session-run/last-intensity.ts';
import { putOnScreen, savedRunQuery, saveRun } from '../../../../session-run/saved-run.ts';
import { sessionLength } from '../../../../session-run/session-length.ts';
import { startRun } from '../../../../session-run/session-run.ts';

type StartSearch = {
  /** The Intensity picked on this screen; the screen starts on the Player's last one without one. */
  intensity?: Intensity;
};

// The start screen: the scoreboard, what's coming in a Session, the Intensity to run it at, and
// Start. No points preview: the Daily Cap would make it wrong. A locked Session has none: opened by
// URL, it goes back to the home (ADR 0020). The lock is checked only here, before a run starts, so a
// run in progress is never stopped.
export const Route = createFileRoute('/_signed-in/_player/sessions/$sessionId')({
  validateSearch: (search: Record<string, unknown>): StartSearch => {
    const intensity = intensities.find((each) => each === search.intensity);
    return intensity === undefined ? {} : { intensity };
  },
  component: StartScreen,
  staticData: { page: 'album' },
});

/** A Session never opened on this device can't be read with no wifi. */
function needsConnection(session: { data: unknown; fetchStatus: string; isError: boolean; error: unknown }): boolean {
  if (session.data !== undefined) return false;
  return session.fetchStatus === 'paused' || (session.isError && couldNotReach(session.error));
}

function StartScreen() {
  const { i18n, t } = useLingui();
  const { sessionId } = Route.useParams();
  const lastIntensity = useLastIntensity();
  const { intensity = lastIntensity } = Route.useSearch();
  const session = useQuery(orpc.library.session.queryOptions({ input: { sessionId } }));
  const { data: device } = useQuery(deviceQuery);
  const playerId = device?.mode === 'player' ? device.player.id : null;
  // Asked again each time the screen opens; with no wifi, the last answer kept here.
  const scoreboard = useQuery({ ...scoreboardQuery(playerId ?? ''), enabled: playerId !== null });
  // Until the device knows what's open, fresh or kept, the Session isn't shown.
  const lockKnown = playerId !== null && !scoreboard.isPending;

  if (lockKnown && session.data && isLocked(session.data.difficulty, scoreboard.data?.difficulties ?? null)) {
    return <Navigate to="/player" replace />;
  }
  return (
    <>
      <Link
        to="/player"
        className="wide flex items-center gap-2 self-start rounded-full border-2 border-sticker-white/40 px-4 py-2 text-sm"
      >
        <ChevronIcon direction="back" className="size-4" />
        <Trans>Back</Trans>
      </Link>
      {scoreboard.data && (
        <Scoreboard scoreboard={scoreboard.data} layout="band" lockedTaps={0} celebrateWeek={false} />
      )}
      {needsConnection(session) && (
        <p role="alert">
          <Trans>Needs a connection</Trans>
        </p>
      )}
      {session.isError && !couldNotReach(session.error) && (
        <p role="alert">
          {isDefinedError(session.error) && session.error.code === 'SessionNotFound' ? (
            <Trans>This Session doesn't exist any more.</Trans>
          ) : (
            <Trans>The Session couldn't be loaded. Try again.</Trans>
          )}
        </p>
      )}
      {session.data !== undefined && lockKnown && (
        <>
          <h1 className="wide text-[clamp(32px,min(7vh,9vw),72px)] leading-[0.95] [overflow-wrap:anywhere]">
            {localized(session.data.name, i18n.locale)}
          </h1>
          <ol aria-label={t`Exercises`} className="grid max-w-[1000px] grid-cols-3 gap-4 sm:grid-cols-6">
            {session.data.exercises.map((exercise, index) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: a Session may repeat an Exercise, and its order never changes on this screen, so the place is the identity.
              <li key={`${index}-${exercise.id}`} className="min-w-0">
                <ExerciseStill
                  name={localized(exercise.text, i18n.locale).name}
                  skills={exercise.skills}
                  animation={exercise.animation}
                  tilt={stickerTilt(index)}
                />
              </li>
            ))}
          </ol>
          <div className="mt-auto flex flex-col gap-4">
            <div className="flex w-full max-w-[520px] flex-col gap-2">
              <IntensityPicker sessionId={sessionId} picked={intensity} />
              <p className="text-lg font-extrabold text-cobalt-ink-tint tabular-nums">
                <Total seconds={sessionLength(session.data.exercises.length, intensity)} />
              </p>
            </div>
            <Start session={session.data} intensity={intensity} />
          </div>
        </>
      )}
    </>
  );
}

const startClassName = `${lift} wide flex w-fit items-center gap-3 rounded-[14px] bg-sticker-white px-8 py-4 text-3xl text-album-cobalt transition-transform enabled:hover:-translate-y-0.5 disabled:opacity-40`;

/**
 * Start saves a new run on the device and opens it, with the lead-in. Only one run exists at a time:
 * while one is saved, the Player continues or stops it first.
 */
function Start({ session, intensity }: { session: { id: string; exercises: { id: string }[] }; intensity: Intensity }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const saved = useQuery(savedRunQuery);
  const { data: device } = useQuery(deviceQuery);
  // The run must not break halfway if the wifi drops: Start waits until the Session is kept here.
  const onDevice = useQuery(sessionOnDeviceQuery(session.id));
  const start = useMutation({
    mutationFn: async () => {
      if (device?.mode !== 'player') throw new Error('Start was pressed outside Player Mode.');
      askToKeepStorage();
      const run = startRun(
        {
          id: crypto.randomUUID(),
          playerId: device.player.id,
          parentId: device.parentId,
          sessionId: session.id,
          intensity,
          exerciseIds: session.exercises.map((exercise) => exercise.id),
          timeZone: timeZoneHere(),
        },
        Date.now(),
      );
      await saveRun(run);
      putOnScreen(run);
      queryClient.setQueryData(savedRunQuery.queryKey, run);
    },
    onSuccess: async () => {
      await navigate({ to: '/run' });
    },
  });

  if (saved.data) {
    return (
      <div className="flex flex-col gap-3">
        <p role="status">
          <Trans>A run is waiting. Continue it or stop it before starting another.</Trans>
        </p>
        <Link to="/run" className={startClassName}>
          <Trans>Continue the run</Trans>
        </Link>
      </div>
    );
  }
  return (
    <>
      <button
        type="button"
        disabled={saved.isPending || device?.mode !== 'player' || !onDevice.isSuccess || start.isPending}
        onClick={() => start.mutate()}
        className={startClassName}
      >
        <PlayIcon className="size-7" />
        {onDevice.isSuccess ? <Trans>Start</Trans> : <Trans>Loading…</Trans>}
      </button>
      {onDevice.isError && (
        <p role="alert">
          {couldNotReach(onDevice.error) || onDevice.error instanceof AnimationNotOnDevice ? (
            <Trans>Needs a connection</Trans>
          ) : (
            <Trans>The Session couldn't be loaded. Try again.</Trans>
          )}
        </p>
      )}
      {start.isError && (
        <p role="alert">
          <Trans>The run couldn't be started. Try again.</Trans>
        </p>
      )}
    </>
  );
}

function Total({ seconds }: { seconds: number }) {
  const length = formatDuration(seconds);
  return <Trans>Total {length}</Trans>;
}

/** Létt, Miðlungs or Erfitt, each with its work and rest times. The pick lives in the URL. */
function IntensityPicker({ sessionId, picked }: { sessionId: string; picked: Intensity }) {
  const { i18n } = useLingui();
  return (
    <fieldset className="flex rounded-xl bg-album-cobalt-deep p-1">
      <legend className="sr-only">
        <Trans>Intensity</Trans>
      </legend>
      {intensities.map((intensity) => {
        const work = formatDuration(INTENSITY_SECONDS[intensity].work);
        const rest = formatDuration(INTENSITY_SECONDS[intensity].rest);
        const isPicked = intensity === picked;
        return (
          <Link
            key={intensity}
            to="/sessions/$sessionId"
            params={{ sessionId }}
            search={{ intensity }}
            replace
            aria-current={isPicked ? 'true' : undefined}
            className={`flex flex-1 flex-col items-center rounded-[9px] px-1.5 py-2.5 leading-tight ${isPicked ? 'bg-sticker-white text-album-cobalt' : ''}`}
          >
            <span className="font-extrabold">{i18n._(intensityNames[intensity])}</span>
            <span className={`text-xs font-semibold tabular-nums ${isPicked ? '' : 'text-cobalt-ink-tint'}`}>
              <Trans>
                {work} work · {rest} rest
              </Trans>
            </span>
          </Link>
        );
      })}
    </fieldset>
  );
}

function PlayIcon({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path d="M7 4.8v14.4c0 .8.9 1.3 1.6.8l11-7.2a1 1 0 0 0 0-1.6l-11-7.2C7.9 3.5 7 4 7 4.8z" fill="currentColor" />
    </svg>
  );
}
