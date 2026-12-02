// PROTOTYPE (#65), throwaway. Variant C, "Calendar spine and the next door": the week runs down the
// left edge as seven Days, weeks met hang below as pennants. Only open Sessions show; at the end of
// the row stands one door, the next Difficulty, with a ball per Day it needs. Framhald stays out of
// sight until Miðstig opens. Unlocks and the week are dealt into the scoring sheet as stickers.
import {
  BackLink,
  Ball,
  BigAction,
  CheckIcon,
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
  dayLetters,
  dayNames,
  daysAcc,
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

export function VariantC(props: VariantProps) {
  const { state } = props;
  if (state.screen === 'scoring') return <ScoringC {...props} />;
  if (state.screen === 'start') {
    const session = sessions.find((s) => s.id === state.sessionId);
    if (session && isOpen(state, sessionDifficulty(session))) return <StartC {...props} session={session} />;
    return <DoorC {...props} />;
  }
  return <HomeC {...props} />;
}

function Spine({ state }: { state: ProtoState }) {
  const { trained, today } = weekShape(state.weekDays);
  const met = state.weekDays >= state.goal;
  return (
    <aside className="flex h-full flex-col items-center gap-2 rounded-[14px] bg-album-cobalt-deep px-3 py-4">
      <ol className="flex flex-col gap-2" aria-label="Vikan">
        {dayLetters.map((letter, d) => (
          <li
            // biome-ignore lint/suspicious/noArrayIndexKey: prototype
            key={d}
            aria-label={`${dayNames[d]}${trained.has(d) ? ', æft' : ''}`}
            className={`relative grid h-[7.2vh] min-h-11 w-16 place-items-center rounded-[10px] ${
              trained.has(d)
                ? 'pp-lift bg-sticker-white text-album-cobalt'
                : d === today
                  ? '-translate-y-0.5 border-[5px] border-sticker-white'
                  : 'border-[3px] border-dashed border-sticker-white/45 text-sticker-white/60'
            }`}
          >
            {trained.has(d) ? <Ball filled className="size-8" /> : <span className="pp-num text-xl">{letter}</span>}
          </li>
        ))}
      </ol>
      <div className="mt-2 flex flex-col items-center">
        <span className="pp-num text-3xl leading-none">
          {state.weekDays}/{state.goal}
        </span>
        {met && <CheckIcon className="size-8" />}
      </div>
      <div className="mt-auto flex w-16 flex-wrap justify-center gap-0.5" aria-label={`Markmiði náð í ${state.weeksMet} vikur`}>
        {Array.from({ length: Math.min(state.weeksMet, 12) }, (_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: prototype
          <PennantIcon key={i} className="size-5" />
        ))}
        {state.weeksMet > 12 && <span className="pp-num text-sm">+{state.weeksMet - 12}</span>}
      </div>
    </aside>
  );
}

function HomeC({ state, go }: VariantProps) {
  const open = sessions.filter((s) => isOpen(state, sessionDifficulty(s)));
  const span = unlockSpan(state);
  return (
    <div className="grid h-full grid-cols-[auto_1fr] gap-[3vw] px-[3vw] py-[4vh]">
      <Spine state={state} />
      <div className="flex min-h-0 flex-col gap-[4vh]">
        <PlayerHead />
        <ul className="flex flex-wrap items-end gap-6 overflow-y-auto pb-6">
          {open.map((s) => (
            <li key={s.id} className={state.justOpened === sessionDifficulty(s) ? 'pp-slap' : ''}>
              <PageCard session={s} fresh={state.justOpened === sessionDifficulty(s)} onClick={() => go('start', s.id)} />
            </li>
          ))}
          {span && (
            <li>
              <button
                type="button"
                onClick={() => go('start', sessions.find((s) => sessionDifficulty(s) === span.difficulty)?.id)}
                aria-label={`${difficultyName[span.difficulty]}, læst. ${daysWord(span.daysLeft)} í viðbót.`}
                className="flex flex-col items-center gap-3"
              >
                <span className="relative block h-56 w-44">
                  <span className="absolute inset-0 rotate-[4deg]">
                    <StickerBack />
                  </span>
                  <span className="absolute inset-0 -rotate-2">
                    <StickerBack label={difficultyName[span.difficulty]} />
                  </span>
                </span>
                <BallRow done={span.done} size={span.size} />
                <span className="text-lg font-bold text-cobalt-ink-tint">{daysWord(span.daysLeft)} í viðbót</span>
              </button>
            </li>
          )}
        </ul>
      </div>
    </div>
  );
}

function BallRow({ done, size, big = false }: { done: number; size: number; big?: boolean }) {
  return (
    <span className={`flex flex-wrap gap-1.5 ${big ? '' : 'justify-center'}`} style={{ maxWidth: big ? undefined : '13rem' }}>
      {Array.from({ length: size }, (_, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: prototype
        <Ball key={i} filled={i < done} className={big ? 'size-16' : 'size-8'} />
      ))}
    </span>
  );
}

/** An open Session as a page with its first three stickers fanned on it. */
function PageCard({ session, fresh, onClick }: { session: Session; fresh: boolean; onClick: () => void }) {
  const fan = session.exerciseIds.slice(0, 3).map((id) => exercises[id]);
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex w-56 flex-col gap-3 rounded-[20px] bg-album-cobalt-deep p-4 text-left transition-transform hover:-translate-y-1"
    >
      <span className="relative block h-36">
        {fan.map((e, i) =>
          e ? (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: prototype
              key={i}
              className="absolute top-0 w-24"
              style={{ left: `${i * 30}%`, transform: `rotate(${[-2, 1, 2][i]}deg)`, zIndex: 3 - i }}
            >
              <Sticker exercise={e} small />
            </span>
          ) : null,
        )}
      </span>
      <span className="flex items-center gap-2">
        <span className="pp-wide text-xl leading-none">{session.name}</span>
        {fresh && (
          <span className="pp-wide flex items-center gap-1 rounded-[6px] bg-sticker-white px-2 py-0.5 text-xs text-album-cobalt">
            <OpenLockIcon className="size-3.5" /> Nýtt
          </span>
        )}
      </span>
      <span className="text-sm font-bold text-cobalt-ink-tint">{session.exerciseIds.length} æfingar</span>
    </button>
  );
}

