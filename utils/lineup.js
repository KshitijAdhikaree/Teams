import { teamColor } from "./preferences";
import { arrange } from "./match";
import { getFormation, smallFormation, startingFormation } from "./sports";
import { normalizePlayer } from "./storage";

export function openLineup(sport, config, roster, draft) {
  if (draft?.workspace && !draft.event) return { ...draft, stage: "board" };
  if (
    draft?.players.length &&
    !draft.event &&
    !(draft.sample && draft.players.length !== 12) &&
    !(draft.sample && roster.some((p) => p.availability === "Available"))
  ) {
    const formation = startingFormation(
      sport,
      draft.formationName,
      draft.players.length,
    );
    return {
      ...draft,
      stage: "board",
      pendingSlot: null,
      formationName: draft.positions.length
        ? draft.formationName
        : formation.name,
      positions: draft.positions.length
        ? draft.positions
        : arrange(draft.players, formation.slots),
    };
  }
  const available = roster.filter((p) => p.availability === "Available");
  const sample = !available.length;
  const players = sample
    ? Array.from({ length: 12 }, (_, i) =>
        normalizePlayer({
          name: "Player " + (i + 1),
          guest: true,
          jersey: String(i + 1),
        }),
      )
    : available;
  const formation = startingFormation(sport, config.formation, players.length);
  return {
    kind: "field",
    sport,
    name: "",
    mode: config.mode,
    stage: "board",
    players,
    teams: [],
    sample,
    formationName: formation.name,
    positions: arrange(players, formation.slots),
  };
}

export function sideFormation(sport, count, config, paired = true) {
  let formation =
    smallFormation(sport, count) ||
    startingFormation(sport, config.formation, count);
  // A two-sided drill cannot represent one side of a match.
  if (paired && ["6 v 6", "Drill 12"].includes(formation.name)) {
    formation = getFormation(
      sport,
      sport === "Badminton" ? "Doubles" : config.formation,
    );
    if (["6 v 6", "Drill 12"].includes(formation.name))
      formation = getFormation(sport);
  }
  return formation;
}

// Independent working copies keep edits separate from results and live matches.
export function lineupCopies(g, config, fixture) {
  const base = {
    kind: "field",
    sport: g.sport,
    mode: g.mode,
    matchDate: g.matchDate,
    venue: g.venue,
    teams: [],
  };
  if (
    g.kind === "field" &&
    g.teams?.length === 2 &&
    g.teams.every((t) => Array.isArray(t.positions))
  ) {
    return g.teams.map((t, teamIndex) => ({
      ...base,
      teamIndex,
      name: t.name,
      kit: t.color || teamColor(config, teamIndex),
      formationName: t.formationName,
      players: t.players,
      positions: (fixture?.changes || []).reduce(
        (positions, change) =>
          positions.map((p) =>
            p.playerId === change.out ? { ...p, playerId: change.in } : p,
          ),
        t.positions,
      ),
    }));
  }
  if (g.kind === "field") {
    let positions = g.positions;
    for (const change of fixture?.changes || [])
      positions = positions.map((pos) =>
        pos.playerId === change.out ? { ...pos, playerId: change.in } : pos,
      );
    return [
      {
        ...base,
        players: g.players,
        name: g.name,
        opponent: g.opponent,
        sample: g.sample,
        kit: g.kit || config.home,
        teamIndex: 0,
        formationName: g.formationName,
        positions,
      },
    ];
  }
  return g.teams
    .map((t, teamIndex) => {
      if (!t.players.length) return null;
      const formation = sideFormation(
        g.sport,
        t.players.length,
        config,
        g.teams.length > 1,
      );
      return {
        ...base,
        teamIndex,
        kit: t.color || teamColor(config, teamIndex),
        players: t.players,
        name: t.name,
        formationName: formation.name,
        positions: arrange(
          t.players.filter((p) => p.availability !== "Unavailable"),
          formation.slots,
        ),
      };
    })
    .filter(Boolean);
}

// Match each existing marker to just one slot, even after free dragging.
export function openSlots(slots, positions) {
  const free = new Set(slots);
  const used = new Set();
  const pairs = positions
    .flatMap((pos) =>
      slots.map((slot) => ({
        pos,
        slot,
        cost:
          Math.hypot(pos.x - slot.x, pos.y - slot.y) +
          (pos.role && slot.role !== pos.role ? 2 : 0),
      })),
    )
    .sort((a, b) => a.cost - b.cost);
  for (const { pos, slot } of pairs) {
    if (used.has(pos) || !free.has(slot)) continue;
    used.add(pos);
    free.delete(slot);
  }
  return [...free];
}

// A role belongs to the field slot. Exchange player IDs so dragged
// coordinates and the original shape survive a position change.
export function roleChange(formation, positions, playerId, role) {
  const origin = positions.find((p) => p.playerId === playerId);
  if (!origin || !role || role === origin.role) return { positions };
  const twoSides = ["6 v 6", "Drill 12"].includes(formation.name);
  const matches = (p) =>
    p.role === role && (!twoSides || p.y < 0.5 === origin.y < 0.5);
  const distance = (p) => Math.hypot(p.x - origin.x, p.y - origin.y);
  const nearest = (points) =>
    points.filter(matches).sort((a, b) => distance(a) - distance(b))[0];
  const vacancy = nearest(openSlots(formation.slots, positions));
  const target = vacancy || nearest(positions);
  if (!target) return { positions };
  return {
    swappedId: target.playerId,
    positions: positions.map((p) => {
      if (p === origin)
        return vacancy
          ? { ...vacancy, playerId }
          : { ...p, playerId: target.playerId };
      if (p === target) return { ...p, playerId };
      return p;
    }),
  };
}

