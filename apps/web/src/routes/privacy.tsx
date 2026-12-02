import { createFileRoute, redirect } from '@tanstack/react-router';

// The English address of the privacy notice, for anyone who guesses it.
export const Route = createFileRoute('/privacy')({
  beforeLoad: () => {
    throw redirect({ to: '/personuvernd', replace: true });
  },
});
