import { Plural, Trans, useLingui } from '@lingui/react/macro';
import { difficultyNames } from '../i18n/difficulty-names.ts';
import { weekdayName } from '../i18n/weekday-names.ts';
import { LockIcon, OpenLockIcon } from './lock-icons.tsx';
import { nextToOpen, type Scoreboard as ScoreboardAnswer } from './locks.ts';
import { todayHere, type Week, weekdays, weekShown } from './week.ts';
import { CheckIcon, PennantIcon } from './week-icons.tsx';

/** The band runs across a landscape screen; the stack sits in a portrait column. */
export type ScoreboardLayout = 'band' | 'stack';

/**
 * The Player's scoreboard: black cells, Vikan, Markmiði náð and Næst opnast. In Player Mode it is a
 * band under the Player's name, on the home, the start screen and the scoring screen; on the Parent
 * home it is a stack in each Player's column, the same cells as the Player sees them. `lockedTaps`
 * counts taps on locked cards: each one pulses the Næst opnast cell again. `celebrateWeek`, on the scoring
 * screen of the run that met this week, slaps in the "✓ Náð" tag. Missed weeks are never shown: no
 * gaps, no weeks in a row.
 */
export function Scoreboard({
  scoreboard,
  layout,
  lockedTaps,
  celebrateWeek,
}: {
  scoreboard: ScoreboardAnswer;
  layout: ScoreboardLayout;
  lockedTaps: number;
  celebrateWeek: boolean;
}) {
  const { t } = useLingui();
  const size = sizes[layout];
  if (layout === 'stack') {
    return (
      <section aria-label={t`Scoreboard`} className="flex flex-col rounded-[14px] bg-print-ink">
        <WeekCell week={scoreboard.week} celebrate={celebrateWeek} size={size} />
        <div className="grid grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] divide-x-2 divide-sticker-white/10 border-t-2 border-sticker-white/10">
          <WeeksMetCell weeksMet={scoreboard.weeksMet} size={size} />
          <NextToOpenCell key={lockedTaps} scoreboard={scoreboard} pulse={lockedTaps > 0} size={size} />
        </div>
      </section>
    );
  }
  return (
    <section
      aria-label={t`Scoreboard`}
      className="grid grid-cols-1 divide-y-2 divide-sticker-white/15 rounded-[14px] bg-print-ink md:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)_minmax(0,1.2fr)] md:divide-x-2 md:divide-y-0"
    >
      <WeekCell week={scoreboard.week} celebrate={celebrateWeek} size={size} />
      <WeeksMetCell weeksMet={scoreboard.weeksMet} size={size} />
      <NextToOpenCell key={lockedTaps} scoreboard={scoreboard} pulse={lockedTaps > 0} size={size} />
    </section>
  );
}

/** Each layout's type and spacing: the band is read from across a room, the stack from a hand. */
const sizes = {
  band: {
    Heading: 'h2',
    cell: 'flex min-w-0 flex-col gap-3 px-6 py-5',
    weekCell: 'flex min-w-0 flex-col gap-3 px-6 py-5',
    heading: 'wide text-lg text-cobalt-ink-tint',
    numeral: 'num text-[clamp(48px,9vh,84px)] leading-none',
    sideNumeral: 'num text-[clamp(48px,9vh,84px)] leading-none',
    reached: 'gap-1.5 rounded-[8px] px-3 py-1.5 text-xl',
    check: 'size-6',
    weekday: 'size-9 text-base',
    pennant: 'size-10',
    caption: 'text-lg',
    difficulty: 'text-[clamp(28px,min(5vh,9vw),46px)]',
    bar: 'h-4',
    lock: 'size-5',
    openLock: 'size-14',
  },
  stack: {
    /** Under the Player's name in their column. */
    Heading: 'h3',
    cell: 'flex min-w-0 flex-col gap-2 p-4',
    weekCell: 'flex min-w-0 flex-col gap-3 p-4',
    heading: 'wide text-sm text-cobalt-ink-tint',
    numeral: 'num text-5xl leading-none',
    sideNumeral: 'num text-3xl leading-none',
    reached: 'gap-1 rounded-[6px] px-2 py-0.5 text-base',
    check: 'size-5',
    weekday: 'size-8 text-sm',
    pennant: 'size-7',
    caption: 'text-sm',
    difficulty: 'text-xl',
    bar: 'h-3',
    lock: 'size-4',
    openLock: 'size-9',
  },
} as const satisfies Record<ScoreboardLayout, Record<string, string> & { Heading: 'h2' | 'h3' }>;

