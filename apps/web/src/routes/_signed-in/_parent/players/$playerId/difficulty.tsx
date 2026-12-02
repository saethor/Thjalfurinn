import type { MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { Plural, Trans, useLingui } from '@lingui/react/macro';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createFileRoute, Link } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import type { Difficulty } from '../../../../../i18n/difficulty-names.ts';
import { orpc } from '../../../../../lib/orpc.ts';
import { type DifficultyChoice, difficultyChoices } from '../../../../../progress/difficulty-choices.ts';
import { LockIcon } from '../../../../../progress/lock-icons.tsx';
import { CheckIcon } from '../../../../../progress/week-icons.tsx';

// The Difficulty screen: the Parent picks how far up the Player's Difficulties are open (ADR 0019).
// Training opens them too, and what training opened can't be picked below. The Player's device
// follows the change from its next `progress.scoreboard` read.
export const Route = createFileRoute('/_signed-in/_parent/players/$playerId/difficulty')({
  component: DifficultyScreen,
});

/** Each card's name: how far up it opens. */
const cardNames: Record<Difficulty, MessageDescriptor> = {
  beginner: msg`Only Beginner`,
  intermediate: msg`Up to Intermediate`,
  advanced: msg`Up to Advanced`,
};

function DifficultyScreen() {
  const { playerId } = Route.useParams();
  const queryClient = useQueryClient();
  const players = useQuery(orpc.family.players.queryOptions());
  // The same input as the Parent home's, so both read one cached answer.
  const progress = useQuery(
    orpc.progress.familyProgress.queryOptions({
      input: { timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone },
    }),
  );
  const setting = useMutation(
    orpc.progress.setOpenedUpTo.mutationOptions({
      // Stays pending until the new answer is read, so the picked card shows until then.
      onSuccess: async () => await queryClient.invalidateQueries({ queryKey: orpc.progress.familyProgress.key() }),
    }),
  );

  if (players.isPending || progress.isPending) return null;
  if (players.isError) throw players.error;
  if (progress.isError) throw progress.error;
  const player = players.data.find((each) => each.id === playerId);
  const theirs = progress.data.find((each) => each.playerId === playerId);
  if (player === undefined || theirs === undefined) {
    return (
      <>
        <p role="alert">
          <Trans>You have no such Player.</Trans>
        </p>
        <BackLink label={<Trans>Back</Trans>} />
      </>
    );
  }

  const { name } = player;
  const openedUpTo = setting.isPending ? setting.variables.openedUpTo : theirs.settings.openedUpTo;
  const choices = difficultyChoices({ ...theirs.settings, openedUpTo });
  return (
    <div className="mx-auto flex w-full max-w-[430px] flex-col gap-6">
      <BackLink label={name} />
      <h1 className="text-3xl font-black">
        <Trans>Difficulty</Trans>
      </h1>
      <p className="text-[15px] text-cobalt-ink-tint">
        <Trans>
          {name} opens Difficulties by training. You can open them sooner. What training has opened stays open.
        </Trans>
      </p>
      <fieldset className="flex flex-col gap-3" disabled={setting.isPending}>
        <legend className="sr-only">
          <Trans>Open up to</Trans>
        </legend>
        {choices.map((choice) => (
          <ChoiceCard
            key={choice.difficulty}
            choice={choice}
            onPick={() => setting.mutate({ playerId, openedUpTo: choice.openedUpTo })}
          />
        ))}
      </fieldset>
      {setting.isError && (
        <p role="alert">
          <Trans>Saving failed. Try again.</Trans>
        </p>
      )}
    </div>
  );
}

/** One card: white when chosen, a bar towards a harder Difficulty, and who opened it. */
function ChoiceCard({ choice, onPick }: { choice: DifficultyChoice; onPick: () => void }) {
  const { i18n } = useLingui();
  const { chosen, open, pickable, training } = choice;
  return (
    <label
      className={`flex flex-col gap-3 rounded-[14px] p-4 ${
        chosen ? 'bg-sticker-white text-print-ink' : 'bg-print-ink text-sticker-white'
      } ${pickable ? 'cursor-pointer' : ''} has-focus-visible:outline-4 has-focus-visible:outline-sticker-white`}
    >
      <input
        type="radio"
        name="opened-up-to"
        className="sr-only"
        checked={chosen}
        disabled={!pickable}
        onChange={onPick}
      />
      <span className="flex items-center justify-between gap-3">
        <span className="text-xl font-black uppercase">{i18n._(cardNames[choice.difficulty])}</span>
        {open ? (
          <CheckIcon className={`size-6 ${chosen ? 'text-album-cobalt' : ''}`} />
        ) : (
          <LockIcon className="size-5 text-cobalt-ink-tint" />
        )}
      </span>
      {training && (
        <span className="flex flex-col gap-1.5">
          <span
            className={`h-2.5 overflow-hidden rounded-full ${chosen ? 'bg-cobalt-ink-tint' : 'bg-album-cobalt-deep'}`}
          >
            <span
              className={`block h-full rounded-full ${chosen ? 'bg-album-cobalt' : 'bg-sticker-white'}`}
              style={{ width: `${(training.done / training.of) * 100}%` }}
            />
          </span>
          <span className={`text-[15px] ${chosen ? 'text-album-cobalt' : 'text-cobalt-ink-tint'}`}>
            <TrainingLine training={training} />
          </span>
        </span>
      )}
    </label>
  );
}

function TrainingLine({ training: { done, of, by } }: { training: NonNullable<DifficultyChoice['training']> }) {
  switch (by) {
    case 'training':
      return <Plural value={of} one="Opened by training after # day" other="Opened by training after # days" />;
    case 'parent':
      return (
        <Trans>
          {done} of {of} training days · you opened
        </Trans>
      );
    case 'locked':
      return (
        <Trans>
          {done} of {of} training days
        </Trans>
      );
  }
}

/** Back to the Parent home. */
function BackLink({ label }: { label: ReactNode }) {
  return (
    <Link to="/" className="-ml-1 flex items-center gap-1 self-start py-1 font-bold">
      <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5">
        <path
          d="M15 5l-7 7 7 7"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {label}
    </Link>
  );
}
