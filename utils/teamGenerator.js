export const generateBalancedTeams = (players, teamCount = 2) => {
  const count = Math.max(2, Math.min(6, Number(teamCount) || 2));
  const teams = Array.from({ length: count }, (_, index) => ({
    id: `team-${index + 1}`,
    name: `Team ${String.fromCharCode(65 + index)}`,
    players: [],
    totalSkill: 0,
  }));

  const rankedPlayers = [...players]
    .sort((a, b) => Number(b.skill || 3) - Number(a.skill || 3))
    .map((player, index) => ({ ...player, sortIndex: index }));

  rankedPlayers.forEach((player) => {
    const targetTeam = [...teams].sort((a, b) => {
      if (a.players.length !== b.players.length) {
        return a.players.length - b.players.length;
      }
      return a.totalSkill - b.totalSkill;
    })[0];

    targetTeam.players.push(player);
    targetTeam.totalSkill += Number(player.skill || 3);
  });

  return teams.map((team) => ({
    ...team,
    averageSkill: team.players.length
      ? Number((team.totalSkill / team.players.length).toFixed(1))
      : 0,
  }));
};
