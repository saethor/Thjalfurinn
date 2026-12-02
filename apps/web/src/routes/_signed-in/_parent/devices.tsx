import { Trans, useLingui } from '@lingui/react/macro';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createFileRoute, Link } from '@tanstack/react-router';
import { formatInstant } from '@thjalfurinn/ui/lib/format';
import { languageFor } from '../../../i18n/language.ts';
import { deviceName } from '../../../sign-in/device-name.ts';
import { PasskeyReminder } from '../../../sign-in/passkey.tsx';
import { type SignedInDevice, signOutDevice } from '../../../sign-in/sign-in.ts';
import { signedInDevicesQuery } from '../../../sign-in/signed-in.ts';

// The Parent's signed-in devices. Signing one out from here is the way out when a tablet is stuck
// in Player Mode (ADR 0011): it lands on the sign-in screen the next time it's used.
export const Route = createFileRoute('/_signed-in/_parent/devices')({
  component: SignedInDevices,
});

function SignedInDevices() {
  const devices = useQuery(signedInDevicesQuery);

  return (
    <>
      <PasskeyReminder />
      <h1 className="text-4xl font-black">
        <Trans>Signed-in devices</Trans>
      </h1>
      {devices.isError && (
        <p role="alert">
          <Trans>Your devices couldn't be loaded. Try again.</Trans>
        </p>
      )}
      <ul className="flex flex-col gap-4">
        {devices.data?.map((device) => (
          <Device key={device.id} device={device} />
        ))}
      </ul>
      <Link to="/" className="self-start underline">
        <Trans>Back</Trans>
      </Link>
    </>
  );
}

function Device({ device }: { device: SignedInDevice }) {
  const { i18n } = useLingui();
  const queryClient = useQueryClient();
  const signingOut = useMutation({
    mutationFn: signOutDevice,
    onSuccess: async () => await queryClient.invalidateQueries(signedInDevicesQuery),
  });
  const language = languageFor(i18n.locale);
  const lastUsed = formatInstant(device.lastUsedAt, language);
  const signedIn = formatInstant(device.signedInAt, language);

  return (
    <li className="flex flex-col gap-1 rounded-lg border border-sticker-white/30 p-4">
      <span className="font-extrabold">
        <DeviceLabel agent={device.agent} />
      </span>
      <span className="text-sm">
        <Trans>
          Last used {lastUsed}, signed in {signedIn}
        </Trans>
      </span>
      {device.isThisDevice ? (
        <span className="text-sm font-extrabold">
          <Trans>This device</Trans>
        </span>
      ) : (
        <button
          type="button"
          className="self-start underline"
          disabled={signingOut.isPending}
          onClick={() => signingOut.mutate(device.id)}
        >
          <Trans>Sign out this device</Trans>
        </button>
      )}
      {signingOut.isError && (
        <p role="alert">
          <Trans>Signing that device out failed. Try again.</Trans>
        </p>
      )}
    </li>
  );
}

function DeviceLabel({ agent }: { agent: string | null }) {
  const { browser, system } = deviceName(agent);
  if (browser !== null && system !== null)
    return (
      <Trans>
        {browser} on {system}
      </Trans>
    );
  if (browser !== null) return <>{browser}</>;
  if (system !== null) return <>{system}</>;
  return <Trans>Unknown device</Trans>;
}
