import { Trans, useLingui } from '@lingui/react/macro';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { formatPoints } from '@thjalfurinn/ui/lib/format';
import { useEffect, useMemo, useState } from 'react';
import { reportError } from '../error-reports.ts';
import { type Difficulty, difficultyNames } from '../i18n/difficulty-names.ts';
import { localized } from '../i18n/localized.ts';
import { skillNames } from '../i18n/skill-names.ts';
import { tierNames } from '../i18n/tier-names.ts';
import { bigAction, lift } from '../lib/lift.ts';
import { orpc } from '../lib/orpc.ts';
import { scoreboardQuery } from '../progress/kept-scoreboard.ts';
import { OpenLockIcon } from '../progress/lock-icons.tsx';
import { Scoreboard } from '../progress/scoreboard.tsx';
import { markSeen } from '../progress/seen-difficulty.ts';
import { celebratesWeekMet, todayHere } from '../progress/week.ts';
import { ExerciseStill, stickerTilt } from './exercise-still.tsx';
import { Minis } from './minis.tsx';
import type { OutboxRun } from './outbox.ts';
import { outboxQuery } from './outbox-store.ts';
import type { PlayableExercise } from './playable-exercise.ts';
import { type AwardedRun, awaitsResult, type RunResult, scoringChanges } from './run-result.ts';
import { forgetSavedRun, savedRunQuery } from './saved-run.ts';
import { isCompleted, runCounted, runFacts, type SessionRun, type SessionRunFacts } from './session-run.ts';
import { skillFills } from './skill-hues.ts';

/**
 * The scoring screen: which Exercises were completed and whether the run counted, straight away and
 * offline. Display only: the server's derivation is the one that counts (ADR 0006). The points
 * follow in place once the run is recorded (ADR 0012). A run that opened a Difficulty shows that
 * first, full screen, until "Áfram" (ADR 0020), so online the album sheet waits for the result; a run
 * scored offline has no result, so no takeover and no wait.
 */
export function ScoringScreen({ run, exercises }: { run: SessionRun; exercises: PlayableExercise[] }) {
  const { i18n, t } = useLingui();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  // The run no longer changes once finished, so neither do its facts.
  const facts = useMemo(() => runFacts(run), [run]);
  const scored = useScored(facts);
  const [onwards, setOnwards] = useState(false);
  const opened = scored.result?.status === 'awarded' ? scored.result.opened : null;

  const done = async () => {
    await forgetSavedRun();
    queryClient.setQueryData(savedRunQuery.queryKey, null);
    await navigate({ to: '/player' });
  };

  if (opened !== null && !onwards) {
    return <Unlocked difficulty={opened} playerId={run.plan.playerId} onwards={() => setOnwards(true)} />;
  }
  return (
    <>
      <h1 className="wide text-[clamp(32px,min(8vh,10vw),80px)] leading-[0.95] [overflow-wrap:anywhere]">
        <Trans>Session over</Trans>
      </h1>
      {facts === null ? (
        <p>
          <Trans>No Exercise was completed, so this run wasn't kept.</Trans>
        </p>
      ) : awaitsResult({ ...scored, online: navigator.onLine }) ? (
        <p role="status" className="text-xl font-bold">
          <Trans>Counting the points…</Trans>
        </p>
      ) : (
        <>
          <ScoredScoreboard playerId={run.plan.playerId} result={scored.result} />
          <p className="text-xl font-extrabold">
            {runCounted(facts) ? (
              <Trans>The run counted.</Trans>
            ) : (
              <Trans>The run didn't count: fewer than half the Exercises were completed.</Trans>
            )}
          </p>
          {/* The album sheet: the page's slots, each sticker over its printed slot number, then the points. */}
          <div className="sheet flex flex-col gap-[3vh] rounded-[20px] px-4 py-5 sm:px-[2.2vw] sm:py-[3vh]">
            <ol className="grid grid-cols-3 gap-4 sm:grid-cols-6" aria-label={t`Exercises completed`}>
              {facts.exercises.map((ran, index) => {
                const exercise = exercises[index];
                return (
                  // biome-ignore lint/suspicious/noArrayIndexKey: a Session may repeat an Exercise; the place is the identity.
                  <li key={`${index}-${ran.exerciseId}`} className="flex min-w-0 flex-col items-center gap-1">
                    {isCompleted(ran) && exercise !== undefined ? (
                      <ExerciseStill
                        name={localized(exercise.text, i18n.locale).name}
                        skills={exercise.skills}
                        animation={exercise.animation}
                        tilt={stickerTilt(index)}
                      />
                    ) : (
                      <div className="aspect-5/6 w-full rounded-[10px] border-[3px] border-dashed border-sticker-white/50" />
                    )}
                    <span aria-hidden="true" className="num text-sm text-cobalt-ink-tint">
                      {index + 1}
                    </span>
                  </li>
                );
              })}
            </ol>
            <Points scored={scored} />
          </div>
        </>
      )}
      <div className="mt-auto flex justify-end">
        <button type="button" onClick={() => void done()} className={bigAction}>
          <Trans>Done</Trans>
        </button>
      </div>
    </>
  );
}

