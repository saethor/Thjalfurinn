import { Plural, Trans, useLingui } from '@lingui/react/macro';
import { difficultyNames } from '../i18n/difficulty-names.ts';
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
        <div className="grid grid-cols-[0.8fr_1.2fr] divide-x-2 divide-sticker-white/15 border-t-2 border-sticker-white/15">
          <WeeksMetCell weeksMet={scoreboard.weeksMet} size={size} />
          <NextToOpenCell key={lockedTaps} scoreboard={scoreboard} pulse={lockedTaps > 0} size={size} />
        </div>
      </section>
    );
  }
  return (
    <section
      aria-label={t`Scoreboard`}
      className="grid grid-cols-1 divide-y-2 divide-sticker-white/15 rounded-[14px] bg-print-ink sm:grid-cols-[1.25fr_0.75fr_1.2fr] sm:divide-x-2 sm:divide-y-0"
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
    cell: 'flex flex-col gap-3 px-6 py-5',
    heading: 'text-lg font-black text-cobalt-ink-tint uppercase',
    numeral: 'text-[clamp(48px,9vh,84px)] leading-none font-black tabular-nums',
    sideNumeral: 'text-[clamp(48px,9vh,84px)] leading-none font-black tabular-nums',
    reached: 'gap-1.5 rounded-[8px] px-3 py-1.5 text-xl',
    check: 'size-6',
    weekday: 'size-9 text-base',
    pennant: 'size-10',
    caption: 'text-lg',
    difficulty: 'text-4xl',
    bar: 'h-4',
    lock: 'size-5',
    openLock: 'size-14',
  },
  stack: {
    /** Under the Player's name in their column. */
    Heading: 'h3',
    cell: 'flex flex-col gap-2 p-4',
    heading: 'text-sm font-black text-cobalt-ink-tint uppercase',
    numeral: 'text-5xl leading-none font-black tabular-nums',
    sideNumeral: 'text-3xl leading-none font-black tabular-nums',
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
  const letter = new Intl.DateTimeFormat(i18n.locale, { weekday: 'narrow', timeZone: 'UTC' });
  const name = new Intl.DateTimeFormat(i18n.locale, { weekday: 'long', timeZone: 'UTC' });
  return (
    <div className={size.cell}>
      <size.Heading className={size.heading}>
        <Trans>This week</Trans>
      </size.Heading>
      <div className="flex flex-wrap items-center gap-4">
        <span className={size.numeral}>
          {week.trainedDays.length}
          <span className="text-cobalt-ink-tint">/{week.goal}</span>
        </span>
        {week.met && (
          <span
            className={`flex items-center bg-sticker-white font-black text-album-cobalt uppercase ${size.reached} ${celebrate ? 'motion-safe:animate-slap' : ''}`}
          >
            <CheckIcon className={size.check} /> <Trans>Reached</Trans>
          </span>
        )}
      </div>
      <ol className="flex gap-1.5">
        {weekdays(week, today).map(({ day, trained, today }) => {
          const weekday = name.format(new Date(`${day}T00:00:00Z`));
          return (
            <li
              key={day}
              aria-label={trained ? t`${weekday}, trained` : weekday}
              aria-current={today ? 'date' : undefined}
              className={`grid place-items-center rounded-full font-black ${size.weekday} ${
                trained
                  ? 'bg-sticker-white text-print-ink'
                  : today
                    ? 'border-[3px] border-sticker-white text-sticker-white'
                    : 'text-sticker-white/45'
              } ${trained && today ? 'outline-[3px] outline-offset-2 outline-sticker-white' : ''}`}
            >
              {letter.format(new Date(`${day}T00:00:00Z`))}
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
      <span className="flex items-center gap-3">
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
      <span className={`leading-none font-black uppercase ${size.difficulty}`}>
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
