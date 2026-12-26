import { generateBalancedTeams } from "./teamGenerator";
export function generate(players, count, mode) {
  if (count < 2 || count > 6 || count > players.length)
    throw Error("Choose fewer teams or add more players.");
  const pool = players.slice();
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const teams = generateBalancedTeams(
    mode === "Balanced" ? pool : [],
    count,
  ).map(({ id, name, players }) => ({ id, name, players }));
  if (mode === "Random")
    pool.forEach((p, i) => teams[i % count].players.push(p));
  return teams;
}
export function transfer(teams, player, to, swap) {
  const from = teams.findIndex((t) =>
    t.players.some((p) => p.id === player.id),
  );
  return teams.map((t, i) => {
    const players = t.players.filter(
      (p) => p.id !== player.id && p.id !== swap?.id,
    );
    if (i === to) players.push(player);
    if (i === from && swap) players.push(swap);
    return { ...t, players };
  });
}
export function complete(game) {
  const ids = game.teams.flatMap((t) => t.players.map((p) => p.id));
  return (
    game.teams.length >= 2 &&
    game.teams.every((t) => t.players.length) &&
    ids.length === game.players.length &&
    game.players.every((p) => ids.includes(p.id))
  );
}
export function arrange(players, slots) {
  return players
    .slice(0, slots.length)
    .map((p, i) => ({ playerId: p.id, ...slots[i] }));
}
export function gameText(g) {
  const title = [
    g.name || g.sport,
    g.matchDate,
    g.venue,
    g.opponent && "vs " + g.opponent,
  ]
    .filter(Boolean)
    .join(" · ");
  const name = (p) => (p.jersey ? "#" + p.jersey + " " + p.name : p.name);
  const squad = (ps) => ps.map(name).join(", ");
  if (g.kind === "quick")
    return [
      title,
      ...g.teams.map((t) => t.name + " — " + squad(t.players)),
    ].join("\n");
  const onField = g.positions
    .map((pos) => g.players.find((p) => p.id === pos.playerId))
    .filter(Boolean);
  const subs = g.players.filter((p) => !onField.includes(p));
  return [
    title,
    g.formationName,
    squad(onField),
    subs.length ? "Subs — " + squad(subs) : "",
  ]
    .filter(Boolean)
    .join("\n");
}
