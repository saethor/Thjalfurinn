import { Trans } from '@lingui/react/macro';
import { isDefinedError } from '@orpc/client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { orpc } from '../../../../../lib/orpc.ts';
import {
  buttonClassName,
  NameAndNumberFields,
  PinField,
  readNameAndNumber,
  readPin,
} from '../../../../../players/player-fields.tsx';

// Edit Player: the name and shirt number, and a new PIN. The old PIN is never shown.
export const Route = createFileRoute('/_signed-in/_parent/players/$playerId/')({
  component: EditPlayer,
});

function EditPlayer() {
  const { playerId } = Route.useParams();
  const players = useQuery(orpc.family.players.queryOptions());

  if (players.isPending) return null;
  if (players.isError) throw players.error;
  const player = players.data.find((each) => each.id === playerId);
  if (player === undefined) {
    return (
      <>
        <p role="alert">
          <Trans>You have no such Player.</Trans>
        </p>
        <Link to="/" className="self-start underline">
          <Trans>Back</Trans>
        </Link>
      </>
    );
  }

  return (
    <>
      <h1 className="text-4xl font-black">{player.name}</h1>
      <DetailsForm player={player} />
      <PinForm playerId={player.id} />
      <Link to="/" className="self-start underline">
        <Trans>Back</Trans>
      </Link>
    </>
  );
}

function DetailsForm({ player }: { player: { id: string; name: string; number: number } }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const saving = useMutation(
    orpc.family.updatePlayer.mutationOptions({
      onSuccess: async () => {
        await queryClient.invalidateQueries({ queryKey: orpc.family.players.key() });
        await navigate({ to: '/' });
      },
    }),
  );

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        saving.mutate({ playerId: player.id, ...readNameAndNumber(new FormData(event.currentTarget)) });
      }}
    >
      <NameAndNumberFields name={player.name} number={player.number} />
      {saving.isError && (
        <p role="alert">
          {isDefinedError(saving.error) && saving.error.code === 'NameTaken' ? (
            <Trans>Another of your Players already has that name.</Trans>
          ) : (
            <Trans>Saving failed. Try again.</Trans>
          )}
        </p>
      )}
      <button type="submit" className={buttonClassName} disabled={saving.isPending}>
        <Trans>Save</Trans>
      </button>
    </form>
  );
}

function PinForm({ playerId }: { playerId: string }) {
  const setting = useMutation(orpc.family.setPin.mutationOptions());

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        const form = event.currentTarget;
        setting.mutate({ playerId, pin: readPin(new FormData(form)) }, { onSuccess: () => form.reset() });
      }}
    >
      <h2 className="text-2xl font-black">
        <Trans>Reset PIN</Trans>
      </h2>
      <PinField label="newPin" />
      {setting.isSuccess && (
        <p role="status">
          <Trans>The new PIN is set.</Trans>
        </p>
      )}
      {setting.isError && (
        <p role="alert">
          <Trans>Setting the PIN failed. Try again.</Trans>
        </p>
      )}
      <button type="submit" className={buttonClassName} disabled={setting.isPending}>
        <Trans>Set new PIN</Trans>
      </button>
    </form>
  );
}
