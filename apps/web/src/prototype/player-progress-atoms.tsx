// PROTOTYPE (#65), throwaway. Album atoms the three variants share: stickers, backs, slots, icons.
// Layouts are not shared; each variant owns its own.
import type { ReactNode } from 'react';
import { PlaceholderFigure } from '../session-run/placeholder-figure.tsx';
import { skillFills } from '../session-run/skill-hues.ts';
import { type Exercise, exercises, type Session } from './player-progress-data.ts';

export function LockIcon({ className = 'size-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <rect x="4.5" y="10.5" width="15" height="10" rx="2.2" fill="currentColor" />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="currentColor" strokeWidth="2.4" />
    </svg>
  );
}

export function OpenLockIcon({ className = 'size-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <rect x="4.5" y="10.5" width="15" height="10" rx="2.2" fill="currentColor" />
      <path d="M8 10.5V7a4 4 0 0 1 7.6-1.7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export function CheckIcon({ className = 'size-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path
        d="M5 12.5l4.5 4.5L19 7.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function PlayIcon({ className = 'size-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path d="M7 4.8v14.4c0 .8.9 1.3 1.6.8l11-7.2a1 1 0 0 0 0-1.6l-11-7.2C7.9 3.5 7 4 7 4.8z" fill="currentColor" />
    </svg>
  );
}

/** A pennant: one week met. */
export function PennantIcon({ className = 'size-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path d="M5 3v18" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M6.2 4h12.3l-3.6 4.5 3.6 4.5H6.2z" fill="currentColor" />
    </svg>
  );
}

/** A football, filled white when the Day was trained, a dashed outline when it wasn't. */
export function Ball({ filled, className = 'size-10' }: { filled: boolean; className?: string }) {
  if (!filled) {
    return (
      <svg viewBox="0 0 40 40" aria-hidden="true" className={className}>
        <circle cx="20" cy="20" r="17" fill="none" stroke="white" strokeOpacity="0.55" strokeWidth="3" strokeDasharray="5 4" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" className={className}>
      <circle cx="20" cy="20" r="17.5" fill="white" stroke="var(--color-print-ink)" strokeWidth="2.5" />
      <path d="M20 12.5l7 5-2.7 8.2h-8.6L13 17.5z" fill="var(--color-print-ink)" />
      <path
        d="M20 12.5V4M27 17.5l8-3M24.3 25.7l5 6.8M15.7 25.7l-5 6.8M13 17.5l-8-3"
        stroke="var(--color-print-ink)"
        strokeWidth="2.2"
      />
    </svg>
  );
}

/** An Exercise sticker: white border, Skill-hue face, ink figure, ink plate, peel corner. */
export function Sticker({
  exercise,
  tilt = 0,
  small = false,
}: {
  exercise: Exercise;
  tilt?: number;
  small?: boolean;
}) {
  const [first] = exercise.skills;
  return (
    <div
      className={`pp-lift pp-peel min-w-0 rounded-[12px] bg-sticker-white text-print-ink ${small ? 'p-1' : 'p-1.5'}`}
      style={{ transform: tilt ? `rotate(${tilt}deg)` : undefined }}
    >
      <div className={`relative flex aspect-5/6 flex-col overflow-hidden rounded-lg ${first ? skillFills[first] : ''}`}>
        <span className={`pp-num absolute top-1 right-2 ${small ? 'text-xs' : 'text-base'}`}>
          {String(exercise.no).padStart(2, '0')}
        </span>
        <PlaceholderFigure className="min-h-0 w-full flex-1 px-[14%] pt-[16%] pb-[4%]" />
        <span
          lang="is"
          className={`pp-wide bg-print-ink px-2 leading-tight [overflow-wrap:anywhere] hyphens-auto text-sticker-white ${small ? 'py-1 text-[11px]' : 'py-1.5 text-[14px]'}`}
        >
          {exercise.name}
        </span>
      </div>
    </div>
  );
}

/** A locked sticker back: stripes, a 6px white border, the lock and the sticker number. */
export function StickerBack({ no, label, tilt = 0 }: { no?: number; label?: string; tilt?: number }) {
  return (
    <div
      className="pp-lift pp-back flex aspect-5/6 flex-col items-center justify-center gap-2 rounded-[12px] border-[6px] border-sticker-white text-sticker-white"
      style={{ transform: tilt ? `rotate(${tilt}deg)` : undefined }}
    >
      <LockIcon className="size-[34%]" />
      {no !== undefined && <span className="pp-num text-lg">{String(no).padStart(2, '0')}</span>}
      {label && <span className="pp-wide px-2 text-center text-xs leading-tight text-cobalt-ink-tint">{label}</span>}
    </div>
  );
}

/** A Session's Exercises as a row of small hue tiles, like the builder's tray minis. */
export function Minis({ session, locked = false }: { session: Session; locked?: boolean }) {
  return (
    <span className="flex gap-1">
      {session.exerciseIds.map((id, index) => {
        const e = exercises[id];
        const [first] = e?.skills ?? [];
        return (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: prototype
            key={`${index}-${id}`}
            className={`h-6 w-5 rounded-[4px] ${locked ? 'border-2 border-dashed border-sticker-white/45' : first ? skillFills[first] : ''}`}
          />
        );
      })}
    </span>
  );
}

/** One Day as a slot: dashed when empty, solid white when trained. */
export function DaySlot({
  filled,
  children,
  extra = false,
  slap = false,
  className = 'h-14 w-12',
}: {
  filled: boolean;
  children?: ReactNode;
  extra?: boolean;
  slap?: boolean;
  className?: string;
}) {
  return (
    <span
      className={`grid place-items-center rounded-[10px] ${className} ${
        filled
          ? `bg-sticker-white text-album-cobalt ${extra ? 'opacity-80' : ''}`
          : 'border-[3px] border-dashed border-sticker-white/50 text-sticker-white/60'
      } ${slap ? 'pp-slap-late' : ''}`}
    >
      {children}
    </span>
  );
}

export function BigAction({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="pp-lift pp-wide rounded-[14px] bg-sticker-white px-7 py-4 text-2xl text-album-cobalt transition-transform hover:-translate-y-0.5"
    >
      {children}
    </button>
  );
}

export function BackLink({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="pp-wide flex items-center gap-2 self-start rounded-full border-2 border-sticker-white/40 px-4 py-2 text-sm"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4">
        <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      </svg>
      Til baka
    </button>
  );
}

export function PlayerHead() {
  return (
    <div className="flex items-baseline gap-3">
      <span className="pp-num text-5xl">34</span>
      <span className="pp-wide text-3xl">Óliver</span>
    </div>
  );
}
