import type { MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { Plural, Trans, useLingui } from '@lingui/react/macro';
import type { ContractRouterClient } from '@orpc/contract';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import type { Contract } from '@thjalfurinn/contract';
import { useState } from 'react';
import type { Difficulty } from '../../../i18n/difficulty-names.ts';
import { orpc } from '../../../lib/orpc.ts';
import { deviceQuery } from '../../../player-mode/device-query.ts';
import { ChevronIcon } from '../../../players/chevron-icon.tsx';
import { Scoreboard } from '../../../progress/scoreboard.tsx';
import { outboxQuery } from '../../../session-run/outbox-store.ts';
import { signOut } from '../../../sign-in/sign-in.ts';

// The Parent home: the Parent's view of each Player, one column each with their shirt number and
// name, their scoreboard as they see it, and their settings. The columns stack on a phone and sit
// side by side from about 1000px wide.
export const Route = createFileRoute('/_signed-in/_parent/')({
  component: ParentHome,
  staticData: { wide: true },
});

/** How many of the signed-in Parent's finished runs are waiting to be sent, and how many were rejected. */
function useOutboxCounts() {
  const { data: device } = useQuery(deviceQuery);
  const { data: outbox = [] } = useQuery(outboxQuery);
  const theirs = outbox.filter((run) => run.parentId === device?.parentId);
  return {
    waiting: theirs.filter((run) => run.status === 'waiting').length,
    failed: theirs.filter((run) => run.status === 'failed').length,
  };
}

function ParentHome() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const players = useQuery(orpc.family.players.queryOptions());
  const counts = useOutboxCounts();
  // Signing out with runs waiting asks first: they stay on the device, but only send once this
  // Parent signs in here again (ADR 0012).
  const [askingToSignOut, setAskingToSignOut] = useState(false);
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
      {counts.failed > 0 && (
        <p role="alert">
          <Plural
            value={counts.failed}
            one="# finished run couldn't be counted. It has been reported."
            other="# finished runs couldn't be counted. They have been reported."
          />
        </p>
      )}
      <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div className="flex flex-col gap-2">
          <h1 className="text-4xl font-black">
            <Trans>Your Players</Trans>
          </h1>
          <p className="text-[15px] text-cobalt-ink-tint">
            <Trans>Each column shows how things stand, as the Player sees it.</Trans>
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          {players.data !== undefined && players.data.length > 0 && (
            <Link to="/pick-player" className="rounded-full bg-sticker-white px-6 py-3 font-extrabold text-print-ink">
              <Trans>Enter Player Mode</Trans>
            </Link>
          )}
          <Link to="/players/new" className="rounded-full border-2 border-sticker-white/50 px-6 py-3 font-extrabold">
            <Trans>Create Player</Trans>
          </Link>
        </div>
      </header>
      {players.isError && (
        <p role="alert">
          <Trans>Your Players couldn't be loaded. Try again.</Trans>
        </p>
      )}
      {players.data?.length === 0 && (
        <p>
          <Trans>No Players yet. Create one so they can start training.</Trans>
        </p>
      )}
      {players.data !== undefined && players.data.length > 0 && <PlayerColumns players={players.data} />}
      <Link to="/devices" className="mt-auto self-start underline">
        <Trans>Signed-in devices</Trans>
      </Link>
      <button
        type="button"
        className="self-start underline"
        disabled={signingOut.isPending}
        onClick={() => (counts.waiting > 0 ? setAskingToSignOut(true) : signingOut.mutate())}
      >
        <Trans>Sign out</Trans>
      </button>
      {askingToSignOut && (
        <div role="alertdialog" aria-labelledby="runs-waiting" className="flex flex-col gap-3">
          <p id="runs-waiting" className="font-extrabold">
            <Plural value={counts.waiting} one="# run hasn't been sent" other="# runs haven't been sent" />
          </p>
          <div className="flex gap-4">
            <button
              type="button"
              className="rounded-full bg-sticker-white px-6 py-3 font-extrabold text-print-ink"
              onClick={() => setAskingToSignOut(false)}
            >
              <Trans>Wait</Trans>
            </button>
            <button
              type="button"
              className="underline"
              disabled={signingOut.isPending}
              onClick={() => signingOut.mutate()}
            >
              <Trans>Sign out anyway</Trans>
            </button>
          </div>
        </div>
      )}
      {signingOut.isError && (
        <p role="alert">
          <Trans>Signing out failed. Try again.</Trans>
        </p>
      )}
    </>
  );
}

