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
  const { rive, RiveComponent } = useRive({
    riveFile: file,
    stateMachines: stateMachine,
    layout: contain,
    autoplay: playing,
  });
  const shown = useRef({ file, stateMachine, playing });

  useEffect(() => {
    if (rive === null) return;
    const now = shown.current;
    if (now.file === file && now.stateMachine === stateMachine && now.playing === playing) return;
    shown.current = { file, stateMachine, playing };
    rive.load({ riveFile: file, stateMachines: stateMachine, autoplay: playing });
  }, [rive, file, stateMachine, playing]);

  return <RiveComponent className={className} aria-hidden="true" />;
}
