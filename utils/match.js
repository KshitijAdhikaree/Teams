import { generateBalancedTeams } from "./teamGenerator";
export const rating = (p) =>
  ((p.skill || 3) * 2 +
    (p.attack || p.skill || 3) +
    (p.defense || p.skill || 3)) /
  4;
export const strength = (team) =>
  team.players.reduce((sum, p) => sum + rating(p), 0);
export function generate(
  players,
  count,
  mode,
  { previous = [], games = [], rotate = false } = {},
) {
  if (count < 2 || count > 6 || count > players.length)
    throw Error("Add more players or choose fewer teams.");
  const blank = () =>
    generateBalancedTeams([], count).map(({ id, name }, i) => ({
      ...previous[i],
      id,
      name: previous[i]?.name || name,
      players: [],
    }));
  if (mode === "Manual") return blank();
  const pinned = new Map();
  previous.forEach((t, i) =>
    t.players.forEach((p) => {
      if (t.locks?.includes(p.id)) pinned.set(p.id, i);
    }),
  );
  const repeated = new Map();
  if (rotate)
    for (const g of games.slice(0, 5))
      for (const t of g.teams)
        for (const a of t.players) {
          const mates = repeated.get(a.id) || new Set();
          for (const b of t.players) mates.add(b.id);
          repeated.set(a.id, mates);
        }
  const balanced = mode === "Balanced";
  const target = players.reduce((s, p) => s + rating(p), 0) / count;
  let best,
    low = Infinity;
  // Score complete draws instead of choosing a team from skill alone.
  for (
    let k = 0;
    k <
    (balanced || rotate ? Math.min(180, Math.ceil(2400 / players.length)) : 1);
    k++
  ) {
    const pool = players.slice(),
      teams = blank();
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    for (const p of pool)
      if (pinned.has(p.id)) teams[pinned.get(p.id)].players.push(p);
    const loose = pool.filter((p) => !pinned.has(p.id));
    if (balanced && k % 2 === 0) loose.sort((a, b) => rating(b) - rating(a));
    for (const p of loose) {
      let pick = teams[0],
        min = Infinity;
      for (const t of teams) {
        const cost =
          t.players.length * 10000 +
          (balanced
            ? strength(t) +
              3 *
                t.players.filter((x) => p.position && p.position === x.position)
                  .length
            : 0) +
          Math.random();
        if (cost < min) {
          min = cost;
          pick = t;
        }
      }
      pick.players.push(p);
    }
    const sizes = teams.map((t) => t.players.length);
    if (Math.max(...sizes) - Math.min(...sizes) > 1)
      throw Error("Unpin a player to make room for an even split.");
    let cost = 0;
    for (const t of teams) {
      if (balanced) cost += (strength(t) - target) ** 2;
      const seen = new Map();
      for (const p of t.players) {
        if (balanced && p.position) {
          const n = seen.get(p.position) || 0;
          cost += n * 4;
          seen.set(p.position, n + 1);
        }
        if (rotate)
          cost +=
            t.players.filter((x) => x !== p && repeated.get(p.id)?.has(x.id))
              .length * 0.45;
      }
    }
    if (cost < low) {
      best = teams;
      low = cost;
    }
  }
  return best.map((t) => ({
    ...t,
    captain: t.players.some((p) => p.id === t.captain) ? t.captain : null,
  }));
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
    return {
      ...t,
      players,
      captain: players.some((p) => p.id === t.captain) ? t.captain : null,
      locks: (t.locks || []).filter((id) => players.some((p) => p.id === id)),
    };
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
  if (slots[0]?.role) {
    const unused = new Set(players),
      available = new Set(slots),
      assigned = new Map();
    // Reserve matching roles before filling vacancies with unrated or surplus players.
    for (const p of players) {
      if (!p.position) continue;
      const slot = [...available].find((s) => s.role === p.position);
      if (slot) {
        assigned.set(slot, p.id);
        available.delete(slot);
        unused.delete(p);
      }
    }
    const remaining = [...available],
      fill = [...unused].slice(0, remaining.length);
    fill.forEach((p, i) => {
      const j =
        fill.length === 1
          ? 0
          : Math.round((i * (remaining.length - 1)) / (fill.length - 1));
      assigned.set(remaining[j], p.id);
    });
    return slots
      .filter((s) => assigned.has(s))
      .map((s) => ({ ...s, playerId: assigned.get(s) }));
  }
  const starters = players.slice(0, slots.length);
  // Fill across the formation when a small team uses a larger field.
  return starters.map((p, i) => {
    const index =
      starters.length === 1
        ? 0
        : Math.round((i * (slots.length - 1)) / (starters.length - 1));
    return { playerId: p.id, ...slots[index] };
  });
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
