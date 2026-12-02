// PROTOTYPE (#65), throwaway. Variant A, "Album chapters": the home is the album, one chapter per
// Difficulty. A locked chapter shows its Sessions as sticker backs and the Days it needs as slots.
// The week is a page of goal slots that fill, with extra Days stuck on past the page.
import {
  BackLink,
  BigAction,
  CheckIcon,
  DaySlot,
  LockIcon,
  Minis,
  OpenLockIcon,
  PennantIcon,
  PlayerHead,
  PlayIcon,
  Sticker,
  StickerBack,
} from './player-progress-atoms.tsx';
import {
  type Difficulty,
  dayLetters,
  daysAcc,
  daysWord,
  difficulties,
  difficultyName,
  exercises,
  isOpen,
  type ProtoState,
  type Session,
  sessionDifficulty,
  sessions,
  threshold,
  weekShape,
  weeksAcc,
} from './player-progress-data.ts';
import type { VariantProps } from './player-progress-variants.tsx';

export function VariantA(props: VariantProps) {
  const { state } = props;
  if (state.screen === 'start') return <StartA {...props} />;
  if (state.screen === 'scoring') return <ScoringA {...props} />;
  return <HomeA {...props} />;
}

function HomeA({ state, go }: VariantProps) {
  return (
    <div className="grid h-full grid-cols-[minmax(300px,30%)_1fr] gap-[3vw] px-[3vw] py-[4vh]">
      <aside className="flex flex-col gap-8">
        <PlayerHead />
        <WeekPage state={state} />
      </aside>
      <div className="flex min-h-0 flex-col gap-7 overflow-y-auto pr-2 pb-8">
        {difficulties.map((d) => (
          <Chapter key={d} difficulty={d} state={state} go={go} />
        ))}
      </div>
    </div>
  );
}

/** This week as a page of goal slots. Extra Days stick on past the page; a met page gets a tick. */
function WeekPage({ state, slapLast = false, bare = false }: { state: ProtoState; slapLast?: boolean; bare?: boolean }) {
  const { trained } = weekShape(state.weekDays);
  const letters = [...trained].sort().map((d) => dayLetters[d] ?? '');
  const met = state.weekDays >= state.goal;
  const extra = Math.max(0, state.weekDays - state.goal);
  return (
    <section className="flex flex-col gap-3">
      <h2 className={`flex items-baseline gap-3 ${bare ? 'sr-only' : ''}`}>
        <span className="pp-wide text-2xl">Vikan</span>
        <span className="pp-num text-2xl">
          {state.weekDays}/{state.goal}
        </span>
        {met && (
          <span className="flex items-center gap-1 rounded-[6px] bg-sticker-white px-2 py-0.5 text-album-cobalt">
            <CheckIcon className="size-5" />
            <span className="pp-wide text-sm">Náð</span>
          </span>
        )}
      </h2>
      <div className="flex flex-wrap items-center gap-2">
        {Array.from({ length: state.goal }, (_, i) => (
          <DaySlot
            // biome-ignore lint/suspicious/noArrayIndexKey: prototype
            key={i}
            filled={i < state.weekDays}
            slap={slapLast && i === state.weekDays - 1}
          >
            <span className="pp-num text-xl">{letters[i] ?? ''}</span>
          </DaySlot>
        ))}
        {extra > 0 && (
          <>
            <span className="pp-num px-1 text-xl text-cobalt-ink-tint">+</span>
            {Array.from({ length: extra }, (_, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: prototype
              <DaySlot key={i} filled extra className="h-11 w-9">
                <span className="pp-num text-base">{letters[state.goal + i] ?? ''}</span>
              </DaySlot>
            ))}
          </>
        )}
      </div>
      <p className="flex items-center gap-2 text-lg font-bold text-cobalt-ink-tint">
        <PennantIcon className="size-6 text-sticker-white" />
        <span>
          Markmiði náð í <span className="pp-num text-sticker-white">{weeksAcc(state.weeksMet)}</span>
        </span>
      </p>
    </section>
  );
}