type Scored = { waiting: OutboxRun | undefined; result: RunResult | undefined; resultFailed: boolean };

/**
 * The run's result, once the outbox has sent it and Progress has awarded it, polling while it's
 * pending (ADR 0016), and the run while it still waits in the outbox. A run with no completed
 * Exercise is never sent.
 */
function useScored(facts: SessionRunFacts | null): Scored {
  const outbox = useQuery(outboxQuery);
  const waiting = facts === null ? undefined : outbox.data?.find((run) => run.facts.id === facts.id);
  // Out of the outbox means the server has it: an unsent run would be RunNotFound, not pending.
  const sent = facts !== null && outbox.isSuccess && waiting === undefined;
  const result = useQuery({
    ...orpc.progress.runResult.queryOptions({ input: { runId: facts?.id ?? '' } }),
    enabled: sent,
    refetchInterval: (query) => (query.state.data?.status === 'pending' ? 1000 : false),
  });
  return { waiting, result: result.data, resultFailed: result.isError };
}

/**
 * The full-screen moment a run opened a Difficulty: an open lock, its name, "er opið!", its Sessions
 * as cards, and "Áfram" on to the scoring screen. Seeing it counts as seeing the Difficulty, so the
 * home won't tag its cards "Nýtt" again.
 */
function Unlocked({
  difficulty,
  playerId,
  onwards,
}: {
  difficulty: Difficulty;
  playerId: string;
  onwards: () => void;
}) {
  const { i18n } = useLingui();
  const sessions = useQuery(orpc.library.sessions.queryOptions());
  const name = i18n._(difficultyNames[difficulty]);

  useEffect(() => {
    markSeen(playerId, difficulty).catch(reportError);
  }, [playerId, difficulty]);

  return (
    <section className="flex flex-1 flex-col items-center justify-center gap-[4vh] text-center">
      <span className="grid size-36 place-items-center rounded-full bg-sticker-white text-album-cobalt motion-safe:animate-slap">
        <OpenLockIcon className="size-20" />
      </span>
      <h1 className="flex flex-col items-center motion-safe:animate-rise" style={{ animationDelay: '200ms' }}>
        <span className="num text-[clamp(48px,min(20vh,14vw),190px)] leading-[0.86] tracking-[-0.03em] uppercase">
          {name}
        </span>
        <span className="wide text-[clamp(24px,min(7vh,7vw),64px)]">
          <Trans>is open!</Trans>
        </span>
      </h1>
      <ul className="flex flex-wrap justify-center gap-4 motion-safe:animate-rise" style={{ animationDelay: '450ms' }}>
        {sessions.data
          ?.filter((session) => session.difficulty === difficulty)
          .map((session) => (
            <li
              key={session.id}
              className={`flex flex-col gap-2 rounded-[14px] bg-sticker-white p-4 text-left text-album-cobalt ${lift}`}
            >
              <span className="wide text-xl">{localized(session.name, i18n.locale)}</span>
              <Minis exerciseSkills={session.exerciseSkills} />
            </li>
          ))}
      </ul>
      <button type="button" onClick={onwards} className={bigAction}>
        <Trans>Onwards</Trans>
      </button>
    </section>
  );
}

/**
 * The Player's scoreboard above the album sheet, once the run's result is in, so never for a run
 * scored offline. The run that met this week slaps in "✓ Náð"; a late run that met a week that has
 * ended celebrates nothing. Meeting the week earns no Skill Points.
 */
function ScoredScoreboard({ playerId, result }: { playerId: string; result: RunResult | undefined }) {
  const awarded = result?.status === 'awarded' ? result : null;
  const scoreboard = useQuery({ ...scoreboardQuery(playerId), enabled: awarded !== null });
  if (awarded === null || !scoreboard.data) return null;
  return (
    <Scoreboard
      scoreboard={scoreboard.data}
      layout="band"
      lockedTaps={0}
      celebrateWeek={celebratesWeekMet(awarded.weekMet, todayHere())}
    />
  );
}

/** The run's points, once awarded. Until then, it says why the points aren't there yet. */
function Points({ scored: { waiting, result } }: { scored: Scored }) {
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
  if (result?.status !== 'awarded') {
    return (
      <p role="status" className="text-xl font-bold">
        <Trans>Counting the points…</Trans>
      </p>
    );
  }
  return <Awarded result={result} />;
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
      className="flex flex-col gap-4 border-t-2 border-dashed border-sticker-white/25 pt-[3vh]"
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