/** Behind the door: the next Difficulty's Sessions, names only, and the balls still to earn. */
function DoorC({ state, go }: VariantProps) {
  const span = unlockSpan(state);
  if (!span) return <HomeC state={state} go={go} />;
  const behind = sessions.filter((s) => sessionDifficulty(s) === span.difficulty);
  return (
    <div className="flex h-full flex-col gap-[4vh] px-[3vw] py-[4vh]">
      <BackLink onClick={() => go('home')} />
      <h1 className="pp-wide flex items-center gap-4 text-[clamp(44px,9vh,92px)] leading-[0.95]">
        <LockIcon className="size-[0.8em]" /> {difficultyName[span.difficulty]}
      </h1>
      <ul className="flex flex-wrap gap-5">
        {behind.map((s) => (
          <li
            key={s.id}
            className="pp-lift pp-back flex w-64 flex-col gap-3 rounded-[14px] border-[6px] border-sticker-white p-4"
          >
            <span className="pp-wide text-2xl leading-none">{s.name}</span>
            <Minis session={s} locked />
          </li>
        ))}
      </ul>
      <div className="flex flex-col gap-3">
        <BallRow done={span.done} size={span.size} big />
        <p className="pp-wide text-3xl">Æfðu {daysAcc(span.daysLeft)} í viðbót</p>
      </div>
    </div>
  );
}

function StartC({ go, session }: VariantProps & { session: Session }) {
  return (
    <div className="flex h-full flex-col gap-[3vh] px-[3vw] py-[4vh]">
      <BackLink onClick={() => go('home')} />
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

function ScoringC({ state, go }: VariantProps) {
  const ran = sessions.find((s) => s.id === state.sessionId) ?? sessions[0];
  if (!ran) return null;
  const opened = state.offline ? null : state.runOpened;
  const week = state.runMetWeek && !state.offline;
  const line = [opened && `${difficultyName[opened]} er opið!`, week && 'Vikumarkmiði náð!'].filter(Boolean).join(' ');
  return (
    <div className="flex h-full flex-col gap-[3vh] overflow-y-auto px-[3vw] py-[4vh]">
      <h1 className="pp-wide text-[clamp(44px,8vh,80px)] leading-[0.95]">Settið er klárað!</h1>
      <div className="pp-sheet flex flex-col gap-5 rounded-[20px] px-[2.2vw] py-[3vh]">
        <div className="flex items-end gap-4">
          <div className="grid flex-1 grid-cols-6 gap-4 [&>*]:min-w-0">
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
          {(opened || week) && (
            <div className="flex gap-4 border-l-[3px] border-dashed border-sticker-white/30 pl-4">
              {opened && (
                <AwardSticker label={`${difficultyName[opened]} opið`} delay={700}>
                  <OpenLockIcon className="size-14 text-sticker-white" />
                </AwardSticker>
              )}
              {week && (
                <AwardSticker label="Markmið náð" delay={opened ? 950 : 700}>
                  <span className="flex flex-wrap justify-center gap-1 px-2">
                    {Array.from({ length: state.goal }, (_, i) => (
                      // biome-ignore lint/suspicious/noArrayIndexKey: prototype
                      <Ball key={i} filled className="size-7" />
                    ))}
                  </span>
                </AwardSticker>
              )}
            </div>
          )}
        </div>
        {line && (
          <p className="pp-rise pp-wide text-3xl" style={{ animationDelay: '1200ms' }}>
            {line}
          </p>
        )}
      </div>
      <div className="mt-auto flex justify-end">
        <BigAction onClick={() => go('home')}>Búið</BigAction>
      </div>
    </div>
  );
}

/** A reward dealt into the sheet: a sticker with a cobalt face, since no Skill hue may stand in. */
function AwardSticker({ label, delay, children }: { label: string; delay: number; children: React.ReactNode }) {
  return (
    <div className="pp-slap w-32" style={{ animationDelay: `${delay}ms`, animationDuration: '360ms' }}>
      <div className="pp-lift pp-peel rounded-[12px] bg-sticker-white p-1.5">
        <div className="flex aspect-5/6 flex-col overflow-hidden rounded-lg bg-album-cobalt">
          <span className="grid flex-1 place-items-center">{children}</span>
          <span className="pp-wide bg-print-ink px-2 py-1.5 text-center text-[12px] leading-tight text-sticker-white">
            {label}
          </span>
        </div>
      </div>
    </div>
  );
}
