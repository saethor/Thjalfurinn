import { createFakeAwards, createFakeOpenedUpTo, createFakePlayers, createFakeWeeklyGoals } from './index.ts';
import { describeParentsPlayers, describeProgressAdapters } from './progress-adapters-behaviour.ts';

describeProgressAdapters('Progress fakes', () => ({
  awards: createFakeAwards(),
  weeklyGoals: createFakeWeeklyGoals(),
  openedUpTo: createFakeOpenedUpTo(),
}));

describeParentsPlayers('Progress fakes', () => {
  const players = createFakePlayers();
  let made = 0;
  return {
    players,
    async addPlayer(parent) {
      const player = `player-${++made}`;
      players.add(parent, player);
      return player;
    },
  };
});
