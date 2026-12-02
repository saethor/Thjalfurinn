import { Plural, Trans, useLingui } from '@lingui/react/macro';
import { difficultyNames } from '../i18n/difficulty-names.ts';
import { LockIcon, OpenLockIcon } from './lock-icons.tsx';
import { nextToOpen, type Scoreboard as ScoreboardAnswer } from './locks.ts';
import { todayHere, type Week, weekdays } from './week.ts';
import { CheckIcon, PennantIcon } from './week-icons.tsx';

/**
 * The scoreboard band under the Player's name, on the Player Mode home and the start screen: a black
 * band of cells, Vikan, Markmiði náð and Næst opnast. `nudged` counts taps on locked cards: each one
 * pulses the Næst opnast cell again. `celebrateWeek`, on the scoring screen of the run that met this
 * week, slaps in the "✓ Náð" tag. Missed weeks are never shown: no gaps, no weeks in a row.
 */
export function Scoreboard({
  scoreboard,
  nudged,
  celebrateWeek,
}: {
  scoreboard: ScoreboardAnswer;
  nudged: number;
  celebrateWeek: boolean;
}) {
  const { t } = useLingui();
  return (
    <section
      aria-label={t`Scoreboard`}
      className="grid grid-cols-1 divide-y-2 divide-sticker-white/15 rounded-[14px] bg-print-ink sm:grid-cols-[1.25fr_0.75fr_1.2fr] sm:divide-x-2 sm:divide-y-0"
    >
      <WeekCell week={scoreboard.week} celebrate={celebrateWeek} />
      <WeeksMetCell weeksMet={scoreboard.weeksMet} />
      <NextToOpenCell key={nudged} scoreboard={scoreboard} pulse={nudged > 0} />
    </section>
  );
}

const bigNumeral = 'text-[clamp(48px,9vh,84px)] leading-none font-black tabular-nums';

function WeekCell({ week, celebrate }: { week: Week; celebrate: boolean }) {
  const { i18n, t } = useLingui();
  const letter = new Intl.DateTimeFormat(i18n.locale, { weekday: 'narrow', timeZone: 'UTC' });
  const name = new Intl.DateTimeFormat(i18n.locale, { weekday: 'long', timeZone: 'UTC' });
  return (
    <div className="flex flex-col gap-3 px-6 py-5">
      <h2 className="text-lg font-black text-cobalt-ink-tint uppercase">
        <Trans>This week</Trans>
      </h2>
      <div className="flex flex-wrap items-center gap-4">
        <span className={bigNumeral}>
          {week.trainedDays.length}
          <span className="text-cobalt-ink-tint">/{week.goal}</span>
        </span>
        {week.met && (
          <span
            className={`flex items-center gap-1.5 rounded-[8px] bg-sticker-white px-3 py-1.5 text-xl font-black text-album-cobalt uppercase ${celebrate ? 'motion-safe:animate-slap' : ''}`}
          >
            <CheckIcon className="size-6" /> <Trans>Reached</Trans>
          </span>
        )}
      </div>
      <ol className="flex gap-1.5">
        {weekdays(week, todayHere()).map(({ day, trained, today }) => {
          const weekday = name.format(new Date(`${day}T00:00:00Z`));
          return (
            <li
              key={day}
              aria-label={trained ? t`${weekday}, trained` : weekday}
              aria-current={today ? 'date' : undefined}
              className={`grid size-9 place-items-center rounded-full text-base font-black ${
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

function WeeksMetCell({ weeksMet }: { weeksMet: number }) {
  return (
    <div className="flex flex-col gap-3 px-6 py-5">
      <h2 className="text-lg font-black text-cobalt-ink-tint uppercase">
        <Trans>Goal reached</Trans>
      </h2>
      <span className="flex items-center gap-3">
        <PennantIcon className="size-10" />
        <span className={bigNumeral}>{weeksMet}</span>
      </span>
      <span className="text-lg font-bold text-cobalt-ink-tint">
        <Plural value={weeksMet} one="week" other="weeks" />
      </span>
    </div>
  );
}

function NextToOpenCell({ scoreboard, pulse }: { scoreboard: ScoreboardAnswer; pulse: boolean }) {
  const { i18n } = useLingui();
  const next = nextToOpen(scoreboard.difficulties);
  const className = `flex flex-col gap-3 px-6 py-5 ${pulse ? 'motion-safe:animate-nudge' : ''}`;

  if (next === 'all-open') {
    return (
      <div className={className}>
        <h2 className="text-lg font-black text-cobalt-ink-tint uppercase">
          <Trans>All open</Trans>
        </h2>
        <OpenLockIcon className="size-14" />
      </div>
    );
  }
  const { difficulty, done, of, daysLeft } = next;
  return (
    <div className={className}>
      <h2 className="flex items-center gap-2 text-lg font-black text-cobalt-ink-tint uppercase">
        <LockIcon className="size-5" /> <Trans>Next to open</Trans>
      </h2>
      <span className="text-4xl leading-none font-black uppercase">{i18n._(difficultyNames[difficulty])}</span>
      <span
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={of}
        aria-valuenow={done}
        aria-label={i18n._(difficultyNames[difficulty])}
        className="h-4 overflow-hidden rounded-full bg-album-cobalt-deep"
      >
        <span className="block h-full rounded-full bg-sticker-white" style={{ width: `${(done / of) * 100}%` }} />
      </span>
      <span className="text-lg font-bold tabular-nums">
        <Plural value={daysLeft} one="# more day" other="# more days" />
      </span>
    </div>
  );
}
