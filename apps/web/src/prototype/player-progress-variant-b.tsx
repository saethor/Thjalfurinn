// PROTOTYPE (#65), throwaway. Variant B, "Scoreboard": one ink scoreboard across the top of every
// Player Mode screen holds the week, the weeks met and the next unlock as a straight bar. Sessions
// sit in one flat list; a locked one is taped over and can't be opened. An unlock takes the whole
// screen before the scoring sheet.
import { useState } from 'react';
import {
  BackLink,
  BigAction,
  CheckIcon,
  LockIcon,
  Minis,
  OpenLockIcon,
  PennantIcon,
  PlayerHead,
  PlayIcon,
  Sticker,
} from './player-progress-atoms.tsx';
import {
  dayLetters,
  dayNames,
  daysWord,
  difficultyName,
  exercises,
  isOpen,
  type ProtoState,
  type Session,
  sessionDifficulty,
  sessions,
  unlockSpan,
  weekShape,
} from './player-progress-data.ts';
import type { VariantProps } from './player-progress-variants.tsx';

export function VariantB(props: VariantProps) {
  const { state } = props;
  if (state.screen === 'scoring') return <ScoringB {...props} />;
  if (state.screen === 'start') {
    const session = sessions.find((s) => s.id === state.sessionId);
    // A locked Session has no start screen in B: its card can't be opened.
    if (session && isOpen(state, sessionDifficulty(session))) return <StartB {...props} session={session} />;
  }
  return <HomeB {...props} />;
}

function Scoreboard({ state, pulse = false, stamp = false }: { state: ProtoState; pulse?: boolean; stamp?: boolean }) {
  const { trained, today } = weekShape(state.weekDays);
  const met = state.weekDays >= state.goal;
  const span = unlockSpan(state);
  return (
    <section
      aria-label="Staðan"
      className="grid grid-cols-[1.25fr_0.75fr_1.2fr] divide-x-2 divide-sticker-white/15 rounded-[14px] bg-print-ink"
    >
      <div className="flex flex-col gap-3 px-6 py-5">
        <h2 className="pp-wide text-lg text-cobalt-ink-tint">Vikan</h2>
        <div className="flex items-center gap-4">
          <span className="pp-num text-[clamp(48px,9vh,84px)] leading-none">
            {state.weekDays}
            <span className="text-cobalt-ink-tint">/{state.goal}</span>
          </span>
          {met && (
            <span
              className={`pp-wide flex items-center gap-1.5 rounded-[8px] bg-sticker-white px-3 py-1.5 text-xl text-album-cobalt ${stamp ? 'pp-slap-late' : ''}`}
            >
              <CheckIcon className="size-6" /> Náð
            </span>
          )}
        </div>
        <ol className="flex gap-1.5">
          {dayLetters.map((letter, d) => (
            <li
              // biome-ignore lint/suspicious/noArrayIndexKey: prototype
              key={d}
              aria-label={`${dayNames[d]}${trained.has(d) ? ', æft' : ''}`}
              className={`pp-num grid size-9 place-items-center rounded-full text-base ${
                trained.has(d)
                  ? 'bg-sticker-white text-print-ink'
                  : d === today
                    ? 'border-[3px] border-sticker-white text-sticker-white'
                    : 'text-sticker-white/45'
              }`}
            >
              {letter}
            </li>
          ))}
        </ol>
      </div>
      <div className="flex flex-col gap-3 px-6 py-5">
        <h2 className="pp-wide text-lg text-cobalt-ink-tint">Markmiði náð</h2>
        <span className="flex items-center gap-3">
          <PennantIcon className="size-10" />
          <span className="pp-num text-[clamp(48px,9vh,84px)] leading-none">{state.weeksMet}</span>
        </span>
        <span className="text-lg font-bold text-cobalt-ink-tint">{state.weeksMet === 1 ? 'vika' : 'vikur'}</span>
      </div>
      <div className={`flex flex-col gap-3 px-6 py-5 ${pulse ? 'pp-pulse' : ''}`}>
        {span === null ? (
          <>
            <h2 className="pp-wide text-lg text-cobalt-ink-tint">Allt opið</h2>
            <OpenLockIcon className="size-14" />
          </>
        ) : (
          <>
            <h2 className="pp-wide flex items-center gap-2 text-lg text-cobalt-ink-tint">
              <LockIcon className="size-5" /> Næst opnast
            </h2>
            <span className="pp-wide text-[clamp(30px,5vh,46px)] leading-none">{difficultyName[span.difficulty]}</span>
            <span className="h-4 overflow-hidden rounded-full bg-album-cobalt-deep">
              <span
                className="block h-full rounded-full bg-sticker-white"
                style={{ width: `${(Math.max(0, span.done) / span.size) * 100}%` }}
              />
            </span>
            <span className="text-lg font-bold">
              {daysWord(span.daysLeft)} í viðbót
            </span>
          </>
        )}
      </div>
    </section>
  );
}

