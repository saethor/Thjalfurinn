import type { Skill } from '@thjalfurinn/shared/contract';
import { useAnimationFile } from './animations.ts';
import { PlaceholderFigure } from './placeholder-figure.tsx';
import { RiveFigure } from './rive-figure.tsx';
import { skillFills } from './skill-hues.ts';

/**
 * An Exercise as a still sticker (DESIGN.md): the face in its first Skill's hue, its animation's key
 * pose (or the placeholder figure), and an ink name plate.
 */
export function ExerciseStill({
  name,
  skills,
  animation,
}: {
  name: string;
  skills: readonly Skill[];
  animation: { url: string; stateMachine: string } | null;
}) {
  const [first] = skills;
  const file = useAnimationFile(animation);
  const figureClassName = 'min-h-0 w-full flex-1 px-[10%] pt-[12%] pb-[4%]';
  return (
    <div className="rounded-[10px] bg-sticker-white p-1.5 text-print-ink shadow-[0_6px_14px_rgba(0,0,0,0.35),0_1px_2px_rgba(0,0,0,0.3)]">
      <div
        className={`flex aspect-5/6 flex-col overflow-hidden rounded-lg ${first ? skillFills[first] : 'bg-album-cobalt-deep'}`}
      >
        {animation !== null && file !== null ? (
          <div className={figureClassName}>
            <RiveFigure file={file} stateMachine={animation.stateMachine} playing={false} className="h-full w-full" />
          </div>
        ) : (
          <PlaceholderFigure className={figureClassName} />
        )}
        <span className="bg-print-ink px-2 py-1.5 text-[15px] leading-tight font-black text-sticker-white uppercase">
          {name}
        </span>
      </div>
    </div>
  );
}