function Chapter({ difficulty, state, go }: { difficulty: Difficulty } & Pick<VariantProps, 'state' | 'go'>) {
  const open = isOpen(state, difficulty);
  const inChapter = sessions.filter((s) => sessionDifficulty(s) === difficulty);
  const fresh = state.justOpened === difficulty;
  return (
    <section className="flex flex-col gap-3">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {!open && <LockIcon className="size-7" />}
        <h2 className={`pp-wide text-3xl ${open ? '' : 'text-cobalt-ink-tint'}`}>{difficultyName[difficulty]}</h2>
        {fresh && (
          <span className="pp-slap pp-wide flex items-center gap-1.5 rounded-[6px] bg-sticker-white px-2.5 py-1 text-sm text-album-cobalt">
            <OpenLockIcon className="size-4" /> Nýtt
          </span>
        )}
        {!open && <KeySlots state={state} difficulty={difficulty} />}
      </header>
      <ul className="flex flex-wrap gap-4">
        {inChapter.map((s, i) => (
          <li key={s.id} className={fresh ? 'pp-slap' : ''} style={{ animationDelay: `${i * 90}ms` }}>
            {open ? (
              <SessionPage session={s} onClick={() => go('start', s.id)} />
            ) : (
              <LockedPage session={s} onClick={() => go('start', s.id)} />
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The Days a locked chapter needs, as slots: trained ones solid, the rest dashed. */
function KeySlots({ state, difficulty }: { state: ProtoState; difficulty: Difficulty }) {
  const from = threshold[difficulties[difficulties.indexOf(difficulty) - 1] ?? 'beginner'];
  const size = threshold[difficulty] - from;
  const done = Math.max(0, Math.min(size, state.trainedDays - from));
  const left = threshold[difficulty] - state.trainedDays;
  return (
    <span className="flex items-center gap-3">
      <span className="flex gap-1">
        {Array.from({ length: size }, (_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: prototype
          <DaySlot key={i} filled={i < done} className="h-7 w-6 rounded-[6px]" />
        ))}
      </span>
      <span className="text-lg font-bold text-cobalt-ink-tint">{daysWord(left)} í viðbót</span>
    </span>
  );
}

function SessionPage({ session, onClick }: { session: Session; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="pp-lift flex w-60 flex-col gap-3 rounded-[14px] bg-sticker-white p-4 text-left text-album-cobalt transition-transform hover:-translate-y-0.5 hover:-rotate-1"
    >
      <span className="pp-wide text-xl leading-none">{session.name}</span>
      <Minis session={session} />
      <span className="text-sm font-bold text-print-ink/70">{session.exerciseIds.length} æfingar</span>
    </button>
  );
}

function LockedPage({ session, onClick }: { session: Session; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${session.name}, læst`}
      className="pp-lift pp-back flex w-60 flex-col gap-3 rounded-[14px] border-[6px] border-sticker-white p-3 text-left"
    >
      <span className="flex items-center justify-between">
        <span className="pp-wide text-xl leading-none text-cobalt-ink-tint">{session.name}</span>
        <LockIcon className="size-6" />
      </span>
      <Minis session={session} locked />
      <span className="text-sm font-bold text-cobalt-ink-tint">{session.exerciseIds.length} æfingar</span>
    </button>
  );
}

function StartA({ state, go }: VariantProps) {
  const session = sessions.find((s) => s.id === state.sessionId) ?? sessions[0];
  if (!session) return null;
  const difficulty = sessionDifficulty(session);
  const open = isOpen(state, difficulty);
  return (
    <div className="flex h-full flex-col gap-[3vh] px-[3vw] py-[4vh]">
      <BackLink onClick={() => go('home')} />
      <header className="flex items-center gap-4">
        <h1 className="pp-wide text-[clamp(40px,7vh,72px)] leading-[0.95]">{session.name}</h1>
        <span
          className={`pp-wide flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-lg ${open ? 'bg-sticker-white text-album-cobalt' : 'border-2 border-sticker-white/50'}`}
        >
          {!open && <LockIcon className="size-5" />}
          {difficultyName[difficulty]}
        </span>
      </header>
      <ol className="grid max-w-[1000px] grid-cols-6 gap-4 [&>*]:min-w-0">
        {session.exerciseIds.map((id, i) => {
          const e = exercises[id];
          if (!e) return null;
          const tilt = i % 2 ? 1.4 : -1.8;
          return (
            // biome-ignore lint/suspicious/noArrayIndexKey: prototype
            <li key={`${i}-${id}`}>
              {isOpen(state, e.difficulty) ? (
                <Sticker exercise={e} tilt={tilt} small />
              ) : (
                <StickerBack no={e.no} tilt={tilt} />
              )}
            </li>
          );
        })}
      </ol>
      <div className="mt-auto">
        {open ? (
          <button
            type="button"
            className="pp-lift pp-wide flex items-center gap-3 rounded-[14px] bg-sticker-white px-8 py-4 text-3xl text-album-cobalt"
          >
            <PlayIcon className="size-7" /> Byrja
          </button>
        ) : (
          <div className="flex w-fit items-center gap-5 rounded-[14px] bg-album-cobalt-deep px-6 py-4">
            <LockIcon className="size-9" />
            <div className="flex flex-col gap-2">
              <span className="pp-wide text-2xl">Opnast eftir {daysAcc(threshold[difficulty] - state.trainedDays)}</span>
              <KeySlots state={state} difficulty={difficulty} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ScoringA({ state, go }: VariantProps) {
  const ran = sessions.find((s) => s.id === state.sessionId) ?? sessions[0];
  if (!ran) return null;
  const showUnlock = state.runOpened !== null && !state.offline;
  const showWeek = state.runMetWeek && !state.offline;
  const opened = state.runOpened ? sessions.filter((s) => sessionDifficulty(s) === state.runOpened) : [];
  return (
    <div className="flex h-full flex-col gap-[3vh] overflow-y-auto px-[3vw] py-[4vh]">
      <h1 className="pp-wide text-[clamp(44px,8vh,80px)] leading-[0.95]">Settið er klárað!</h1>
      <div className="pp-sheet grid grid-cols-6 gap-4 [&>*]:min-w-0 rounded-[20px] px-[2.2vw] py-[3vh]">
        {ran.exerciseIds.map((id, i) => {
          const e = exercises[id];
          if (!e) return null;
          return (
            // biome-ignore lint/suspicious/noArrayIndexKey: prototype
            <div key={`${i}-${id}`} className="flex flex-col items-center gap-1">
              <Sticker exercise={e} tilt={i % 2 ? 1.4 : -1.8} small />
              <span className="pp-num text-sm text-cobalt-ink-tint">{i + 1}</span>
            </div>
          );
        })}
      </div>
      {(showUnlock || showWeek) && (
        <div className="flex flex-wrap items-stretch gap-[3vw]">
          {showUnlock && state.runOpened && (
            <section className="flex items-center gap-6">
              <div className="pp-flip w-36">
                <div className="pp-lift pp-peel rounded-[14px] bg-sticker-white p-1.5">
                  <div className="flex aspect-5/6 flex-col overflow-hidden rounded-lg bg-album-cobalt">
                    <span className="grid flex-1 place-items-center">
                      <OpenLockIcon className="size-16 text-sticker-white" />
                    </span>
                    <span className="pp-wide bg-print-ink px-2 py-1.5 text-center text-[15px] text-sticker-white">
                      {difficultyName[state.runOpened]}
                    </span>
                  </div>
                </div>
              </div>
              <div className="pp-rise flex flex-col gap-3" style={{ animationDelay: '900ms' }}>
                <h2 className="pp-wide text-4xl leading-none">{difficultyName[state.runOpened]} er opið!</h2>
                <ul className="flex flex-col gap-2">
                  {opened.map((s) => (
                    <li key={s.id} className="flex items-center gap-3">
                      <Minis session={s} />
                      <span className="pp-wide text-lg">{s.name}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          )}
          {showWeek && (
            <section className="flex flex-col justify-center gap-2">
              <h2 className="pp-wide text-4xl leading-none">Vikumarkmiði náð!</h2>
              <WeekPage state={state} slapLast bare />
            </section>
          )}
        </div>
      )}
      <div className="mt-auto flex justify-end">
        <BigAction onClick={() => go('home')}>Búið</BigAction>
      </div>
    </div>
  );
}
