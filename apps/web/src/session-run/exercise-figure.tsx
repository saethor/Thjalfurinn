import { PlaceholderFigure } from './placeholder-figure.tsx';

type Animation = { url: string; stateMachine: string } | null;

/**
 * The Exercise's figure on the run screen. For now always DESIGN.md's placeholder. #53 puts the Rive
 * animation here: looping while `moving` (work, not paused), holding the key pose otherwise, the
 * still frame with a play button under reduced motion, and this placeholder when `animation` is
 * null or fails to load.
 */
export function ExerciseFigure({ className }: { animation: Animation; moving: boolean; className: string }) {
  return <PlaceholderFigure className={className} />;
}
