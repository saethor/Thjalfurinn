import { createFileRoute, Outlet } from '@tanstack/react-router';
import { sendSignedOutToSignIn } from '../sign-in/signed-in.ts';

// Every screen behind sign-in sits under this pathless layout: a signed-out visitor is sent to
// sign in. Which audience a screen is for (Parent or Player Mode) is checked by its own route.
export const Route = createFileRoute('/_signed-in')({
  beforeLoad: sendSignedOutToSignIn,
  component: Outlet,
});
