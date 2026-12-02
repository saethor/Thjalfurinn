import { Trans, useLingui } from '@lingui/react/macro';
import type { ContractRouterClient } from '@orpc/contract';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { createFileRoute, redirect, useNavigate } from '@tanstack/react-router';
import type { Contract } from '@thjalfurinn/contract';
import { formatDuration, formatPoints } from '@thjalfurinn/ui/lib/format';
import { type ActionDispatch, type ReactNode, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { reportError } from '../../../error-reports.ts';
import { intensityNames } from '../../../i18n/intensity-names.ts';
import { localized } from '../../../i18n/localized.ts';
import { skillNames } from '../../../i18n/skill-names.ts';
import { tierNames } from '../../../i18n/tier-names.ts';
import { orpc } from '../../../lib/orpc.ts';
import { ExerciseFigure } from '../../../session-run/exercise-figure.tsx';
import { ExerciseStill } from '../../../session-run/exercise-still.tsx';
import { outboxQuery } from '../../../session-run/outbox-store.ts';
import { type AwardedRun, scoringChanges } from '../../../session-run/run-result.ts';
import {
  forgetSavedRun,
  hasBeenOnScreen,
  putOnScreen,
  readSavedRun,
  savedRunQuery,
  saveFinishedRun,
  saveRun,
} from '../../../session-run/saved-run.ts';
import { sendOutbox } from '../../../session-run/sending.ts';
import {
  completedSoFar,
  isCompleted,
  phaseProgress,
  runCounted,
  runFacts,
  type SessionRun,
  type SessionRunEvent,
  type SessionRunFacts,
  secondsLeft,
  sessionRun,
} from '../../../session-run/session-run.ts';
import { skillFills } from '../../../session-run/skill-hues.ts';
import { useWakeLock } from '../../../session-run/wake-lock.ts';

type PlayableExercise = Awaited<ReturnType<ContractRouterClient<Contract>['library']['session']>>['exercises'][number];
type Dispatch = ActionDispatch<[SessionRunEvent]>;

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
});

function RunScreen() {
  const saved = Route.useLoaderData();
  return <Player key={saved.plan.id} saved={saved} />;
}

/** A run this page didn't start was left behind by a closed tab: it comes back paused. */
function onScreen(saved: SessionRun): SessionRun {
  return hasBeenOnScreen(saved) ? saved : sessionRun(saved, { type: 'restored' });
}

function Player({ saved }: { saved: SessionRun }) {
  const [run, dispatch] = useReducer(sessionRun, saved, onScreen);
  const session = useQuery(orpc.library.session.queryOptions({ input: { sessionId: run.plan.sessionId } }));

  const finishedRunSaved = useSavedFinishedRun(run);
  usePausedWhenHidden(dispatch);
  useTicking(run, dispatch);

  if (run.phase === 'finished') {
    // The scoring screen shows once the run is safe in the outbox (ADR 0012).
    return finishedRunSaved ? <ScoringScreen run={run} exercises={session.data?.exercises ?? []} /> : null;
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

/**
 * Saves the run on the device as it goes. Once it has finished, its facts go to the outbox, which
 * then starts sending; returns whether that has happened.
 */
function useSavedFinishedRun(run: SessionRun): boolean {
  const queryClient = useQueryClient();
  const latest = useRef(run);
  latest.current = run;
  const [finishedRunSaved, setFinishedRunSaved] = useState(false);

  useEffect(() => {
    putOnScreen(run);
    if (run.phase !== 'finished') {
      saveRun(run).catch(reportError);
      return;
    }
    const keep = async () => {
      await saveFinishedRun(run);
      queryClient.setQueryData(savedRunQuery.queryKey, null);
      await queryClient.invalidateQueries({ queryKey: outboxQuery.queryKey });
      setFinishedRunSaved(true);
      await sendOutbox(queryClient, 'nudged');
    };
    keep().catch(reportError);
  }, [run, queryClient]);

  // Leaving the screen mid-run (the browser's back button) leaves the run paused.
  useEffect(
    () => () => {
      const left = sessionRun(latest.current, { type: 'paused', at: Date.now() });
      if (left.phase !== 'finished') saveRun(left).catch(reportError);
    },
    [],
  );
  return finishedRunSaved;
}

/** The run pauses by itself whenever the page is hidden or the tablet sleeps. */
function usePausedWhenHidden(dispatch: Dispatch) {
  useEffect(() => {
    const onHidden = () => {
      if (document.visibilityState === 'hidden') dispatch({ type: 'hidden', at: Date.now() });
    };
    document.addEventListener('visibilitychange', onHidden);
    window.addEventListener('pagehide', onHidden);
    return () => {
      document.removeEventListener('visibilitychange', onHidden);
      window.removeEventListener('pagehide', onHidden);
    };
  }, [dispatch]);
}

/** Once a second while running, so the saved run knows when it was last seen. */
function useTicking(run: SessionRun, dispatch: Dispatch) {
  const running = run.phase !== 'finished' && run.runningSince !== null;
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => dispatch({ type: 'ticked', at: Date.now() }), 1000);
    return () => window.clearInterval(timer);
  }, [running, dispatch]);
}

