import { Trans, useLingui } from '@lingui/react/macro';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createFileRoute, Link } from '@tanstack/react-router';
import { WEEKLY_GOAL_RANGE } from '@thjalfurinn/contract';
import type { ReactNode } from 'react';
import { orpc } from '../../../../../lib/orpc.ts';
import { ChevronIcon } from '../../../../../players/chevron-icon.tsx';

// The Weekly Goal screen: a Parent sets one of their Players' goal, 1 to 7 Days a week. Each step is
// saved as it is tapped. Lowering counts this week, raising from next Monday, so the finish line
// never moves away from the Player mid-week.
export const Route = createFileRoute('/_signed-in/_parent/players/$playerId/weekly-goal')({
  component: WeeklyGoalScreen,
});

/** The device's time zone: its today puts a change in a week, and says which week is this week. */
const timeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

function WeeklyGoalScreen() {
  const { playerId } = Route.useParams();
  const players = useQuery(orpc.family.players.queryOptions());
  const progress = useQuery(orpc.progress.familyProgress.queryOptions({ input: { timeZone: timeZone() } }));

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
        <Link to="/" className="self-start underline">
          <Trans>Back</Trans>
        </Link>
      </>
    );
  }

  return (
    <GoalSetting
      player={player}
      weeklyGoal={theirs.settings.weeklyGoal}
      trainedThisWeek={theirs.week.trainedDays.length}
    />
  );
}

function GoalSetting({
  player,
  weeklyGoal,
  trainedThisWeek,
}: {
  player: { id: string; name: string };
  weeklyGoal: { thisWeek: number; current: number; pending: number | null };
  trainedThisWeek: number;
}) {
  const { t } = useLingui();
  const queryClient = useQueryClient();
  const saving = useMutation(
    orpc.progress.setWeeklyGoal.mutationOptions({
      onSuccess: async () => await queryClient.invalidateQueries({ queryKey: orpc.progress.familyProgress.key() }),
    }),
  );
  // The step being saved shows at once; the tiles follow once the server has counted it.
  const shown = saving.isPending ? saving.variables.goal : weeklyGoal.current;
  const step = (goal: number) => saving.mutate({ playerId: player.id, goal, timeZone: timeZone() });
  const { name } = player;

  return (
    <>
      <Link to="/" className="-ml-1 flex items-center gap-1 self-start py-1 font-bold">
        <ChevronIcon direction="back" className="size-5" />
        {name}
      </Link>
      <h1 className="text-3xl font-black">
        <Trans>Weekly Goal</Trans>
      </h1>
      <Note>
        <Trans>How many days a week {name} should train. A missed day resets nothing.</Trans>
      </Note>
      <div className="flex flex-col items-center gap-2 rounded-[14px] bg-print-ink px-4 py-6">
        <div className="flex items-center gap-6">
          <BigStep
            label={t`Lower`}
            disabled={saving.isPending || shown <= WEEKLY_GOAL_RANGE.min}
            onClick={() => step(shown - 1)}
          >
            −
          </BigStep>
          <output aria-live="polite" className="w-20 text-center text-8xl leading-none font-black tabular-nums">
            {shown}
          </output>
          <BigStep
            label={t`Raise`}
            disabled={saving.isPending || shown >= WEEKLY_GOAL_RANGE.max}
            onClick={() => step(shown + 1)}
          >
            +
          </BigStep>
        </div>
        <span className="font-bold text-cobalt-ink-tint">
          <Trans>days a week</Trans>
        </span>
      </div>
      {saving.isError && (
        <p role="alert">
          <Trans>Saving failed. Try again.</Trans>
        </p>
      )}
      <dl className="grid grid-cols-2 gap-3">
        <Tile label={<Trans context="Weekly Goal screen">This week</Trans>}>
          {trainedThisWeek}/{weeklyGoal.thisWeek}
        </Tile>
        {weeklyGoal.pending !== null && <Tile label={<Trans>From Monday</Trans>}>0/{weeklyGoal.pending}</Tile>}
      </dl>
      <Note>
        {weeklyGoal.pending !== null ? (
          <Trans>
            <strong className="text-sticker-white">A raise counts from Monday</strong>, so the finish line doesn't move
            away from {name} mid-week. Lowering counts now, and a met week stays met.
          </Trans>
        ) : (
          <Trans>Lowering counts now, and a met week stays met. Raising counts from next Monday.</Trans>
        )}
      </Note>
    </>
  );
}

function BigStep({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="grid size-14 place-items-center rounded-full bg-sticker-white text-3xl font-black text-album-cobalt disabled:opacity-35"
    >
      {children}
    </button>
  );
}

function Tile({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1 rounded-[12px] bg-album-cobalt-deep p-3">
      <dt className="text-sm font-bold text-cobalt-ink-tint">{label}</dt>
      <dd className="text-2xl font-black tabular-nums">{children}</dd>
    </div>
  );
}

function Note({ children }: { children: ReactNode }) {
  return <p className="text-[15px] leading-snug text-cobalt-ink-tint">{children}</p>;
}
