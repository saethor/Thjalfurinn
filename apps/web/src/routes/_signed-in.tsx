import { useQuery } from '@tanstack/react-query';
import { createFileRoute, Navigate, Outlet } from '@tanstack/react-router';
import { sendSignedOutToSignIn, signedInQuery } from '../sign-in/signed-in.ts';

// Every screen behind sign-in sits under this pathless layout: a signed-out visitor is sent to
// sign in. Which audience a screen is for (Parent or Player Mode) is checked by its own route.
export const Route = createFileRoute('/_signed-in')({
  beforeLoad: sendSignedOutToSignIn,
  component: SignedIn,
});

function SignedIn() {
  // Asked again whenever the app comes back into view: a device the Parent signed out from another
  // one goes to the sign-in screen, not on showing Parent screens (ADR 0011).
  const { data: signedIn } = useQuery(signedInQuery);
  if (signedIn === false) return <Navigate to="/sign-in" />;
  return <Outlet />;
}
