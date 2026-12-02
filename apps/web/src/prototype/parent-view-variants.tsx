// PROTOTYPE (#66), throwaway. Three variants of the Parent's view of a Player on a phone, with a
// state panel standing in for the Player's read.
import { type ReactNode, useState } from 'react';
import './player-progress.css';
import {
  difficulties,
  difficultyName,
  initialState,
  type ParentState,
  scenarios,
} from './parent-view-data.ts';
import { VariantA } from './parent-view-variant-a.tsx';
import { VariantB } from './parent-view-variant-b.tsx';
import { VariantC } from './parent-view-variant-c.tsx';
import { VariantD } from './parent-view-variant-d.tsx';
import { PrototypeSwitcher } from './switcher.tsx';

export type VariantProps = {
  state: ParentState;
  set: (patch: Partial<ParentState>) => void;
};

export const variants = {
  A: { name: 'One Player page', Component: VariantA },
  B: { name: 'All on the Parent home', Component: VariantB },
  C: { name: 'Mirror and settings', Component: VariantC },
  D: { name: 'Every Player on one page', Component: VariantD },
} as const;
export type VariantKey = keyof typeof variants;

export function ParentViewPrototype({ variant, onVariant }: { variant: VariantKey; onVariant: (v: VariantKey) => void }) {
  const params = new URLSearchParams(window.location.search);
  const [state, setState] = useState<ParentState>(() => {
    const raw = params.get('scenario');
    const scenario = (raw === null ? undefined : scenarios[Number(raw)]?.state) ?? {};
    const screen = params.get('screen') as ParentState['screen'] | null;
    return { ...initialState, ...scenario, ...(screen ? { screen } : {}) };
  });
  const set = (patch: Partial<ParentState>) => setState((s) => ({ ...s, ...patch }));
  const { Component } = variants[variant];
  return (
    <div className={`pp-page fixed inset-0 z-10 overflow-y-auto ${params.get('still') ? 'pp-still' : ''}`}>
      <Phone wide={variant === 'D'}>
        <Component state={state} set={set} />
      </Phone>
      <StatePanel state={state} set={set} />
      <PrototypeSwitcher
        keys={Object.keys(variants) as VariantKey[]}
        current={variant}
        label={(k) => `${k} (${variants[k].name})`}
        onChange={onVariant}
      />
    </div>
  );
}

/** The phone's width on a laptop; the whole page on a phone. Wide variants use the laptop's width. */
function Phone({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  return (
    <div
      className={`mx-auto flex min-h-full w-full flex-col gap-6 px-5 pt-6 pb-28 ${wide ? 'max-w-[1360px] md:gap-8 md:px-8 md:pt-10' : 'max-w-[430px]'}`}
    >
      {children}
    </div>
  );
}

/** Not part of the design: the knobs standing in for real data. */
function StatePanel({ state, set }: VariantProps) {
  const [open, setOpen] = useState(new URLSearchParams(window.location.search).get('panel') === '1');
  const stepper = (label: string, key: 'trainedDays' | 'weekDays' | 'weeksMet', min: number, max: number) => (
    <label className="flex items-center justify-between gap-2">
      <span>{label}</span>
      <span className="flex items-center gap-1">
        <button type="button" className="rounded bg-white/15 px-2" onClick={() => set({ [key]: Math.max(min, state[key] - 1) })}>
          −
        </button>
        <span className="w-6 text-center tabular-nums">{state[key]}</span>
        <button type="button" className="rounded bg-white/15 px-2" onClick={() => set({ [key]: Math.min(max, state[key] + 1) })}>
          +
        </button>
      </span>
    </label>
  );
  return (
    <div
      className={`fixed right-3 bottom-16 z-30 rounded-lg border border-white/20 bg-black/85 p-2 font-mono text-[12px] text-white shadow-2xl ${open ? 'w-72' : 'w-auto'}`}
    >
      <button type="button" className="flex w-full justify-between gap-3 font-bold" onClick={() => setOpen(!open)}>
        <span>STATE</span>
        <span>{open ? '–' : '+'}</span>
      </button>
      {open && (
        <div className="mt-2 flex flex-col gap-2">
          <div className="flex gap-1">
            {(['home', 'player'] as const).map((screen) => (
              <button
                key={screen}
                type="button"
                onClick={() => set({ screen })}
                className={`flex-1 rounded px-1 py-1 ${state.screen === screen ? 'bg-white text-black' : 'bg-white/15'}`}
              >
                {screen}
              </button>
            ))}
          </div>
          {stepper('Trained Days (total)', 'trainedDays', 0, 14)}
          {stepper('This week, Days', 'weekDays', 0, 7)}
          {stepper('Weeks met', 'weeksMet', 0, 30)}
          <button
            type="button"
            className="rounded bg-white/10 px-2 py-1 text-left"
            onClick={() => set({ weekGoal: state.setGoal, weekDays: 0 })}
          >
            Next Monday (raise takes effect, week resets)
          </button>
          <div className="text-white/60">
            goal this week {state.weekGoal}, set {state.setGoal}, opened up to {difficultyName[state.openedUpTo]} (
            {difficulties.length} Difficulties)
          </div>
          <div className="border-t border-white/20 pt-2">Scenarios</div>
          {scenarios.map((s) => (
            <button key={s.name} type="button" onClick={() => set(s.state)} className="rounded bg-white/10 px-2 py-1 text-left">
              {s.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
