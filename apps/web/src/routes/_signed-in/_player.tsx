import { createFileRoute } from '@tanstack/react-router';
import { sendParentHome } from '../../player-mode/device.ts';

// Every Player Mode screen sits under this pathless layout. A device not in Player Mode is sent to
// the Parent home.
export const Route = createFileRoute('/_signed-in/_player')({
  beforeLoad: sendParentHome,
});