type RunningProps = {
  run: SessionRun;
  dispatch: Dispatch;
  name: { is: string; en?: string | undefined };
  exercises: PlayableExercise[];
};

/** DESIGN.md's Session Run: landscape, read from three metres, with only pause and skip. */
function RunningScreen({ run, dispatch, name, exercises }: RunningProps) {
  const { i18n, t } = useLingui();
  const wakeLockHeld = useWakeLock();
  const clock = useClock(run, dispatch);
  const exercise = exercises[run.exercise];
  if (exercise === undefined) return null;
  const paused = run.runningSince === null;
  const text = localized(exercise.text, i18n.locale);
  const rest = run.phase === 'rest';

  return (
    <div className="fixed inset-0 z-10 grid grid-cols-[47fr_53fr] grid-rows-[auto_1fr_auto] gap-x-[3.4vw] gap-y-[2.4vh] overflow-hidden bg-album-cobalt px-[3.4vw] py-[3.2vh]">
      <header className="col-span-2 flex items-center gap-[1.2vw] text-[clamp(16px,2.2vh,22px)]">
        <span className="font-extrabold tracking-[0.08em] uppercase">{localized(name, i18n.locale)}</span>
        <span className="rounded-lg bg-sticker-white px-[0.8em] py-[0.35em] font-black tracking-[0.06em] text-album-cobalt">
          {i18n._(intensityNames[run.plan.intensity])}
        </span>
        {!wakeLockHeld && (
          <span role="status" className="font-bold text-cobalt-ink-tint">
            <Trans>The screen may go to sleep</Trans>
          </span>
        )}
        <div className="ml-auto flex gap-[1.2vw]">
          <RoundButton label={t`Pause`} onClick={() => dispatch({ type: 'paused', at: Date.now() })}>
            <path d="M6 4.5h4v15H6zM14 4.5h4v15h-4z" fill="currentColor" />
          </RoundButton>
          <RoundButton label={t`Skip`} onClick={() => dispatch({ type: 'skipped', at: Date.now() })}>
            <path
              d="M4 5.6v12.8c0 .8.9 1.2 1.5.7l8.3-6.4a.9.9 0 0 0 0-1.4L5.5 4.9C4.9 4.4 4 4.8 4 5.6zM16 4.5h3.6v15H16z"
              fill="currentColor"
            />
          </RoundButton>
        </div>
      </header>

      <div className="aspect-[5/5.6] w-[min(100%,55vh)] -rotate-2 self-center justify-self-center rounded-[14px] bg-sticker-white p-2.5 text-print-ink shadow-[0_6px_14px_rgba(0,0,0,0.35),0_1px_2px_rgba(0,0,0,0.3)]">
        <div className="flex h-full flex-col overflow-hidden rounded-lg bg-album-cobalt-deep">
          <ExerciseFigure
            animation={exercise.animation}
            moving={run.phase === 'work' && !paused}
            className="min-h-0 w-full flex-1 px-[6%] pt-[8%] pb-[2%]"
          />
          <h1 className="bg-print-ink px-[0.4em] pt-[0.3em] pb-[0.34em] text-[clamp(30px,5.6vh,54px)] leading-none font-black text-sticker-white uppercase">
            {text.name}
          </h1>
        </div>
      </div>

      <section className="self-center">
        <p
          ref={clock.time}
          className={`text-[clamp(110px,25vh,210px)] leading-[0.86] font-black tracking-[-0.03em] tabular-nums [font-stretch:125%] ${rest ? 'text-skill-snerpa' : 'text-sticker-white'}`}
        />
        <PhaseLine run={run} name={text.name} />
        <ul className="mt-[1.6vh] flex max-w-[26ch] flex-col text-[clamp(20px,3.4vh,32px)] leading-[1.3] font-semibold">
          {text.steps.slice(0, 2).map((step) => (
            <li key={step} className="flex items-baseline gap-[0.5em]">
              <span aria-hidden="true" className="size-[0.5em] flex-none rounded-full bg-sticker-white" />
              {step}
            </li>
          ))}
        </ul>
        <ul className="mt-[2.2vh] flex gap-[0.6em] text-[clamp(14px,2.1vh,19px)]">
          {exercise.skills.map((skill) => (
            <li
              key={skill}
              className={`rounded-full px-[0.8em] py-[0.3em] font-extrabold text-print-ink ${skillFills[skill]}`}
            >
              {i18n._(skillNames[skill])}
            </li>
          ))}
        </ul>
        <div className="mt-[2.6vh] h-[1.2vh] min-h-2 w-[min(100%,560px)] overflow-hidden rounded-full bg-album-cobalt-deep">
          <span
            ref={clock.bar}
            className={`block h-full rounded-full ${rest ? 'bg-skill-snerpa' : 'bg-sticker-white'}`}
          />
        </div>
      </section>

      <Slots run={run} exercises={exercises} />
      {paused && <PauseScreen dispatch={dispatch} />}
    </div>
  );
}