type Player = { id: string; name: string; number: number };

/**
 * One column per Player, in `family.players`' order, each joined by Player id with the Player's
 * progress. The device's time zone says which week is this week.
 */
function PlayerColumns({ players }: { players: readonly Player[] }) {
  const progress = useQuery(
    orpc.progress.familyProgress.queryOptions({
      input: { timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone },
    }),
  );
  return (
    <>
      {progress.isError && (
        <p role="alert">
          <Trans>Your Players' progress couldn't be loaded. Try again.</Trans>
        </p>
      )}
      <ul className="grid gap-x-6 gap-y-10 min-[1000px]:grid-cols-[repeat(auto-fit,minmax(296px,1fr))]">
        {players.map((player) => {
          const theirs = progress.data?.find((each) => each.playerId === player.id);
          return (
            <li key={player.id}>
              <PlayerColumn player={player} progress={theirs} />
            </li>
          );
        })}
      </ul>
    </>
  );
}

/** One Player's scoreboard and settings, as `progress.familyProgress` gives them. */
type PlayerProgress = Awaited<ReturnType<ContractRouterClient<Contract>['progress']['familyProgress']>>[number];

/** The Erfiðleikastig row: how far up the Player's Difficulties are open. */
const openUpTo: Record<Difficulty, MessageDescriptor> = {
  beginner: msg`Only Beginner`,
  intermediate: msg`Up to Intermediate`,
  advanced: msg`All open`,
};

/** A Player's column: shirt number and name, their scoreboard stacked, then their settings. */
function PlayerColumn({ player, progress }: { player: Player; progress: PlayerProgress | undefined }) {
  const { i18n, t } = useLingui();
  const headingId = `player-${player.id}`;
  const { name } = player;
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3">
      <h2 id={headingId} className="flex items-baseline gap-2.5 font-black uppercase">
        <span className="text-3xl tabular-nums">{player.number}</span>
        <span className="text-2xl">{player.name}</span>
      </h2>
      {progress && <Scoreboard scoreboard={progress} layout="stack" nudged={0} celebrateWeek={false} />}
      <nav
        aria-label={t`Settings for ${name}`}
        className="flex flex-col overflow-hidden rounded-[14px] bg-sticker-white text-print-ink"
      >
        <Link
          to="/players/$playerId/weekly-goal"
          params={{ playerId: player.id }}
          className="flex items-center justify-between gap-3 px-4 py-3.5"
        >
          <span className="font-extrabold">
            <Trans>Weekly Goal</Trans>
          </span>
          <span className="flex items-center gap-1.5 text-right text-album-cobalt">
            {progress && <WeeklyGoalValue weeklyGoal={progress.settings.weeklyGoal} />}
            <ChevronIcon direction="forward" className="size-4 shrink-0" />
          </span>
        </Link>
        <Link
          to="/players/$playerId/difficulty"
          params={{ playerId: player.id }}
          className="flex items-center justify-between gap-3 border-t-2 border-print-ink/10 px-4 py-3.5"
        >
          <span className="font-extrabold">
            <Trans>Difficulty</Trans>
          </span>
          <span className="flex items-center gap-1.5 text-right font-semibold text-album-cobalt">
            {progress && i18n._(openUpTo[progress.difficulties.open])}
            <ChevronIcon direction="forward" className="size-4 shrink-0" />
          </span>
        </Link>
        <Link
          to="/players/$playerId"
          params={{ playerId: player.id }}
          className="flex items-center justify-between gap-3 border-t-2 border-print-ink/10 px-4 py-3.5 font-extrabold"
        >
          <Trans>Name, number and PIN</Trans>
          <ChevronIcon direction="forward" className="size-4 shrink-0 text-album-cobalt" />
        </Link>
      </nav>
    </section>
  );
}

/** This week's goal, and under it a raise waiting for Monday: "5 dagar frá mánudegi". */
function WeeklyGoalValue({ weeklyGoal }: { weeklyGoal: PlayerProgress['settings']['weeklyGoal'] }) {
  return (
    <span className="flex flex-col">
      <span className="font-semibold">
        <Plural value={weeklyGoal.thisWeek} one="# day" other="# days" />
      </span>
      {weeklyGoal.pending !== null && (
        <span className="text-sm">
          <Plural value={weeklyGoal.pending} one="# day from Monday" other="# days from Monday" />
        </span>
      )}
    </span>
  );
}
