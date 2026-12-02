import { createFileRoute } from '@tanstack/react-router';
import { sendPlayerModeHome } from '../../player-mode/device.ts';

// Every Parent screen sits under this pathless layout. A device in Player Mode is sent to the
// Player Mode home: the Parent procedures behind these screens are closed there anyway (ADR 0004).
export const Route = createFileRoute('/_signed-in/_parent')({
  beforeLoad: sendPlayerModeHome,
});
