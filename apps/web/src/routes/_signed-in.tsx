import { useQuery } from '@tanstack/react-query';
import { createFileRoute, Navigate, Outlet, useLocation } from '@tanstack/react-router';
import { lastDeviceQuery } from '../offline/on-device.ts';
import { signedOutGoesTo } from '../player-mode/where-to.ts';
import { outboxQuery } from '../session-run/outbox-store.ts';
import { sendSignedOutToSignIn, signedInQuery } from '../sign-in/signed-in.ts';

// Every screen behind sign-in sits under this pathless layout: a signed-out visitor is sent to
// sign in, or, if the Device was in Player Mode with runs waiting, to the Player Mode home (story 88).
// Which audience a screen is for (Parent or Player Mode) is checked by its own route.
export const Route = createFileRoute('/_signed-in')({
  beforeLoad: sendSignedOutToSignIn,
  component: SignedIn,
});

function SignedIn() {
  // Asked again whenever the app comes back into view: a device the Parent signed out from another
  // one goes to the sign-in screen, not on showing Parent screens (ADR 0011).
  const { data: signedIn } = useQuery(signedInQuery);
  const signedOut = signedIn === false;
  const lastDevice = useQuery({ ...lastDeviceQuery, enabled: signedOut });
  const outbox = useQuery({ ...outboxQuery, enabled: signedOut });
  const { pathname } = useLocation();
  if (!signedOut) return <Outlet />;
  if (!lastDevice.isSuccess || !outbox.isSuccess) return null;
  const to = signedOutGoesTo(lastDevice.data, outbox.data);
  return to === pathname ? <Outlet /> : <Navigate to={to} />;
}