function HomeB({ state, go }: VariantProps) {
  const [tapped, setTapped] = useState<string | null>(null);
  const [nudge, setNudge] = useState(0);
  return (
    <div className="flex h-full flex-col gap-[3vh] overflow-y-auto px-[3vw] py-[4vh]">
      <PlayerHead />
      <Scoreboard key={nudge} state={state} pulse={nudge > 0} />
      <ul className="grid grid-cols-3 gap-5">
        {sessions.map((s) => {
          const d = sessionDifficulty(s);
          const open = isOpen(state, d);
          const fresh = state.justOpened === d;
          return (
            <li key={tapped === s.id ? `${s.id}-${nudge}` : s.id} className={tapped === s.id ? 'pp-wiggle' : ''}>
              {open ? (
                <OpenCard session={s} fresh={fresh} onClick={() => go('start', s.id)} />
              ) : (
                <TapedCard
                  session={s}
                  onClick={() => {
                    setTapped(s.id);
                    setNudge((n) => n + 1);
                  }}
                />
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function OpenCard({ session, fresh, onClick }: { session: Session; fresh: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`pp-lift relative flex w-full flex-col gap-3 rounded-[14px] bg-sticker-white p-4 text-left text-album-cobalt transition-transform hover:-translate-y-0.5 ${fresh ? 'pp-slap' : ''}`}
    >
      {fresh && (
        <span className="pp-wide absolute -top-3 -left-2 flex -rotate-3 items-center gap-1 rounded-[6px] bg-print-ink px-2.5 py-1 text-sm text-sticker-white">
          <OpenLockIcon className="size-4" /> Nýtt
        </span>
      )}
      <span className="pp-wide text-2xl leading-none">{session.name}</span>
      <Minis session={session} />
      <span className="text-sm font-bold text-print-ink/70">
        {difficultyName[sessionDifficulty(session)]} · {session.exerciseIds.length} æfingar
      </span>
    </button>
  );
}

/** A locked card keeps its face, taped over with a band that names the Difficulty it waits for. */
function TapedCard({ session, onClick }: { session: Session; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-disabled="true"
      aria-label={`${session.name}, læst þar til ${difficultyName[sessionDifficulty(session)]} opnast`}
      className="relative flex w-full flex-col gap-3 overflow-hidden rounded-[14px] bg-sticker-white/35 p-4 text-left text-album-cobalt-deep"
    >
      <span className="pp-wide text-2xl leading-none">{session.name}</span>
      <Minis session={session} />
      <span className="text-sm font-bold">{session.exerciseIds.length} æfingar</span>
      <span className="pp-back pp-wide absolute inset-x-[-10%] top-[68%] flex -translate-y-1/2 -rotate-3 items-center justify-center gap-2 border-y-4 border-sticker-white py-2 text-xl text-sticker-white">
        <LockIcon className="size-6" /> {difficultyName[sessionDifficulty(session)]}
      </span>
    </button>
  );
}

function StartB({ state, go, session }: VariantProps & { session: Session }) {
  return (
    <div className="flex h-full flex-col gap-[3vh] px-[3vw] py-[4vh]">
      <BackLink onClick={() => go('home')} />
      <Scoreboard state={state} />
      <h1 className="pp-wide text-[clamp(40px,7vh,72px)] leading-[0.95]">{session.name}</h1>
      <ol className="grid max-w-[1000px] grid-cols-6 gap-4 [&>*]:min-w-0">
        {session.exerciseIds.map((id, i) => {
          const e = exercises[id];
          return e ? (
            // biome-ignore lint/suspicious/noArrayIndexKey: prototype
            <li key={`${i}-${id}`}>
              <Sticker exercise={e} tilt={i % 2 ? 1.4 : -1.8} small />
            </li>
          ) : null;
        })}
      </ol>
      <button
        type="button"
        className="pp-lift pp-wide mt-auto flex w-fit items-center gap-3 rounded-[14px] bg-sticker-white px-8 py-4 text-3xl text-album-cobalt"
      >
        <PlayIcon className="size-7" /> Byrja
      </button>
    </div>
  );
}

function ScoringB({ state, go }: VariantProps) {
  const [seenUnlock, setSeenUnlock] = useState(false);
  const ran = sessions.find((s) => s.id === state.sessionId) ?? sessions[0];
  if (!ran) return null;
  const opened = state.runOpened;
  if (opened && !state.offline && !seenUnlock) {
    const newly = sessions.filter((s) => sessionDifficulty(s) === opened);
    return (
      <div className="flex h-full flex-col items-center justify-center gap-[4vh] px-[3vw] py-[4vh] text-center">
        <span className="pp-slap grid size-36 place-items-center rounded-full bg-sticker-white text-album-cobalt">
          <OpenLockIcon className="size-20" />
        </span>
        <h1 className="pp-rise flex flex-col items-center" style={{ animationDelay: '200ms' }}>
          <span className="pp-num text-[clamp(90px,20vh,190px)] leading-[0.86] tracking-[-0.03em] uppercase">
            {difficultyName[opened]}
          </span>
          <span className="pp-wide text-[clamp(36px,7vh,64px)]">er opið!</span>
        </h1>
        <ul className="pp-rise flex gap-4" style={{ animationDelay: '450ms' }}>
          {newly.map((s) => (
            <li key={s.id} className="pp-lift flex flex-col gap-2 rounded-[14px] bg-sticker-white p-4 text-album-cobalt">
              <span className="pp-wide text-xl">{s.name}</span>
              <Minis session={s} />
            </li>
          ))}
        </ul>
        <BigAction onClick={() => setSeenUnlock(true)}>Áfram</BigAction>
      </div>
    );
  }
  return (
    <div className="flex h-full flex-col gap-[3vh] overflow-y-auto px-[3vw] py-[4vh]">
      <h1 className="pp-wide text-[clamp(44px,8vh,80px)] leading-[0.95]">Settið er klárað!</h1>
      {!state.offline && <Scoreboard state={state} stamp={state.runMetWeek} />}
      <div className="pp-sheet grid grid-cols-6 gap-4 [&>*]:min-w-0 rounded-[20px] px-[2.2vw] py-[3vh]">
        {ran.exerciseIds.map((id, i) => {
          const e = exercises[id];
          return e ? (
            // biome-ignore lint/suspicious/noArrayIndexKey: prototype
            <div key={`${i}-${id}`} className="flex flex-col items-center gap-1">
              <Sticker exercise={e} tilt={i % 2 ? 1.4 : -1.8} small />
              <span className="pp-num text-sm text-cobalt-ink-tint">{i + 1}</span>
            </div>
          ) : null;
        })}
      </div>
      <div className="mt-auto flex justify-end">
        <BigAction onClick={() => go('home')}>Búið</BigAction>
      </div>
    </div>
  );
}
