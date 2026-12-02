// PROTOTYPE (#66), variant D: C's mirror on the Parent home, for every Player at once. Each Player is
// a column (their scoreboard as they see it, then their settings), stacked on a phone and side by
// side on a landscape tablet or a laptop. The Weekly Goal and the Difficulties still open C's screens.
import { useState } from 'react';
import { Note } from './parent-view-atoms.tsx';
import { daysWord, openTo, type ParentState, pendingGoal, settingName } from './parent-view-data.ts';
import { DifficultyC, GoalC, Mirror, SettingRow } from './parent-view-variant-c.tsx';
import type { VariantProps } from './parent-view-variants.tsx';

type Column = { id: string; name: string; number: number; state: ParentState; set: (patch: Partial<ParentState>) => void };

const sara: ParentState = { screen: 'home', trainedDays: 1, weekDays: 1, weekGoal: 2, setGoal: 2, openedUpTo: 'beginner', weeksMet: 0 };
const bjarki: ParentState = { screen: 'home', trainedDays: 12, weekDays: 3, weekGoal: 3, setGoal: 4, openedUpTo: 'beginner', weeksMet: 6 };

export function VariantD({ state, set }: VariantProps) {
  const [others, setOthers] = useState<Record<string, ParentState>>({ sara, bjarki });
  const [open, setOpen] = useState<{ id: string; screen: 'goal' | 'difficulty' } | null>(null);
  const setOther = (id: string) => (patch: Partial<ParentState>) =>
    setOthers((o) => ({ ...o, [id]: { ...(o[id] as ParentState), ...patch } }));
  const columns: Column[] = [
    { id: 'oliver', name: 'Óliver', number: 34, state, set },
    { id: 'sara', name: 'Sara', number: 7, state: others.sara as ParentState, set: setOther('sara') },
    { id: 'bjarki', name: 'Bjarki', number: 10, state: others.bjarki as ParentState, set: setOther('bjarki') },
  ];

  const opened = open && columns.find((c) => c.id === open.id);
  if (open && opened) {
    const Screen = open.screen === 'goal' ? GoalC : DifficultyC;
    return (
      <div className="mx-auto flex w-full max-w-[430px] flex-col gap-6">
        <Screen state={opened.state} set={opened.set} name={opened.name} onBack={() => setOpen(null)} />
      </div>
    );
  }

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div className="flex flex-col gap-2">
          <h1 className="text-4xl font-black">Leikmennirnir þínir</h1>
          <Note>Hvert spjald sýnir stöðuna eins og leikmaðurinn sér hana.</Note>
        </div>
        <div className="flex flex-wrap gap-3">
          <span className="rounded-full bg-sticker-white px-6 py-3 font-extrabold text-print-ink">Fara í leikmannsham</span>
          <span className="rounded-full border-2 border-sticker-white/50 px-6 py-3 font-extrabold">Búa til leikmann</span>
        </div>
      </header>
      <ul className="grid gap-x-6 gap-y-10 md:grid-cols-[repeat(auto-fit,minmax(296px,1fr))]">
        {columns.map((c) => {
          const pending = pendingGoal(c.state);
          return (
            <li key={c.id}>
              <section aria-labelledby={`d-${c.id}`} className="flex flex-col gap-3">
                <h2 id={`d-${c.id}`} className="flex items-baseline gap-2.5">
                  <span className="pp-num text-3xl">{c.number}</span>
                  <span className="pp-wide text-2xl">{c.name}</span>
                </h2>
                <Mirror state={c.state} />
                <nav
                  aria-label={`Stillingar fyrir ${c.name}`}
                  className="flex flex-col overflow-hidden rounded-[14px] bg-sticker-white text-print-ink"
                >
                  <SettingRow
                    label="Vikumarkmið"
                    value={daysWord(c.state.weekGoal)}
                    sub={pending !== null ? `${daysWord(pending)} frá mánudegi` : undefined}
                    onClick={() => setOpen({ id: c.id, screen: 'goal' })}
                  />
                  <SettingRow
                    label="Erfiðleikastig"
                    value={settingName[openTo(c.state)]}
                    onClick={() => setOpen({ id: c.id, screen: 'difficulty' })}
                  />
                  <SettingRow label="Nafn, númer og PIN" value="" onClick={() => {}} />
                </nav>
              </section>
            </li>
          );
        })}
      </ul>
    </>
  );
}
