import { Plural, Trans, useLingui } from '@lingui/react/macro';
import { difficultyNames } from '../i18n/difficulty-names.ts';
import { LockIcon, OpenLockIcon } from './lock-icons.tsx';
import { nextToOpen, type Scoreboard as ScoreboardAnswer } from './locks.ts';

/**
 * The scoreboard band under the Player's name, on the Player Mode home and the start screen: a black
 * band of cells. For now it holds the Næst opnast cell. `nudged` counts taps on locked cards: each
 * one pulses the cell again.
 */
export function Scoreboard({ scoreboard, nudged }: { scoreboard: ScoreboardAnswer; nudged: number }) {
  const { t } = useLingui();
  return (
    <section aria-label={t`Scoreboard`} className="grid grid-cols-1 rounded-[14px] bg-print-ink sm:max-w-md">
      <NextToOpenCell key={nudged} scoreboard={scoreboard} pulse={nudged > 0} />
    </section>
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
