import { Fit, Layout, type RiveFile, useRive } from '@rive-app/react-canvas-lite';
import { useEffect, useRef } from 'react';

const contain = new Layout({ fit: Fit.Contain });

/**
 * One Rive canvas playing an Exercise's state machine (ADR 0013): looping while `playing`, otherwise
 * held on the first frame, the key pose. A new `file` is swapped into the same canvas with
 * `rive.load()`, and so is every switch between playing and holding, which starts from the key pose.
 */
export function RiveFigure({
  file,
  stateMachine,
  playing,
  className,
}: {
  file: RiveFile;
  stateMachine: string;
  playing: boolean;
  className: string;
}) {
  const { rive, canvas, RiveComponent } = useRive({
    riveFile: file,
    stateMachine,
    layout: contain,
    autoplay: playing,
  });
  const shown = useRef({ file, stateMachine, playing });

  // The wrapper redraws a resized canvas before it moves the layout to the new size, and only a
  // playing animation draws again after that. A held key pose would stay laid out for the canvas's
  // first size (the browser's 300×150): small and off centre. Resizing through the runtime moves the
  // layout first, then draws.
  useEffect(() => {
    if (rive === null || canvas === null) return;
    const observer = new ResizeObserver(() => rive.resizeDrawingSurfaceToCanvas());
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [rive, canvas]);

  useEffect(() => {
    if (rive === null) return;
    const now = shown.current;
    if (now.file === file && now.stateMachine === stateMachine && now.playing === playing) return;
    shown.current = { file, stateMachine, playing };
    rive.load({ riveFile: file, stateMachine, autoplay: playing });
  }, [rive, file, stateMachine, playing]);

  return <RiveComponent className={className} aria-hidden="true" />;
}
