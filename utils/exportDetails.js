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
  const list = (players, captain) =>
    players
      .map((p) =>
        labels.has(p.id)
          ? { ...labels.get(p.id), captain: p.id === captain }
          : null,
      )
      .filter(Boolean)
      .map(
        ({ label, number, captain }) =>
          (number ? "#" + number + " " : "") + label + (captain ? " (C)" : ""),
      )
      .join(", ");
  const groups = [],
    positions = [];
  if (g.kind === "quick" || g.teams?.length === 2) {
    if (g.kind === "field") {
      const colors = new Map(
        g.teams.flatMap((t) => t.players.map((p) => [p.id, t.color])),
      );
      for (const p of g.positions)
        if (labels.has(p.playerId))
          positions.push({
            x: p.x,
            y: p.y,
            kit: colors.get(p.playerId),
            ...labels.get(p.playerId),
          });
    }
    g.teams.forEach((t) =>
      groups.push([
        [t.emblem, t.name].filter(Boolean).join(" "),
        list(t.players, t.captain),
      ]),
    );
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
  if (g.event) {
    const names =
      g.kind === "field" && !g.teams?.length
        ? [g.name || g.sport, (opt.opponent && g.opponent) || "Opponent"]
        : g.teams.map((t) => t.name);
    groups.unshift([
      g.event.type,
      g.event.fixtures
        .map(
          (f) =>
            names[f.a] +
            " " +
            f.score.join(" – ") +
            " " +
            names[f.b] +
            (f.done ? " · FT" : ""),
        )
        .join("\n"),
    ]);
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
