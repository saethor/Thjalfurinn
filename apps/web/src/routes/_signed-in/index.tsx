import { Trans } from '@lingui/react/macro';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { PasskeyReminder } from '../../sign-in/passkey.tsx';
import { signOut } from '../../sign-in/sign-in.ts';

// The Parent home. Empty until there are Players: creating one arrives with #44.
export const Route = createFileRoute('/_signed-in/')({
  component: ParentHome,
});

function ParentHome() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const signingOut = useMutation({
    mutationFn: signOut,
    onSuccess: async () => {
      // Nothing read for this Parent may outlive their session on this device.
      queryClient.clear();
      await navigate({ to: '/sign-in' });
    },
  });

  return (
    <>
      <PasskeyReminder />
      <h1 className="text-4xl font-black">
        <Trans>Your Players</Trans>
      </h1>
      <p>
        <Trans>No Players yet. Create one so they can start training.</Trans>
      </p>
      {/* The Create Player screen arrives with #44, which turns this into a typed Link. */}
      <a
        href="/players/new"
        className="self-start rounded-full bg-sticker-white px-6 py-3 font-extrabold text-print-ink"
      >
        <Trans>Create Player</Trans>
      </a>
      <Link to="/devices" className="mt-auto self-start underline">
        <Trans>Signed-in devices</Trans>
      </Link>
      <button
        type="button"
        className="self-start underline"
        disabled={signingOut.isPending}
        onClick={() => signingOut.mutate()}
      >
        <Trans>Sign out</Trans>
      </button>
      {signingOut.isError && (
        <p role="alert">
          <Trans>Signing out failed. Try again.</Trans>
        </p>
      )}
    </>
  );
}
