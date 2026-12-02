import { Trans } from '@lingui/react/macro';
import { createFileRoute } from '@tanstack/react-router';

// The empty shell. Signing in (#40) replaces it with the sign-in screen and the Parent home.
export const Route = createFileRoute('/')({
  component: Home,
});

function Home() {
  return (
    <p className="text-lg">
      <Trans>Football training for the living room.</Trans>
    </p>
  );
}
