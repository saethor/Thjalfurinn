import { Trans } from '@lingui/react/macro';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { addPasskey, PasskeyNotUsed, passkeysWork } from './sign-in.ts';
import { hasPasskeyQuery } from './signed-in.ts';

/** Adds a passkey for the signed-in Parent; the offer and the reminder go once it's added. */
export function useAddingPasskey({ onAdded }: { onAdded: () => Promise<void> }) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: addPasskey,
    onSuccess: async () => {
      await queryClient.invalidateQueries(hasPasskeyQuery);
      await onAdded();
    },
  });
}

/** Why adding a passkey didn't work. Cancelling isn't a failure, so it says nothing then. */
export function AddingPasskeyFailed({ error }: { error: Error | null }) {
  if (error === null || error instanceof PasskeyNotUsed) return null;
  return (
    <p role="alert">
      <Trans>Adding a passkey failed. Try again.</Trans>
    </p>
  );
}

// Dismissing the reminder hides it until the app is next opened on this device.
const dismissedKey = 'thjalfurinn.passkeyReminderDismissed';

/**
 * The quiet reminder on Parent screens while the Parent has no passkey (ADR 0011). A passkey is
 * encouraged, never required.
 */
export function PasskeyReminder() {
  const { data: hasPasskey } = useQuery(hasPasskeyQuery);
  const [dismissed, setDismissed] = useState(() => sessionStorage.getItem(dismissedKey) !== null);
  const adding = useAddingPasskey({ onAdded: async () => {} });

  if (!passkeysWork() || hasPasskey !== false || dismissed) return null;
  return (
    <aside className="flex flex-col gap-3 rounded-lg border border-sticker-white/30 p-4 text-sm">
      <p>
        <Trans>
          Add a passkey to sign in and leave Player Mode with this device's lock, without opening your email.
        </Trans>
      </p>
      <AddingPasskeyFailed error={adding.error} />
      <div className="flex gap-4">
        <button
          type="button"
          className="font-extrabold underline"
          disabled={adding.isPending}
          onClick={() => adding.mutate()}
        >
          <Trans>Add a passkey</Trans>
        </button>
        <button
          type="button"
          className="underline"
          onClick={() => {
            sessionStorage.setItem(dismissedKey, 'yes');
            setDismissed(true);
          }}
        >
          <Trans>Not now</Trans>
        </button>
      </div>
    </aside>
  );
}
