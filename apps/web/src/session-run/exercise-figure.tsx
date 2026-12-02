import { useLingui } from '@lingui/react/macro';
import { useState, useSyncExternalStore } from 'react';
import { useAnimationFile } from './animations.ts';
import { PlaceholderFigure } from './placeholder-figure.tsx';
import { RiveFigure } from './rive-figure.tsx';

type Animation = { url: string; stateMachine: string } | null;

const reducedMotion = '(prefers-reduced-motion: reduce)';

function subscribeToReducedMotion(changed: () => void): () => void {
  const query = window.matchMedia(reducedMotion);
  query.addEventListener('change', changed);
  return () => query.removeEventListener('change', changed);
}

function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(subscribeToReducedMotion, () => window.matchMedia(reducedMotion).matches);
}

/**
 * The Exercise's figure on the run screen: its animation looping while `moving` (work, not paused)
 * and holding the key pose otherwise. Under reduced motion it holds the key pose with a play button,
 * so nothing moves unless the Player asks. DESIGN.md's placeholder when the Exercise has no
 * animation, or it couldn't be loaded.
 */
export function ExerciseFigure({
  animation,
  moving,
  className,
}: {
  animation: Animation;
  moving: boolean;
  className: string;
}) {
  const { t } = useLingui();
  const file = useAnimationFile(animation);
  const stillOnly = usePrefersReducedMotion();
  const [playAsked, setPlayAsked] = useState(false);

  if (animation === null || file === null) return <PlaceholderFigure className={className} />;
  return (
    <div className={`relative ${className}`}>
      <RiveFigure
        file={file}
        stateMachine={animation.stateMachine}
        playing={moving && (!stillOnly || playAsked)}
        className="h-full w-full"
      />
      {stillOnly && (
        <button
          type="button"
          aria-label={t`Play the animation`}
          aria-pressed={playAsked}
          onClick={() => setPlayAsked((asked) => !asked)}
          className="absolute right-[4%] bottom-[4%] grid size-[clamp(48px,9vh,72px)] place-items-center rounded-full bg-sticker-white text-print-ink shadow-[0_6px_14px_rgba(0,0,0,0.35),0_1px_2px_rgba(0,0,0,0.3)]"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" className="size-1/2">
            {playAsked ? (
              <path d="M6 4.5h4v15H6zM14 4.5h4v15h-4z" fill="currentColor" />
            ) : (
              <path
                d="M7 4.8v14.4c0 .8.9 1.3 1.6.8l10.6-7.2a1 1 0 0 0 0-1.6L8.6 4C7.9 3.5 7 4 7 4.8z"
                fill="currentColor"
              />
            )}
          </svg>
        </button>
      )}
    </div>
  );
}
