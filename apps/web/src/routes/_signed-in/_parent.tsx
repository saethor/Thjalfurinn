import { createFileRoute, Outlet, useLocation } from '@tanstack/react-router';
import { sendPlayerModeHome } from '../../player-mode/device.ts';
import { PasskeyReminder } from '../../sign-in/passkey.tsx';

// Every Parent screen sits under this pathless layout. A device in Player Mode is sent to the
// Player Mode home: the Parent procedures behind these screens are closed there anyway (ADR 0004).
export const Route = createFileRoute('/_signed-in/_parent')({
  beforeLoad: sendPlayerModeHome,
  component: ParentScreen,
});

function ParentScreen() {
  const { pathname } = useLocation();
  return (
    <>
      {/* The quiet reminder on every Parent screen (ADR 0011), except the passkey offer itself. */}
      {pathname !== '/passkey' && <PasskeyReminder />}
      <Outlet />
    </>
  );
}
