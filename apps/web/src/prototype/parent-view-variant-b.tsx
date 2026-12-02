// PROTOTYPE (#66), variant B: all on the Parent home. Each Player is an ink card with the week and the
// next Difficulty at a glance; "Stilla" folds the card open in place to set the goal (seven day
// chips) and how far Difficulties are open (three segments). No Player page; Edit Player stays as it
// is for name, number and PIN.
import { CheckIcon, LockIcon } from './player-progress-atoms.tsx';
import { Chevron, Note, WeekDays } from './parent-view-atoms.tsx';
import {
  daysAcc,
  daysLeft,
  difficulties,
  difficultyName,
  difficultyState,
  earned,
  openTo,
  otherPlayers,
  type ParentState,
  pendingGoal,
  weekMet,
  withGoal,
} from './parent-view-data.ts';
import type { VariantProps } from './parent-view-variants.tsx';

export function VariantB({ state, set }: VariantProps) {
  const expanded = state.screen !== 'home';
  return (
    <>
      <h1 className="text-4xl font-black">Leikmennirnir þínir</h1>
      <ul className="flex flex-col gap-4">
        <li>
          <PlayerCardB state={state} set={set} expanded={expanded} />
        </li>
        {otherPlayers.map((p) => (
          <li key={p.id}>
            <PlayerCardB
              state={{ ...state, weekDays: p.weekDays, weekGoal: p.weekGoal, setGoal: p.weekGoal, trainedDays: 1, openedUpTo: 'beginner' }}
              set={() => {}}
              expanded={false}
              name={p.name}
              number={p.number}
            />
          </li>
        ))}
      </ul>
      <span className="self-start rounded-full bg-sticker-white px-6 py-3 font-extrabold text-print-ink">Fara í leikmannsham</span>
      <span className="self-start rounded-full border-2 border-sticker-white/50 px-6 py-3 font-extrabold">Búa til leikmann</span>
    </>
  );
}

function PlayerCardB({
  state,
  set,
  expanded,
  name = 'Óliver',
  number = 34,
}: VariantProps & { expanded: boolean; name?: string; number?: number }) {
  const next = difficulties.find((d) => difficultyState(state, d) === 'locked');
  return (
    <article className="pp-lift flex flex-col overflow-hidden rounded-[14px] bg-print-ink">
      <div className="flex flex-col gap-4 p-4">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="flex items-baseline gap-2.5">
            <span className="pp-num text-3xl">{number}</span>
            <span className="pp-wide text-xl">{name}</span>
          </h2>
          <span className="pp-num text-3xl leading-none">
            {state.weekDays}
            <span className="text-cobalt-ink-tint">/{state.weekGoal}</span>
          </span>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex-1">
            <WeekDays state={state} size="size-8" />
          </div>
          {weekMet(state) && (
            <span className="pp-wide flex items-center gap-1 rounded-[6px] bg-sticker-white px-2 py-0.5 text-sm text-album-cobalt">
              <CheckIcon className="size-4" /> Náð
            </span>
          )}
        </div>
        <span className="flex items-center gap-2 text-[15px] font-semibold text-cobalt-ink-tint">
          {next === undefined ? (
            'Öll erfiðleikastig opin'
          ) : (
            <>
              <LockIcon className="size-4" />
              {difficultyName[next]} opnast eftir {daysAcc(daysLeft(state, next))}
            </>
          )}
        </span>
      </div>
      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => set({ screen: expanded ? 'home' : 'player' })}
        className="flex items-center justify-between border-t-2 border-sticker-white/10 px-4 py-3 font-extrabold"
      >
        Stilla
        <Chevron className={`size-5 transition-transform duration-200 ${expanded ? 'rotate-90' : ''}`} />
      </button>
      {expanded && <SettingsB state={state} set={set} />}
    </article>
  );
}

function SettingsB({ state, set }: VariantProps) {
  const pending = pendingGoal(state);
  return (
    <div className="pp-sheet flex flex-col gap-6 px-4 pt-4 pb-5">
      <fieldset className="flex flex-col gap-2.5">
        <legend className="mb-2.5 font-extrabold">Vikumarkmið: dagar á viku</legend>
        <div className="grid grid-cols-7 gap-1.5">
          {[1, 2, 3, 4, 5, 6, 7].map((n) => (
            <label key={n} className="cursor-pointer">
              <input
                type="radio"
                name="b-goal"
                className="peer sr-only"
                checked={state.setGoal === n}
                onChange={() => set(withGoal(state, n))}
              />
              <span
                className={`pp-num grid h-12 place-items-center rounded-[10px] text-xl peer-focus-visible:outline-4 peer-focus-visible:outline-sticker-white ${
                  state.setGoal === n
                    ? 'bg-sticker-white text-album-cobalt'
                    : n <= state.weekGoal
                      ? 'bg-album-cobalt text-sticker-white'
                      : 'border-2 border-sticker-white/30 text-sticker-white'
                }`}
              >
                {n}
              </span>
            </label>
          ))}
        </div>
        {pending !== null ? (
          <Note>
            <strong className="text-sticker-white">{pending} frá mánudegi.</strong> Þessi vika miðast við {state.weekGoal}.
          </Note>
        ) : (
          <Note>Lækkun gildir strax, hækkun frá mánudegi.</Note>
        )}
      </fieldset>

      <fieldset className="flex flex-col gap-2.5">
        <legend className="mb-2.5 font-extrabold">Opið upp í</legend>
        <Segments state={state} set={set} />
        <Note>{difficultyNote(state)}</Note>
      </fieldset>

      <span className="flex items-center justify-between font-bold">
        Nafn, númer og PIN
        <Chevron className="size-5" />
      </span>
    </div>
  );
}

function Segments({ state, set }: VariantProps) {
  const floor = difficulties.indexOf(earned(state));
  const top = difficulties.indexOf(openTo(state));
  return (
    <div className="grid grid-cols-3 gap-1 rounded-[12px] bg-print-ink p-1">
      {difficulties.map((d, i) => {
        const open = i <= top;
        return (
          <label key={d} className={i < floor ? '' : 'cursor-pointer'}>
            <input
              type="radio"
              name="b-opened"
              className="peer sr-only"
              checked={i === top}
              disabled={i < floor}
              onChange={() => set({ openedUpTo: d })}
            />
            <span
              className={`flex h-12 items-center justify-center gap-1 rounded-[9px] text-[15px] font-extrabold peer-focus-visible:outline-4 peer-focus-visible:outline-sticker-white ${
                i === top ? 'bg-sticker-white text-album-cobalt' : open ? 'bg-album-cobalt text-sticker-white' : 'text-cobalt-ink-tint'
              }`}
            >
              {!open && <LockIcon className="size-3.5" />}
              {difficultyName[d]}
            </span>
          </label>
        );
      })}
    </div>
  );
}

function difficultyNote(state: ParentState) {
  const e = earned(state);
  if (e === 'advanced') return 'Öll stig opnuðust með æfingu.';
  const hand = difficulties.indexOf(state.openedUpTo) > difficulties.indexOf(e);
  const earnedText = e === 'beginner' ? '' : `${difficultyName[e]} opnaðist með æfingu og helst opið. `;
  if (hand) return `${earnedText}Þú opnaðir ${difficultyName[state.openedUpTo]}.`;
  return `${earnedText}Opnaðu næsta stig ef Óliver er tilbúinn fyrr.`;
}
