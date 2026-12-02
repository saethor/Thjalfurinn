// PROTOTYPE (#66), variant C: mirror and settings. The Player page opens with the scoreboard exactly
// as the Player sees it, then a settings list; the Weekly Goal and the Difficulties each get their
// own screen with room to explain when a change takes effect.
import { CheckIcon, LockIcon, OpenLockIcon, PennantIcon } from './player-progress-atoms.tsx';
import { Back, Chevron, Note, PlayerTitle, WeekDays } from './parent-view-atoms.tsx';
import {
  daysAcc,
  daysLeft,
  daysWord,
  difficulties,
  difficultyName,
  difficultyState,
  earned,
  openTo,
  otherPlayers,
  pendingGoal,
  settingName,
  threshold,
  weekMet,
  weeksWord,
  withGoal,
} from './parent-view-data.ts';
import type { VariantProps } from './parent-view-variants.tsx';

export function VariantC(props: VariantProps) {
  switch (props.state.screen) {
    case 'home':
      return <HomeC {...props} />;
    case 'goal':
      return <GoalC {...props} />;
    case 'difficulty':
      return <DifficultyC {...props} />;
    default:
      return <PlayerC {...props} />;
  }
}

function HomeC({ set }: VariantProps) {
  return (
    <>
      <h1 className="text-4xl font-black">Leikmennirnir þínir</h1>
      <ul className="flex flex-col gap-3">
        {[{ id: 'oliver', name: 'Óliver', number: 34 }, ...otherPlayers].map((p) => (
          <li key={p.id}>
            <button
              type="button"
              onClick={() => p.id === 'oliver' && set({ screen: 'player' })}
              className="flex w-full items-center gap-4 rounded-lg bg-sticker-white px-4 py-3 text-left text-print-ink"
            >
              <span className="text-2xl font-black tabular-nums">{p.number}</span>
              <span className="flex-1 font-extrabold">{p.name}</span>
              <Chevron className="size-5 text-album-cobalt" />
            </button>
          </li>
        ))}
      </ul>
      <span className="self-start rounded-full bg-sticker-white px-6 py-3 font-extrabold text-print-ink">Fara í leikmannsham</span>
    </>
  );
}

function PlayerC({ state, set }: VariantProps) {
  const pending = pendingGoal(state);
  return (
    <>
      <Back label="Leikmenn" onClick={() => set({ screen: 'home' })} />
      <PlayerTitle />
      <figure className="flex flex-col gap-2">
        <Mirror state={state} />
        <figcaption className="text-[15px] text-cobalt-ink-tint">Svona sér Óliver stöðuna á spjaldtölvunni.</figcaption>
      </figure>
      <nav className="flex flex-col overflow-hidden rounded-[14px] bg-sticker-white text-print-ink">
        <SettingRow
          label="Vikumarkmið"
          value={daysWord(state.weekGoal)}
          sub={pending !== null ? `${daysWord(pending)} frá mánudegi` : undefined}
          onClick={() => set({ screen: 'goal' })}
        />
        <SettingRow label="Erfiðleikastig" value={settingName[openTo(state)]} onClick={() => set({ screen: 'difficulty' })} />
        <SettingRow label="Nafn og númer" value="Óliver · 34" onClick={() => {}} />
        <SettingRow label="PIN" value="Endurstilla" onClick={() => {}} />
      </nav>
    </>
  );
}

