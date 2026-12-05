import type { Skill } from '@thjalfurinn/shared/contract';
import { skillFills } from './skill-hues.ts';

/** A Session's Exercises as a row of small tiles, like the builder tray's minis, each in its first Skill's hue. */
export function Minis({ exerciseSkills }: { exerciseSkills: readonly (readonly Skill[])[] }) {
  return (
    <span aria-hidden="true" className="flex flex-wrap gap-1">
      {exerciseSkills.map(([first], index) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: a Session may repeat an Exercise; the place is the identity.
          key={index}
          className={`h-6 w-5 rounded-[4px] ${first ? skillFills[first] : 'bg-album-cobalt-deep'}`}
        />
      ))}
    </span>
  );
}
