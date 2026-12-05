import type { Skill } from '@thjalfurinn/shared/contract';
import { lift } from '../lib/lift.ts';
import { useAnimationFile } from './animations.ts';
import { PlaceholderFigure } from './placeholder-figure.tsx';
import { RiveFigure } from './rive-figure.tsx';
import { skillFills } from './skill-hues.ts';

/**
 * An Exercise as a still sticker (DESIGN.md): a white border with a peel corner, the face in its
 * first Skill's hue, its animation's key pose (or the placeholder figure), and an ink name plate in
 * expanded black. `tilt` turns it a degree or two, as a sticker stuck on by hand.
 */
export function ExerciseStill({
  name,
  skills,
  animation,
  tilt,
}: {
  name: string;
  skills: readonly Skill[];
  animation: { url: string; stateMachine: string } | null;
  tilt: number;
}) {
  const [first] = skills;
  const file = useAnimationFile(animation);
  const figureClassName = 'min-h-0 w-full flex-1 px-[14%] pt-[16%] pb-[4%]';
  return (
    <div
      className={`peel w-full min-w-0 rounded-[12px] bg-sticker-white p-1.5 text-print-ink ${lift}`}
      style={tilt === 0 ? undefined : { transform: `rotate(${tilt}deg)` }}
    >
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
        <span className="wide bg-print-ink px-2 py-1 text-[11px] leading-tight [overflow-wrap:anywhere] text-sticker-white">
          {name}
        </span>
      </div>
    </div>
  );
}

/** The alternate tilts of stickers in a row (DESIGN.md): -1.8° and +1.4°, never more than 2°. */
export function stickerTilt(place: number): number {
  return place % 2 === 0 ? -1.8 : 1.4;
}