/** The Player's scoreboard (#65, variant B), stacked for a portrait phone. */
export function Mirror({ state }: { state: VariantProps['state'] }) {
  const next = difficulties.find((d) => difficultyState(state, d) === 'locked');
  const from = next === undefined ? 0 : threshold[difficulties[difficulties.indexOf(next) - 1] ?? 'beginner'];
  const size = next === undefined ? 1 : threshold[next] - from;
  const done = Math.max(0, state.trainedDays - from);
  return (
    <div className="flex flex-col rounded-[14px] bg-print-ink">
      <div className="flex flex-col gap-3 p-4">
        <span className="pp-wide text-sm text-cobalt-ink-tint">Vikan</span>
        <span className="flex items-center gap-3">
          <span className="pp-num text-5xl leading-none">
            {state.weekDays}
            <span className="text-cobalt-ink-tint">/{state.weekGoal}</span>
          </span>
          {weekMet(state) && (
            <span className="pp-wide flex items-center gap-1 rounded-[6px] bg-sticker-white px-2 py-0.5 text-album-cobalt">
              <CheckIcon className="size-5" /> Náð
            </span>
          )}
        </span>
        <WeekDays state={state} size="size-8" />
      </div>
      <div className="grid grid-cols-[0.8fr_1.2fr] divide-x-2 divide-sticker-white/10 border-t-2 border-sticker-white/10">
        <div className="flex flex-col gap-2 p-4">
          <span className="pp-wide text-sm text-cobalt-ink-tint">Markmiði náð</span>
          <span className="flex items-center gap-2">
            <PennantIcon className="size-7" />
            <span className="pp-num text-3xl leading-none">{state.weeksMet}</span>
          </span>
          <span className="text-sm font-bold text-cobalt-ink-tint">{weeksWord(state.weeksMet).replace(/^\d+ /, '')}</span>
        </div>
        <div className="flex flex-col gap-2 p-4">
          {next === undefined ? (
            <>
              <span className="pp-wide text-sm text-cobalt-ink-tint">Allt opið</span>
              <OpenLockIcon className="size-9" />
            </>
          ) : (
            <>
              <span className="pp-wide flex items-center gap-1.5 text-sm text-cobalt-ink-tint">
                <LockIcon className="size-4" /> Næst opnast
              </span>
              <span className="pp-wide text-xl leading-none">{difficultyName[next]}</span>
              <span className="h-3 overflow-hidden rounded-full bg-album-cobalt-deep">
                <span className="block h-full rounded-full bg-sticker-white" style={{ width: `${(done / size) * 100}%` }} />
              </span>
              <span className="text-sm font-bold">{daysWord(daysLeft(state, next))} í viðbót</span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export function SettingRow({ label, value, sub, onClick }: { label: string; value: string; sub?: string | undefined; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center justify-between gap-3 border-print-ink/10 px-4 py-3.5 text-left not-first:border-t-2"
    >
      <span className="font-extrabold">{label}</span>
      <span className="flex items-center gap-1.5 text-right text-album-cobalt">
        <span className="flex flex-col">
          <span className="font-semibold">{value}</span>
          {sub && <span className="text-sm">{sub}</span>}
        </span>
        <Chevron className="size-4 shrink-0" />
      </span>
    </button>
  );
}

export function GoalC({
  state,
  set,
  name = 'Óliver',
  onBack,
}: VariantProps & { name?: string; onBack?: () => void }) {
  const back = onBack ?? (() => set({ screen: 'player' }));
  const pending = pendingGoal(state);
  return (
    <>
      <Back label={name} onClick={back} />
      <h1 className="text-3xl font-black">Vikumarkmið</h1>
      <Note>Hversu marga daga í viku {name} ætti að æfa. Dagur sem fellur úr núllstillir ekkert.</Note>
      <div className="flex flex-col items-center gap-2 rounded-[14px] bg-print-ink px-4 py-6">
        <div className="flex items-center gap-6">
          <BigStep label="Lækka" disabled={state.setGoal <= 1} onClick={() => set(withGoal(state, state.setGoal - 1))}>
            −
          </BigStep>
          <span className="pp-num w-20 text-center text-8xl leading-none" aria-live="polite">
            {state.setGoal}
          </span>
          <BigStep label="Hækka" disabled={state.setGoal >= 7} onClick={() => set(withGoal(state, state.setGoal + 1))}>
            +
          </BigStep>
        </div>
        <span className="font-bold text-cobalt-ink-tint">dagar á viku</span>
      </div>
      <dl className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1 rounded-[12px] bg-album-cobalt-deep p-3">
          <dt className="text-sm font-bold text-cobalt-ink-tint">Þessi vika</dt>
          <dd className="pp-num text-2xl">
            {state.weekDays}/{state.weekGoal}
          </dd>
        </div>
        {pending !== null && (
          <div className="flex flex-col gap-1 rounded-[12px] bg-album-cobalt-deep p-3">
            <dt className="text-sm font-bold text-cobalt-ink-tint">Frá mánudegi</dt>
            <dd className="pp-num text-2xl">0/{pending}</dd>
          </div>
        )}
      </dl>
      {pending !== null ? (
        <Note>
          <strong className="text-sticker-white">Hækkun gildir frá mánudegi</strong>, svo markið færist ekki frá {name} í miðri
          viku. Lækkun gildir strax, og vika sem hefur náðst helst náð.
        </Note>
      ) : (
        <Note>Lækkun gildir strax, og vika sem hefur náðst helst náð. Hækkun gildir frá næsta mánudegi.</Note>
      )}
    </>
  );
}

function BigStep({ label, disabled, onClick, children }: { label: string; disabled: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="pp-num grid size-14 place-items-center rounded-full bg-sticker-white text-3xl text-album-cobalt disabled:opacity-35"
    >
      {children}
    </button>
  );
}

export function DifficultyC({
  state,
  set,
  name = 'Óliver',
  onBack,
}: VariantProps & { name?: string; onBack?: () => void }) {
  const back = onBack ?? (() => set({ screen: 'player' }));
  const floor = difficulties.indexOf(earned(state));
  const top = difficulties.indexOf(openTo(state));
  return (
    <>
      <Back label={name} onClick={back} />
      <h1 className="text-3xl font-black">Erfiðleikastig</h1>
      <Note>
        {name} opnar erfiðleikastig með því að æfa. Þú getur opnað fyrr. Það sem æfingin hefur opnað helst opið.
      </Note>
      <fieldset className="flex flex-col gap-3">
        <legend className="sr-only">Opið upp í</legend>
        {difficulties.map((d, i) => {
          const status = difficultyState(state, d);
          const selected = i === top;
          const disabled = i < floor;
          const progress = Math.min(state.trainedDays, threshold[d]);
          return (
            <label
              key={d}
              className={`flex flex-col gap-3 rounded-[14px] p-4 ${
                selected ? 'bg-sticker-white text-print-ink' : 'bg-print-ink text-sticker-white'
              } ${disabled ? '' : 'cursor-pointer'} has-focus-visible:outline-4 has-focus-visible:outline-sticker-white`}
            >
              <input
                type="radio"
                name="c-opened"
                className="sr-only"
                checked={selected}
                disabled={disabled}
                onChange={() => set({ openedUpTo: d })}
              />
              <span className="flex items-center justify-between gap-3">
                <span className="pp-wide text-xl">{d === 'beginner' ? 'Bara Byrjandi' : `Upp í ${difficultyName[d]}`}</span>
                {i <= top ? (
                  <CheckIcon className={`size-6 ${selected ? 'text-album-cobalt' : ''}`} />
                ) : (
                  <LockIcon className="size-5 text-cobalt-ink-tint" />
                )}
              </span>
              {d !== 'beginner' && (
                <span className="flex flex-col gap-1.5">
                  <span
                    className={`h-2.5 overflow-hidden rounded-full ${selected ? 'bg-cobalt-ink-tint' : 'bg-album-cobalt-deep'}`}
                  >
                    <span
                      className={`block h-full rounded-full ${selected ? 'bg-album-cobalt' : 'bg-sticker-white'}`}
                      style={{ width: `${(progress / threshold[d]) * 100}%` }}
                    />
                  </span>
                  <span className={`text-[15px] ${selected ? 'text-album-cobalt' : 'text-cobalt-ink-tint'}`}>
                    {status === 'earned'
                      ? `Opnaðist með æfingu eftir ${daysAcc(threshold[d])}`
                      : `${progress} af ${threshold[d]} æfingadögum${status === 'opened' ? ' · þú opnaðir' : ''}`}
                  </span>
                </span>
              )}
            </label>
          );
        })}
      </fieldset>
    </>
  );
}
