// PROTOTYPE (#66), variant A: one Player page. The Parent home lists each Player with a one-line
// status; tapping opens the Player's page, which is the old Edit Player grown: the week and its goal,
// the Difficulties with the "opened up to" choice, then name, number and PIN at the bottom.
import { CheckIcon, LockIcon, PennantIcon } from './player-progress-atoms.tsx';
import { Back, Chevron, Note, PlayerTitle, WeekDays } from './parent-view-atoms.tsx';
import {
  daysAcc,
  daysLeft,
  difficulties,
  difficultyName,
  difficultyState,
  earned,
  openTo,
  otherPlayers,
  pendingGoal,
  weekMet,
  weeksAcc,
  withGoal,
} from './parent-view-data.ts';
import type { VariantProps } from './parent-view-variants.tsx';

export function VariantA(props: VariantProps) {
  return props.state.screen === 'home' ? <HomeA {...props} /> : <PlayerA {...props} />;
}

function HomeA({ state, set }: VariantProps) {
  const rows = [
    { id: 'oliver', name: 'Óliver', number: 34, weekDays: state.weekDays, weekGoal: state.weekGoal, open: openTo(state) },
    ...otherPlayers.map((p) => ({ ...p, open: 'beginner' as const })),
  ];
  return (
    <>
      <h1 className="text-4xl font-black">Leikmennirnir þínir</h1>
      <ul className="flex flex-col gap-3">
        {rows.map((p) => (
          <li key={p.id}>
            <button
              type="button"
              onClick={() => p.id === 'oliver' && set({ screen: 'player' })}
              className="pp-lift flex w-full items-center gap-4 rounded-[14px] bg-sticker-white px-4 py-3 text-left text-print-ink"
            >
              <span className="pp-num w-10 text-3xl">{p.number}</span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="pp-wide text-lg">{p.name}</span>
                <span className="text-[15px] font-semibold text-album-cobalt">
                  <span className="pp-num">
                    {p.weekDays}/{p.weekGoal}
                  </span>{' '}
                  í vikunni · {p.open === 'beginner' ? 'Byrjandi' : `Opið upp í ${difficultyName[p.open]}`}
                </span>
              </span>
              <Chevron className="size-5 text-album-cobalt" />
            </button>
          </li>
        ))}
      </ul>
      <span className="self-start rounded-full bg-sticker-white px-6 py-3 font-extrabold text-print-ink">Fara í leikmannsham</span>
      <span className="self-start rounded-full border-2 border-sticker-white/50 px-6 py-3 font-extrabold">Búa til leikmann</span>
    </>
  );
}