export function applySquad(game, previous) {
  const { sport, players, pendingSlot } = game;
  const fresh = !previous || previous.sample;
  const formation =
    fresh && !game.formationChosen
      ? startingFormation(sport, game.formationName, players.length)
      : getFormation(sport, game.formationName);
  const positions = fresh
    ? []
    : previous.positions.filter((pos) =>
        players.some((p) => p.id === pos.playerId),
      );
  const incoming = fresh
    ? [...players]
    : players.filter((p) => !previous.players.some((old) => old.id === p.id));
  const vacancies = openSlots(formation.slots, positions);
  if (pendingSlot && incoming.length) {
    const index = vacancies.findIndex(
      (s) => s.x === pendingSlot.x && s.y === pendingSlot.y,
    );
    if (index >= 0)
      positions.push({
        ...vacancies.splice(index, 1)[0],
        playerId: incoming.shift().id,
      });
  }
  return {
    formationName: formation.name,
    positions: [...positions, ...arrange(incoming, vacancies)],
  };
}

// Keep one set of editable team coordinates. All matchup views use the
// same reversible mapping to the top or bottom of a single playing surface.
export function matchupProjection(team, bottom) {
  const slots = getFormation(team.sport, team.formationName).slots;
  const half = Math.max(...slots.map((p) => p.y)) <= 0.5;
  const flip = (v) => (bottom ? 1 - v : v);
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const limit = half ? 0.49 : 0.92;
  const scale = 0.37 / (limit - 0.08);
  const project = ({ x, y }) => ({
    x: flip(x),
    y: flip(0.065 + (clamp(y, 0.08, limit) - 0.08) * scale),
  });
  const invert = ({ x, y }) => ({
    x: clamp(flip(x), 0.1, 0.9),
    y: clamp(0.08 + (flip(y) - 0.065) / scale, 0.08, limit),
  });
  const positions =
    team.positions?.map((pos) => ({ ...pos, ...project(pos) })) || [];
  const scaled = positions.map((p) => ({ ...p, y: p.y * 2 }));
  return { project, invert, positions, scaled };
}

export function matchupHeight(teams, width, screenHeight) {
  // Size from the formation, not the current drag locations.
  let minimum = 430;
  for (const team of teams) {
    const { project } = matchupProjection({ ...team, positions: [] }, false);
    const points = getFormation(team.sport, team.formationName).slots.map(
      project,
    );
    for (const [i, a] of points.entries()) {
      for (const b of points.slice(i + 1)) {
        const gap = Math.abs(a.y - b.y);
        if (gap > 0 && Math.abs(a.x - b.x) * width < 42)
          minimum = Math.max(minimum, Math.ceil(56 / gap));
      }
    }
  }
  return Math.max(minimum, Math.min(width * 1.6, screenHeight - 290, 800));
}

export function matchupMove(team, bottom, i, dx, dy, width, height) {
  const { positions, project, invert } = matchupProjection(team, bottom);
  const pos = positions[i];
  const target = invert({ x: pos.x + dx, y: pos.y + dy });
  const point = project(target);
  const near = positions.find(
    (p, j) =>
      j !== i &&
      Math.abs(p.x - point.x) * width < 35 &&
      Math.abs(p.y - point.y) * height < 49,
  );
  const vacancy =
    !near &&
    openSlots(
      getFormation(team.sport, team.formationName).slots,
      team.positions,
    ).find((slot) => {
      const candidate = project(slot);
      return (
        Math.abs(candidate.x - point.x) * width < 30 &&
        Math.abs(candidate.y - point.y) * height < 36
      );
    });
  return team.positions.map((p, j) => {
    if (near && p.playerId === near.playerId)
      return { ...p, playerId: pos.playerId };
    if (i !== j) return p;
    return near
      ? { ...p, playerId: near.playerId }
      : { ...p, ...(vacancy || target) };
  });
}

// Store both editable local coordinates and the shared-field snapshot.
export function lineupSnapshot(source, sides) {
  const combined = sides.length === 2;
  const first = sides[0];
  const teams = combined
    ? sides.map((t, i) => ({
        id: "side-" + i,
        name: t.name,
        color: t.kit,
        players: t.players,
        positions: t.positions,
        formationName: t.formationName,
      }))
    : [];
  const same =
    source.kind === "field" && (source.teams?.length === 2) === combined;
  return {
    kind: "field",
    sport: first.sport,
    mode: first.mode || "Balanced",
    id: same ? source.id : undefined,
    createdAt: same ? source.createdAt : undefined,
    name:
      (same && source.name) ||
      (combined ? teams.map((t) => t.name).join(" vs ") : first.name) ||
      first.sport + " lineup",
    matchDate: source.matchDate,
    venue: source.venue,
    opponent: combined ? "" : source.opponent,
    kit: combined ? undefined : first.kit,
    formationName: sides.map((t) => t.formationName).join(" vs "),
    players: sides.flatMap((t) => t.players),
    teams,
    positions: combined
      ? sides.flatMap((team, i) => matchupProjection(team, i === 1).positions)
      : first.positions,
  };
}
