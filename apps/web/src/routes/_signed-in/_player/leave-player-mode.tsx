import { Trans } from '@lingui/react/macro';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import {
  emailLeavingLink,
  NotThisParentsPasskey,
  PasskeyNotUsed,
  passkeysWork,
  signInWithPasskey,
  TooManySignInLinks,
} from '../../../sign-in/sign-in.ts';

// Leaving Player Mode (ADR 0011): the Parent who started it confirms with their passkey, or opens a
// link emailed to them on this device. The link is always offered, so nobody is trapped.
export const Route = createFileRoute('/_signed-in/_player/leave-player-mode')({
  component: LeavePlayerMode,
});

const buttonClassName = 'self-start rounded-full bg-sticker-white px-6 py-3 font-extrabold text-print-ink';

function LeavePlayerMode() {
  return (
    <>
      <h1 className="text-4xl font-black">
        <Trans>Leave Player Mode</Trans>
      </h1>
      <p>
        <Trans>A Parent confirms it's them to leave Player Mode on this device.</Trans>
      </p>
      {passkeysWork() && <LeaveWithPasskey />}
      <LeaveWithLink />
      <Link to="/player" className="mt-auto self-start underline">
        <Trans>Stay in Player Mode</Trans>
      </Link>
    </>
  );
}

function LeaveWithPasskey() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const leaving = useMutation({
    mutationFn: signInWithPasskey,
    onSuccess: async () => {
      // A fresh Parent session: nothing read in Player Mode is kept.
      queryClient.clear();
      await navigate({ to: '/' });
    },
  });

  return (
    <div className="flex flex-col gap-2">
      <button type="button" className={buttonClassName} disabled={leaving.isPending} onClick={() => leaving.mutate()}>
        <Trans>Use my passkey</Trans>
      </button>
      {leaving.isError && (
        <p role="alert">
          {leaving.error instanceof NotThisParentsPasskey ? (
            <Trans>That passkey isn't the Parent's who started Player Mode.</Trans>
          ) : leaving.error instanceof PasskeyNotUsed ? (
            <Trans>No passkey was used. Try again, or send yourself a link.</Trans>
          ) : (
            <Trans>Leaving Player Mode failed. Try again.</Trans>
          )}
        </p>
      )}
    </div>
  );
}

function LeaveWithLink() {
  const sending = useMutation({ mutationFn: emailLeavingLink });

  if (sending.isSuccess) {
    return (
      <p role="status">
        <Trans>We sent you a link. Open it on this device to leave Player Mode.</Trans>
      </p>
    );
  }
  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        className="self-start underline"
        disabled={sending.isPending}
        onClick={() => sending.mutate()}
      >
        <Trans>Send me a link</Trans>
      </button>
      {sending.isError && (
        <p role="alert">
          {sending.error instanceof TooManySignInLinks ? (
            <Trans>Too many sign-in links were asked for. Try again in a few minutes.</Trans>
          ) : (
            <Trans>Sending the link failed. Try again.</Trans>
          )}
        </p>
      )}
    </div>
  );
}