function PlayerA({ state, set }: VariantProps) {
  const pending = pendingGoal(state);
  return (
    <>
      <Back label="Leikmenn" onClick={() => set({ screen: 'home' })} />
      <PlayerTitle />

      <section aria-labelledby="a-week" className="flex flex-col gap-4">
        <h2 id="a-week" className="text-2xl font-black">
          Vikan
        </h2>
        <div className="flex flex-col gap-4 rounded-[14px] bg-print-ink p-4">
          <div className="flex items-end justify-between">
            <span className="flex items-baseline gap-2">
              <span className="pp-num text-6xl leading-none">
                {state.weekDays}
                <span className="text-cobalt-ink-tint">/{state.weekGoal}</span>
              </span>
              <span className="font-bold text-cobalt-ink-tint">æfingadagar</span>
            </span>
            {weekMet(state) && (
              <span className="pp-wide flex items-center gap-1 rounded-[8px] bg-sticker-white px-2.5 py-1 text-album-cobalt">
                <CheckIcon className="size-5" /> Náð
              </span>
            )}
          </div>
          <WeekDays state={state} />
          <span className="flex items-center gap-2 border-t-2 border-sticker-white/10 pt-3 font-bold text-cobalt-ink-tint">
            <PennantIcon className="size-5 text-sticker-white" />
            Markmiðinu náð í {weeksAcc(state.weeksMet)} alls
          </span>
        </div>

        <div className="flex items-center justify-between gap-4">
          <span className="flex flex-col">
            <span className="font-extrabold">Vikumarkmið</span>
            <span className="text-[15px] text-cobalt-ink-tint">æfingadagar á viku</span>
          </span>
          <span className="flex items-center gap-1 rounded-full bg-album-cobalt-deep p-1">
            <StepButton label="Lækka" disabled={state.setGoal <= 1} onClick={() => set(withGoal(state, state.setGoal - 1))}>
              −
            </StepButton>
            <span className="pp-num w-10 text-center text-3xl" aria-live="polite">
              {state.setGoal}
            </span>
            <StepButton label="Hækka" disabled={state.setGoal >= 7} onClick={() => set(withGoal(state, state.setGoal + 1))}>
              +
            </StepButton>
          </span>
        </div>
        {pending !== null ? (
          <Note>
            <strong className="text-sticker-white">Hækkar í {pending} frá mánudegi.</strong> Þessi vika miðast áfram við{' '}
            {state.weekGoal}, svo markið færist ekki frá Óliver í miðri viku.
          </Note>
        ) : (
          <Note>Lækkun gildir strax. Hækkun gildir frá næsta mánudegi.</Note>
        )}
      </section>

      <section aria-labelledby="a-diff" className="flex flex-col gap-4">
        <h2 id="a-diff" className="text-2xl font-black">
          Erfiðleikastig
        </h2>
        <fieldset className="flex flex-col overflow-hidden rounded-[14px] bg-print-ink">
          <legend className="sr-only">Opið upp í</legend>
          {difficulties.map((d) => {
            const status = difficultyState(state, d);
            const isTop = openTo(state) === d;
            const open = status !== 'locked';
            const fixed = d !== 'beginner' && status === 'earned';
            const belowEarned = difficulties.indexOf(d) < difficulties.indexOf(earned(state));
            return (
              <label
                key={d}
                className={`flex items-center gap-4 border-sticker-white/10 px-4 py-4 not-first:border-t-2 ${belowEarned ? '' : 'cursor-pointer'}`}
              >
                <input
                  type="radio"
                  name="a-opened"
                  className="sr-only"
                  checked={isTop}
                  disabled={belowEarned}
                  onChange={() => set({ openedUpTo: d })}
                />
                <span
                  className={`grid size-8 shrink-0 place-items-center rounded-full ${
                    open ? 'bg-sticker-white text-album-cobalt' : 'border-[3px] border-dashed border-sticker-white/45'
                  }`}
                >
                  {open && <CheckIcon className="size-5" />}
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="pp-wide text-lg">{difficultyName[d]}</span>
                  <span className="text-[15px] text-cobalt-ink-tint">
                    {d === 'beginner'
                      ? 'Alltaf opið'
                      : fixed
                        ? 'Opnaðist með æfingu'
                        : status === 'opened'
                          ? 'Þú opnaðir'
                          : `Opnast eftir ${daysAcc(daysLeft(state, d))} af æfingu`}
                  </span>
                </span>
                {!open && <LockIcon className="size-5 text-cobalt-ink-tint" />}
                {isTop && d !== 'beginner' && !fixed && (
                  <span className="pp-wide rounded-[6px] bg-sticker-white px-2 py-0.5 text-xs text-album-cobalt">Þú</span>
                )}
              </label>
            );
          })}
        </fieldset>
        <Note>
          Veldu hversu langt er opið. Það sem æfingin hefur opnað helst opið. Óliver sér ekki hvort þú eða æfingin opnaði.
        </Note>
      </section>

      <section aria-labelledby="a-details" className="flex flex-col gap-3">
        <h2 id="a-details" className="text-2xl font-black">
          Leikmaður
        </h2>
        <div className="flex flex-col overflow-hidden rounded-[14px] bg-sticker-white text-print-ink">
          <Row label="Nafn og númer" value="Óliver · 34" />
          <Row label="PIN" value="Endurstilla" />
        </div>
      </section>
    </>
  );
}

function StepButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="pp-num grid size-11 place-items-center rounded-full bg-sticker-white text-2xl text-album-cobalt disabled:opacity-35"
    >
      {children}
    </button>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <span className="flex items-center justify-between gap-3 border-print-ink/10 px-4 py-3.5 not-first:border-t-2">
      <span className="font-extrabold">{label}</span>
      <span className="flex items-center gap-1 text-album-cobalt">
        {value}
        <Chevron className="size-4" />
      </span>
    </span>
  );
}
