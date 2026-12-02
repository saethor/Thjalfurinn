import { Trans, useLingui } from '@lingui/react/macro';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { formatPoints } from '@thjalfurinn/ui/lib/format';
import { useMemo } from 'react';
import { localized } from '../i18n/localized.ts';
import { skillNames } from '../i18n/skill-names.ts';
import { tierNames } from '../i18n/tier-names.ts';
import { orpc } from '../lib/orpc.ts';
import { ExerciseStill } from './exercise-still.tsx';
import { outboxQuery } from './outbox-store.ts';
import type { PlayableExercise } from './playable-exercise.ts';
import { type AwardedRun, scoringChanges } from './run-result.ts';
import { forgetSavedRun, savedRunQuery } from './saved-run.ts';
import { isCompleted, runCounted, runFacts, type SessionRun, type SessionRunFacts } from './session-run.ts';
import { skillFills } from './skill-hues.ts';

/**
 * The scoring screen: which Exercises were completed and whether the run counted, straight away and
 * offline. Display only: the server's derivation is the one that counts (ADR 0006). The points
 * follow in place once the run is recorded (ADR 0012).
 */
export function ScoringScreen({ run, exercises }: { run: SessionRun; exercises: PlayableExercise[] }) {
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
