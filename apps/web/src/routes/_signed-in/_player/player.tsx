import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { createFileRoute, Link } from '@tanstack/react-router';
import { deviceQuery } from '../../../player-mode/device.ts';

// The Player Mode home: who is training on this device, and Switch Player for a sibling.
export const Route = createFileRoute('/_signed-in/_player/player')({
  component: PlayerModeHome,
});

function PlayerModeHome() {
  const { data: device } = useQuery(deviceQuery);
  if (device?.mode !== 'player') return null;
  const { player } = device;

  return (
    <>
      <h1 className="flex items-baseline gap-4 font-black uppercase">
        <span className="text-5xl tabular-nums">{player.number}</span>
        <span className="text-4xl">{player.name}</span>
      </h1>
      <Link
        to="/pick-player"
        className="mt-auto self-start rounded-full bg-sticker-white px-6 py-3 font-extrabold text-print-ink"
      >
        <Trans>Switch Player</Trans>
      </Link>
      <Link to="/leave-player-mode" className="self-start underline">
        <Trans>Leave Player Mode</Trans>
      </Link>
    </>
  );
}
