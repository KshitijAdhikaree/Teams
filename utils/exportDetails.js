export function exportDetails(g, opt) {
  const heading = [
    g.name || g.sport,
    opt.formation && g.kind === "field" && g.formationName,
    opt.date && g.matchDate,
    opt.venue && g.venue,
    opt.opponent && g.opponent && "vs " + g.opponent,
  ]
    .filter(Boolean)
    .join(" · ");
  const labels = new Map(
    g.players.map((p, i) => [
      p.id,
      {
        label: opt.names ? p.name : "Player " + (i + 1),
        number: opt.numbers ? p.jersey : "",
      },
    ]),
  );
  const list = (players) =>
    players
      .map((p) => labels.get(p.id))
      .filter(Boolean)
      .map(({ label, number }) => (number ? "#" + number + " " : "") + label)
      .join(", ");
  const groups = [],
    positions = [];
  if (g.kind === "quick") {
    g.teams.forEach((t) => groups.push([t.name, list(t.players)]));
  } else {
    const starters = g.positions.filter((p) => labels.has(p.playerId));
    const subs = g.players.filter(
      (p) => !starters.some((x) => x.playerId === p.id),
    );
    for (const p of starters)
      positions.push({ x: p.x, y: p.y, ...labels.get(p.playerId) });
    groups.push([
      "Starting lineup",
      list(starters.map((p) => ({ id: p.playerId }))),
    ]);
    if (subs.length) groups.push(["Substitutes", list(subs)]);
  }
  const message = [
    heading,
    ...groups.map(([label, names]) => label + " — " + names),
    opt.watermark && "TeamUp",
  ]
    .filter(Boolean)
    .join("\n");
  return { heading, groups, message, positions };
}
