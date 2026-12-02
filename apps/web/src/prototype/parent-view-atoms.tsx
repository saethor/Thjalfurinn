// PROTOTYPE (#66), throwaway. Small pieces the three Parent variants share. Layouts are not shared.
import type { ReactNode } from 'react';
import { dayLetters, dayNames, type ParentState, weekShape } from './parent-view-data.ts';

export function Chevron({ className = 'size-5', back = false }: { className?: string; back?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path
        d={back ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Back({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="-ml-1 flex items-center gap-1 self-start py-1 font-bold">
      <Chevron back className="size-5" />
      {label}
    </button>
  );
}

export function PlayerTitle({ size = 'large' }: { size?: 'large' | 'small' }) {
  return (
    <h1 className="flex items-baseline gap-3">
      <span className={`pp-num ${size === 'large' ? 'text-4xl' : 'text-2xl'}`}>34</span>
      <span className={`pp-wide ${size === 'large' ? 'text-3xl' : 'text-xl'}`}>Óliver</span>
    </h1>
  );
}

/** The seven weekdays: a trained Day is a solid white disc, today is outlined. */
export function WeekDays({ state, size = 'size-9' }: { state: ParentState; size?: string }) {
  const { trained, today } = weekShape(state.weekDays);
  return (
    <ol className="flex justify-between gap-1">
      {dayLetters.map((letter, d) => (
        <li
          // biome-ignore lint/suspicious/noArrayIndexKey: prototype
          key={d}
          aria-label={`${dayNames[d]}${trained.has(d) ? ', æfði' : ''}`}
          className={`pp-num grid ${size} place-items-center rounded-full text-sm ${
            trained.has(d)
              ? 'bg-sticker-white text-print-ink'
              : d === today
                ? 'border-[3px] border-sticker-white text-sticker-white'
                : 'text-sticker-white/50'
          }`}
        >
          {letter}
        </li>
      ))}
    </ol>
  );
}

export function Note({ children }: { children: ReactNode }) {
  return <p className="text-[15px] leading-snug text-cobalt-ink-tint">{children}</p>;
}