/**
 * The countdown and the progress bar are drawn from the run's timestamps on every frame, so they
 * stay right on a slow tablet and paused time never shows. When a phase's time is up, the run is told.
 */
function useClock(run: SessionRun, dispatch: Dispatch) {
  const time = useRef<HTMLParagraphElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    let frame = 0;
    const onFrame = () => {
      const now = Date.now();
      const progress = phaseProgress(run, now);
      if (time.current) time.current.textContent = formatDuration(secondsLeft(run, now));
      if (bar.current) bar.current.style.width = `${progress * 100}%`;
      if (run.runningSince !== null && progress >= 1) dispatch({ type: 'ticked', at: now });
      frame = requestAnimationFrame(onFrame);
    };
    onFrame();
    return () => cancelAnimationFrame(frame);
  }, [run, dispatch]);
  return { time, bar };
}

/** Under the countdown: hidden during work; on rest and in the lead-in it names what's next. */
function PhaseLine({ run, name }: { run: SessionRun; name: string }) {
  const className = 'mt-[1.4vh] text-[clamp(22px,3.6vh,34px)] font-black uppercase [font-stretch:115%]';
  switch (run.phase) {
    case 'leadIn':
      return (
        <p className={className}>
          <Trans>Get ready · first {name}</Trans>
        </p>
      );
    case 'rest':
      return (
        <p className={`${className} text-skill-snerpa`}>
          <Trans>Rest · next {name}</Trans>
        </p>
      );
    case 'work':
    case 'finished':
      return null;
  }
}

/** The numbered slot strip: done, now, skipped and to come, with the next Exercise's name. */
function Slots({ run, exercises }: { run: SessionRun; exercises: PlayableExercise[] }) {
  const { i18n } = useLingui();
  const nextIndex = run.phase === 'work' ? run.exercise + 1 : null;
  const next = nextIndex === null ? undefined : exercises[nextIndex];
  const planned = run.plan.exerciseIds.length;
  const current = Math.min(run.exercise + 1, planned);

  return (
    <footer className="col-span-2 flex items-end gap-[1.1vw]">
      <ol className="flex gap-[1.1vw]">
        {run.plan.exerciseIds.map((id, index) => (
          <li
            // biome-ignore lint/suspicious/noArrayIndexKey: a Session may repeat an Exercise; the place is the identity.
            key={`${index}-${id}`}
            className={`grid aspect-5/6 w-[clamp(36px,5vw,64px)] place-items-center rounded-[10px] text-[clamp(16px,2.4vh,22px)] font-black ${slotLook(run, index)}`}
          >
            {index + 1}
          </li>
        ))}
      </ol>
      {next !== undefined && (
        <p className="ml-auto text-right text-[clamp(16px,2.4vh,22px)] font-bold tracking-widest text-cobalt-ink-tint uppercase">
          <Trans>Next</Trans>
          <b className="block text-[clamp(26px,4.6vh,42px)] font-black tracking-normal text-sticker-white normal-case [font-stretch:115%]">
            {localized(next.text, i18n.locale).name}
          </b>
        </p>
      )}
      <span className="sr-only">
        <Trans>
          Exercise {current} of {planned}
        </Trans>
      </span>
    </footer>
  );
}

