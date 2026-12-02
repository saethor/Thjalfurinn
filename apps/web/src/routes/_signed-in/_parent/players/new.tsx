import { Trans } from '@lingui/react/macro';
import { isDefinedError } from '@orpc/client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { orpc } from '../../../../lib/orpc.ts';
import {
  buttonClassName,
  NameAndNumberFields,
  PinField,
  readNameAndNumber,
  readPin,
} from '../../../../players/player-fields.tsx';

// Create Player. The Parent goes back home afterwards, not into Player Mode, so they can set up
// every child first.
export const Route = createFileRoute('/_signed-in/_parent/players/new')({
  component: CreatePlayer,
});

function CreatePlayer() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const creating = useMutation(
    orpc.family.createPlayer.mutationOptions({
      onSuccess: async () => {
        await queryClient.invalidateQueries({ queryKey: orpc.family.players.key() });
        await navigate({ to: '/' });
      },
    }),
  );

  return (
    <>
      <h1 className="text-4xl font-black">
        <Trans>Create Player</Trans>
      </h1>
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          // The tick box is `required`, so the form isn't sent without it.
          creating.mutate({ ...readNameAndNumber(form), pin: readPin(form), consent: true });
        }}
      >
        <NameAndNumberFields />
        <PinField label="pin" />
        <p className="text-sm">
          <Trans>Your child types this PIN to start training. You can set a new one later, but never see it.</Trans>
        </p>
        <label className="flex items-start gap-3">
          <input name="consent" type="checkbox" required className="mt-1 size-5" />
          <span>
            <Trans>
              I'm this child's parent or legal guardian, and I agree to Þjálfurinn keeping their name, shirt number and
              training progress as{' '}
              <Link to="/personuvernd" className="underline">
                described here
              </Link>
              .
            </Trans>
          </span>
        </label>
        {creating.isError && (
          <p role="alert">
            {isDefinedError(creating.error) && creating.error.code === 'NameTaken' ? (
              <Trans>Another of your Players already has that name.</Trans>
            ) : (
              <Trans>Creating the Player failed. Try again.</Trans>
            )}
          </p>
        )}
        <button type="submit" className={buttonClassName} disabled={creating.isPending}>
          <Trans>Create Player</Trans>
        </button>
      </form>
      <Link to="/" className="self-start underline">
        <Trans>Back</Trans>
      </Link>
    </>
  );
}
