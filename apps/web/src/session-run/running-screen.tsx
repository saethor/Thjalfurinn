import { Trans, useLingui } from '@lingui/react/macro';
import type { ReactNode } from 'react';
import { Lockup } from '../brand/wordmark.tsx';
import { intensityNames } from '../i18n/intensity-names.ts';
import { localized } from '../i18n/localized.ts';
import { skillNames } from '../i18n/skill-names.ts';
import { ExerciseFigure } from './exercise-figure.tsx';
import type { PlayableExercise } from './playable-exercise.ts';
import { type Dispatch, useClock } from './run-on-device.ts';
import { completedSoFar, type SessionRun } from './session-run.ts';
import { skillFills } from './skill-hues.ts';
import { useWakeLock } from './wake-lock.ts';

type RunningProps = {
  run: SessionRun;
  dispatch: Dispatch;
  name: { is: string; en?: string | undefined };
  exercises: PlayableExercise[];
};

/** DESIGN.md's Session Run: landscape, read from three metres, with only pause and skip. */
export function RunningScreen({ run, dispatch, name, exercises }: RunningProps) {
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
        {/* Not a link: leaving goes through Pause, so a stray tap never ends the run. */}
        <Lockup className="mr-[1.2vw] text-[clamp(17px,2.4vh,22px)]" wordmarkClassName="max-lg:hidden" />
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