function slotLook(run: SessionRun, index: number): string {
  if (run.phase === 'work' && index === run.exercise) return '-translate-y-1.5 border-[5px] border-sticker-white';
  if (index >= run.exercise) return 'border-[3px] border-dashed border-sticker-white/50 text-sticker-white/50';
  return completedSoFar(run, index)
    ? 'border-[3px] border-sticker-white bg-sticker-white text-album-cobalt'
    : 'border-[3px] border-sticker-white/25 text-sticker-white/35';
}

function RoundButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="grid size-[clamp(64px,10vh,96px)] place-items-center rounded-full border-4 border-sticker-white text-sticker-white hover:bg-sticker-white hover:text-album-cobalt"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" className="size-1/2">
        {children}
      </svg>
    </button>
  );
}

/** The pause screen: continue, or Stop, with no extra confirmation. A pause waits as long as needed. */
function PauseScreen({ dispatch }: { dispatch: Dispatch }) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="paused"
      className="fixed inset-0 z-20 flex flex-col items-center justify-center gap-[4vh] bg-album-cobalt-deep/95"
    >
      <h2 id="paused" className="text-[clamp(48px,10vh,96px)] font-black uppercase [font-stretch:125%]">
        <Trans>Paused</Trans>
      </h2>
      <div className="flex gap-[3vw]">
        <button
          type="button"
          onClick={() => dispatch({ type: 'resumed', at: Date.now() })}
          className="rounded-[14px] bg-sticker-white px-10 py-5 text-3xl font-black text-album-cobalt uppercase"
        >
          <Trans>Continue</Trans>
        </button>
        <button
          type="button"
          onClick={() => dispatch({ type: 'stopped', at: Date.now() })}
          className="rounded-[14px] border-4 border-sticker-white px-10 py-5 text-3xl font-black uppercase"
        >
          <Trans>Stop</Trans>
        </button>
      </div>
    </div>
  );
}

/**
 * The scoring screen: which Exercises were completed and whether the run counted, straight away and
 * offline. Display only: the server's derivation is the one that counts (ADR 0006). The points
 * follow in place once the run is recorded (ADR 0012).
 */
function ScoringScreen({ run, exercises }: { run: SessionRun; exercises: PlayableExercise[] }) {
  const { i18n, t } = useLingui();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  // The run no longer changes once finished, so neither do its facts.
  const facts = useMemo(() => runFacts(run), [run]);

  const done = async () => {
    await forgetSavedRun();
    queryClient.setQueryData(savedRunQuery.queryKey, null);
    await navigate({ to: '/player' });
  };

  return (
    <>
      <h1 className="text-4xl font-black uppercase">
        <Trans>Session over</Trans>
      </h1>
      {facts === null ? (
        <p>
          <Trans>No Exercise was completed, so this run wasn't kept.</Trans>
        </p>
      ) : (
        <>
          <p className="text-xl font-extrabold">
            {runCounted(facts) ? (
              <Trans>The run counted.</Trans>
            ) : (
              <Trans>The run didn't count: fewer than half the Exercises were completed.</Trans>
            )}
          </p>
          <ol className="grid grid-cols-3 gap-3" aria-label={t`Exercises completed`}>
            {facts.exercises.map((ran, index) => {
              const exercise = exercises[index];
              return (
                // biome-ignore lint/suspicious/noArrayIndexKey: a Session may repeat an Exercise; the place is the identity.
                <li key={`${index}-${ran.exerciseId}`}>
                  {isCompleted(ran) && exercise !== undefined ? (
                    <ExerciseStill
                      name={localized(exercise.text, i18n.locale).name}
                      skills={exercise.skills}
                      animation={exercise.animation}
                    />
                  ) : (
                    <div className="aspect-5/6 rounded-[10px] border-[3px] border-dashed border-sticker-white/50" />
                  )}
                </li>
              );
            })}
          </ol>
          <Points facts={facts} />
        </>
      )}
      <button
        type="button"
        onClick={() => void done()}
        className="self-start rounded-[14px] bg-sticker-white px-6 py-4 text-2xl font-black text-album-cobalt uppercase"
      >
        <Trans>Done</Trans>
      </button>
    </>
  );
}

