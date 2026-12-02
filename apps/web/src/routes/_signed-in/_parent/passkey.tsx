import { Trans } from '@lingui/react/macro';
import { createFileRoute, redirect, useNavigate } from '@tanstack/react-router';
import { AddingPasskeyFailed, useAddingPasskey } from '../../../sign-in/passkey.tsx';
import { passkeysWork } from '../../../sign-in/sign-in.ts';
import { hasPasskeyQuery } from '../../../sign-in/signed-in.ts';

// The passkey offer, once, right after a Parent's first sign-in: their first magic link opens here
// (ADR 0011). "Not now" goes home, where a quiet reminder stays until they add one.
export const Route = createFileRoute('/_signed-in/_parent/passkey')({
  beforeLoad: async ({ context }) => {
    if (!passkeysWork() || (await context.queryClient.fetchQuery(hasPasskeyQuery))) throw redirect({ to: '/' });
  },
  component: PasskeyOffer,
});

const buttonClassName = 'self-start rounded-full bg-sticker-white px-6 py-3 font-extrabold text-print-ink';

function PasskeyOffer() {
  const navigate = useNavigate();
  const goHome = async () => await navigate({ to: '/' });
  const adding = useAddingPasskey({ onAdded: goHome });

  return (
    <>
      <h1 className="text-4xl font-black">
        <Trans>Add a passkey?</Trans>
      </h1>
      <p>
        <Trans>
          With a passkey you sign in with this device's lock instead of opening your email. It's also the quickest way
          out of Player Mode.
        </Trans>
      </p>
      <AddingPasskeyFailed error={adding.error} />
      <button type="button" className={buttonClassName} disabled={adding.isPending} onClick={() => adding.mutate()}>
        <Trans>Add a passkey</Trans>
      </button>
      <button type="button" className="self-start underline" onClick={() => void goHome()}>
        <Trans>Not now</Trans>
      </button>
    </>
  );
}
