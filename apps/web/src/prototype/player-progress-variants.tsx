// PROTOTYPE (#65), throwaway. Three variants of how locks and the week look to the Player, with a
// state panel standing in for the Player's read and the run result.
import { useState } from 'react';
import './player-progress.css';
import {
  difficulties,
  difficultyName,
  initialState,
  type ProtoState,
  scenarios,
  sessionDifficulty,
  sessions,
} from './player-progress-data.ts';
import { VariantA } from './player-progress-variant-a.tsx';
import { VariantB } from './player-progress-variant-b.tsx';
import { VariantC } from './player-progress-variant-c.tsx';
import { PrototypeSwitcher } from './switcher.tsx';

export type VariantProps = {
  state: ProtoState;
  go: (screen: ProtoState['screen'], sessionId?: string) => void;
};

export const variants = {
  A: { name: 'Album chapters', Component: VariantA },
  B: { name: 'Scoreboard', Component: VariantB },
  C: { name: 'Calendar spine and next door', Component: VariantC },
} as const;
export type VariantKey = keyof typeof variants;

export function PlayerProgressPrototype({ variant, onVariant }: { variant: VariantKey; onVariant: (v: VariantKey) => void }) {
  // ?scenario=<n>&screen=<screen> open a state directly, for screenshots and links.
  const [state, setState] = useState<ProtoState>(() => {
    const params = new URLSearchParams(window.location.search);
    const scenario = scenarios[Number(params.get('scenario'))]?.state ?? {};
    const screen = params.get('screen') as ProtoState['screen'] | null;
    return { ...initialState, ...scenario, ...(screen ? { screen } : {}) };
  });
  const set = (patch: Partial<ProtoState>) => setState((s) => ({ ...s, ...patch }));
  const go: VariantProps['go'] = (screen, sessionId) => set(sessionId ? { screen, sessionId } : { screen });
  const { Component } = variants[variant];
  return (
    <div className={`pp-page fixed inset-0 z-10 overflow-hidden ${new URLSearchParams(window.location.search).get('still') ? 'pp-still' : ''}`}>
      {/* Remounted per screen and variant so arrival motion replays. */}
      <Component key={`${variant}-${state.screen}-${state.sessionId}-${JSON.stringify(state)}`} state={state} go={go} />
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

/** Not part of the design: the knobs standing in for real data. */
function StatePanel({ state, set }: { state: ProtoState; set: (patch: Partial<ProtoState>) => void }) {
  const [open, setOpen] = useState(new URLSearchParams(window.location.search).get('panel') === '1');
  const stepper = (label: string, key: 'trainedDays' | 'weekDays' | 'goal' | 'weeksMet', min: number, max: number) => (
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
    <div className="fixed top-3 right-3 z-30 w-72 rounded-lg border border-white/20 bg-black/85 p-3 font-mono text-[12px] text-white shadow-2xl">
      <button type="button" className="flex w-full justify-between font-bold" onClick={() => setOpen(!open)}>
        <span>PROTOTYPE STATE</span>
        <span>{open ? '–' : '+'}</span>
      </button>
      {open && (
        <div className="mt-2 flex flex-col gap-2">
          <div className="flex gap-1">
            {(['home', 'start', 'scoring'] as const).map((screen) => (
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
          <select
            className="rounded bg-white/15 p-1"
            value={state.sessionId}
            onChange={(e) => set({ sessionId: e.target.value })}
          >
            {sessions.map((s) => (
              <option key={s.id} value={s.id} className="text-black">
                {s.name} ({difficultyName[sessionDifficulty(s)]})
              </option>
            ))}
          </select>
          {stepper('Trained Days (total)', 'trainedDays', 0, 14)}
          {stepper('This week, Days', 'weekDays', 0, 7)}
          {stepper('Weekly Goal', 'goal', 1, 7)}
          {stepper('Weeks met', 'weeksMet', 0, 30)}
          <label className="flex items-center justify-between">
            <span>Run opened</span>
            <select
              className="rounded bg-white/15 p-1"
              value={state.runOpened ?? ''}
              onChange={(e) => set({ runOpened: (e.target.value || null) as ProtoState['runOpened'] })}
            >
              <option value="" className="text-black">
                nothing
              </option>
              {difficulties.slice(1).map((d) => (
                <option key={d} value={d} className="text-black">
                  {difficultyName[d]}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center justify-between">
            <span>Run met the week</span>
            <input type="checkbox" checked={state.runMetWeek} onChange={(e) => set({ runMetWeek: e.target.checked })} />
          </label>
          <label className="flex items-center justify-between">
            <span>Scored offline (no sync yet)</span>
            <input type="checkbox" checked={state.offline} onChange={(e) => set({ offline: e.target.checked })} />
          </label>
          <label className="flex items-center justify-between">
            <span>Home: just opened</span>
            <select
              className="rounded bg-white/15 p-1"
              value={state.justOpened ?? ''}
              onChange={(e) => set({ justOpened: (e.target.value || null) as ProtoState['justOpened'] })}
            >
              <option value="" className="text-black">
                nothing
              </option>
              {difficulties.slice(1).map((d) => (
                <option key={d} value={d} className="text-black">
                  {difficultyName[d]}
                </option>
              ))}
            </select>
          </label>
          <div className="border-t border-white/20 pt-2">Scenarios</div>
          {scenarios.map((s) => (
            <button key={s.name} type="button" onClick={() => set(s.state)} className="rounded bg-white/10 px-2 py-1 text-left">
              {s.name}
            </button>
          ))}
          <pre className="max-h-24 overflow-auto rounded bg-white/5 p-1 text-[10px]">{JSON.stringify(state, null, 1)}</pre>
        </div>
      )}
    </div>
  );
}
