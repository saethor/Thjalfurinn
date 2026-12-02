import type { Skill } from '@thjalfurinn/shared/contract';
import { PlaceholderFigure } from './placeholder-figure.tsx';
import { skillFills } from './skill-hues.ts';

/**
 * An Exercise as a still sticker (DESIGN.md): the face in its first Skill's hue, the figure, and an
 * ink name plate. #53 puts the animation's key pose here in place of the placeholder.
 */
export function ExerciseStill({ name, skills }: { name: string; skills: readonly Skill[] }) {
  const [first] = skills;
  return (
    <div className="rounded-[10px] bg-sticker-white p-1.5 text-print-ink shadow-[0_6px_14px_rgba(0,0,0,0.35),0_1px_2px_rgba(0,0,0,0.3)]">
      <div
        className={`flex aspect-5/6 flex-col overflow-hidden rounded-lg ${first ? skillFills[first] : 'bg-album-cobalt-deep'}`}
      >
        <PlaceholderFigure className="min-h-0 w-full flex-1 px-[10%] pt-[12%] pb-[4%]" />
        <span className="bg-print-ink px-2 py-1.5 text-[15px] leading-tight font-black text-sticker-white uppercase">
          {name}
        </span>
      </div>
    </div>
  );
}