type Size = (typeof sizes)[ScoreboardLayout];

function WeekCell({ week: kept, celebrate, size }: { week: Week; celebrate: boolean; size: Size }) {
  const { i18n, t } = useLingui();
  const today = todayHere();
  const week = weekShown(kept, today);
  return (
    <div className={size.weekCell}>
      <size.Heading className={size.heading}>
        <Trans>This week</Trans>
      </size.Heading>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <span className={size.numeral}>
          {week.trainedDays.length}
          <span className="text-cobalt-ink-tint">/{week.goal}</span>
        </span>
        {week.met && (
          <span
            className={`wide flex items-center bg-sticker-white text-album-cobalt ${size.reached} ${celebrate ? 'motion-safe:animate-slap-late' : ''}`}
          >
            <CheckIcon className={size.check} /> <Trans>Reached</Trans>
          </span>
        )}
      </div>
      {/* Spread across the cell, Monday first. A trained today is filled like any Trained Day. */}
      <ol className="flex justify-between gap-1">
        {weekdays(week, today).map(({ day, trained, today }) => {
          const { letter, name } = weekdayName(day);
          const weekday = i18n._(name);
          return (
            <li
              key={day}
              aria-label={trained ? t`${weekday}, trained` : weekday}
              aria-current={today ? 'date' : undefined}
              className={`num grid shrink-0 place-items-center rounded-full ${size.weekday} ${
                trained
                  ? 'bg-sticker-white text-print-ink'
                  : today
                    ? 'border-[3px] border-sticker-white text-sticker-white'
                    : 'text-sticker-white/45'
              }`}
            >
              {i18n._(letter)}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function WeeksMetCell({ weeksMet, size }: { weeksMet: number; size: Size }) {
  return (
    <div className={size.cell}>
      <size.Heading className={size.heading}>
        <Trans>Goal reached</Trans>
      </size.Heading>
      <span className="flex items-center gap-2 sm:gap-3">
        <PennantIcon className={size.pennant} />
        <span className={size.sideNumeral}>{weeksMet}</span>
      </span>
      <span className={`font-bold text-cobalt-ink-tint ${size.caption}`}>
        <Plural value={weeksMet} one="week" other="weeks" />
      </span>
    </div>
  );
}

function NextToOpenCell({ scoreboard, pulse, size }: { scoreboard: ScoreboardAnswer; pulse: boolean; size: Size }) {
  const { i18n } = useLingui();
  const next = nextToOpen(scoreboard.difficulties);
  const className = `${size.cell} ${pulse ? 'motion-safe:animate-nudge' : ''}`;

  if (next === 'all-open') {
    return (
      <div className={className}>
        <size.Heading className={size.heading}>
          <Trans>All open</Trans>
        </size.Heading>
        <OpenLockIcon className={size.openLock} />
      </div>
    );
  }
  const { difficulty, done, of, daysLeft } = next;
  return (
    <div className={className}>
      <size.Heading className={`flex items-center gap-2 ${size.heading}`}>
        <LockIcon className={size.lock} /> <Trans>Next to open</Trans>
      </size.Heading>
      <span className={`wide leading-none [overflow-wrap:anywhere] ${size.difficulty}`}>
        {i18n._(difficultyNames[difficulty])}
      </span>
      <span
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={of}
        aria-valuenow={done}
        aria-label={i18n._(difficultyNames[difficulty])}
        className={`overflow-hidden rounded-full bg-album-cobalt-deep ${size.bar}`}
      >
        <span className="block h-full rounded-full bg-sticker-white" style={{ width: `${(done / of) * 100}%` }} />
      </span>
      <span className={`font-bold tabular-nums ${size.caption}`}>
        <Plural value={daysLeft} one="# more day" other="# more days" />
      </span>
    </div>
  );
}