/**
 * The run's points, once the outbox has sent it and Progress has awarded them, polling while they're
 * pending (ADR 0016). Until it's sent, it says why the points aren't there yet.
 */
function Points({ facts }: { facts: SessionRunFacts }) {
  const outbox = useQuery(outboxQuery);
  const waiting = outbox.data?.find((run) => run.facts.id === facts.id);
  // Out of the outbox means the server has it: an unsent run would be RunNotFound, not pending.
  const sent = outbox.isSuccess && waiting === undefined;
  const result = useQuery({
    ...orpc.progress.runResult.queryOptions({ input: { runId: facts.id } }),
    enabled: sent,
    refetchInterval: (query) => (query.state.data?.status === 'pending' ? 1000 : false),
  });

  if (waiting?.status === 'failed') {
    return (
      <p role="status" className="text-xl font-bold">
        <Trans>This run couldn't be counted.</Trans>
      </p>
    );
  }
  if (waiting !== undefined && waiting.failures > 0) {
    return (
      <p role="status" className="text-xl font-bold">
        <Trans>The points will show once the device is online.</Trans>
      </p>
    );
  }
  if (result.data?.status !== 'awarded') {
    return (
      <p role="status" className="text-xl font-bold">
        <Trans>Counting the points…</Trans>
      </p>
    );
  }
  return <Awarded result={result.data} />;
}

/** The Skill tallies, the total line, the Skill Ratings that rose, the Overall Rating and any new Tier (DESIGN.md). */
function Awarded({ result }: { result: AwardedRun }) {
  const { i18n, t } = useLingui();
  const { total, risen, overall, newTier } = scoringChanges(result);
  const points = formatPoints(total, i18n.locale);
  const rating = formatPoints(overall.rating, i18n.locale);
  const tier = newTier === null ? null : i18n._(tierNames[newTier]);

  return (
    <section
      aria-label={t`Points`}
      className="flex flex-col gap-4 border-t-2 border-dashed border-sticker-white/25 pt-4"
    >
      <ul className="flex flex-wrap gap-3">
        {result.points.map(({ skill, points: earned }) => (
          <li
            key={skill}
            className={`inline-flex items-baseline gap-[0.4em] rounded-xl px-[0.9em] py-[0.4em] text-[clamp(18px,2.6vh,24px)] font-extrabold text-print-ink ${skillFills[skill]}`}
          >
            {i18n._(skillNames[skill])}
            <b className="font-black [font-stretch:120%]">+{formatPoints(earned, i18n.locale)}</b>
          </li>
        ))}
      </ul>
      <p className="text-[clamp(20px,3vh,28px)] font-bold">
        {result.dailyCapReached ? (
          <Trans>
            <b className="text-[1.5em] font-black [font-stretch:120%]">{points}</b> Skill Points · Daily Cap reached,
            more tomorrow
          </Trans>
        ) : (
          <Trans>
            <b className="text-[1.5em] font-black [font-stretch:120%]">{points}</b> Skill Points
          </Trans>
        )}
      </p>
      {risen.length > 0 && (
        <ul className="flex flex-wrap gap-x-6 gap-y-2 text-xl font-bold" aria-label={t`Skill Ratings that went up`}>
          {risen.map(({ skill, rating: skillRating, by }) => (
            <li key={skill}>
              {i18n._(skillNames[skill])} {formatPoints(skillRating, i18n.locale)}{' '}
              <span className="rounded bg-sticker-white px-1.5 text-album-cobalt">
                +{formatPoints(by, i18n.locale)}
              </span>
            </li>
          ))}
        </ul>
      )}
      <p className="text-xl font-bold">
        <Trans>Overall Rating {rating}</Trans>
        {overall.by > 0 && (
          <span className="ml-2 rounded bg-sticker-white px-1.5 text-album-cobalt">
            +{formatPoints(overall.by, i18n.locale)}
          </span>
        )}
      </p>
      {tier !== null && (
        <p className="self-start rounded-full bg-print-ink px-5 py-2 text-2xl font-black text-tier-silfur uppercase shadow-[0_6px_14px_rgba(0,0,0,0.35),0_1px_2px_rgba(0,0,0,0.3)]">
          <Trans>New Tier: {tier}</Trans>
        </p>
      )}
    </section>
  );
}
