export function sides(g) {
  return g.kind === "quick" || g.teams?.length === 2
    ? g.teams
    : [
        { name: g.name || g.sport, players: g.players },
        { name: g.opponent || "Opponent", players: [] },
      ];
}
function fixture(a, b, round) {
  return {
    a,
    b,
    round,
    score: [0, 0],
    elapsed: 0,
    period: 1,
    start: null,
    actions: [],
    changes: [],
    done: false,
    mvp: null,
  };
}
function bracket(ids, round) {
  const result = [];
  for (let i = 0; i + 1 < ids.length; i += 2)
    result.push(fixture(ids[i], ids[i + 1], round));
  return result;
}
export function schedule(count, type, minutes, periods) {
  const ids = Array.from({ length: count }, (_, i) => i);
  const fixtures = [];
  if (type === "Round robin") {
    if (count % 2) ids.push(-1);
    for (let round = 1; round < ids.length; round++) {
      for (let i = 0; i < ids.length / 2; i++) {
        const a = ids[i],
          b = ids[ids.length - 1 - i];
        if (a >= 0 && b >= 0) fixtures.push(fixture(a, b, round));
      }
      ids.splice(1, 0, ids.pop());
    }
  } else if (type === "Knockout") {
    const byes = 2 ** Math.ceil(Math.log2(count)) - count;
    fixtures.push(...bracket(ids.slice(byes), 1));
    return { type, minutes, periods, fixtures, byes: ids.slice(0, byes) };
  } else fixtures.push(fixture(0, 1, 1));
  return { type, minutes, periods, fixtures, byes: [] };
}
export function elapsed(f, now = Date.now()) {
  return (
    f.elapsed + (f.start ? Math.max(0, Math.floor((now - f.start) / 1000)) : 0)
  );
}
export function finish(event, i, now = Date.now()) {
  const f = event.fixtures[i];
  if (f.done) return event;
  if (event.type === "Knockout" && f.score[0] === f.score[1])
    throw Error("Enter the tie-breaking score before finishing.");
  const fixtures = event.fixtures.slice();
  fixtures[i] = {
    ...f,
    elapsed: elapsed(f, now),
    start: null,
    done: true,
    date: now,
  };
  if (event.type === "Knockout" && fixtures.every((m) => m.done)) {
    const winners = [
      ...event.byes,
      ...fixtures
        .filter((m) => m.round === f.round)
        .map((m) => (m.score[0] > m.score[1] ? m.a : m.b)),
    ];
    if (winners.length === 1)
      return { ...event, fixtures, champion: winners[0], byes: [] };
    fixtures.push(...bracket(winners, f.round + 1));
    return { ...event, fixtures, byes: [] };
  }
  return { ...event, fixtures };
}
export function table(g) {
  const rows = sides(g).map(({ name }) => ({
    name,
    played: 0,
    points: 0,
    diff: 0,
  }));
  for (const f of g.event.fixtures.filter((x) => x.done)) {
    for (const [i, id] of [f.a, f.b].entries()) {
      const row = rows[id],
        diff = f.score[i] - f.score[1 - i];
      row.played++;
      row.diff += diff;
      row.points += diff > 0 ? 3 : diff === 0 ? 1 : 0;
    }
  }
  return rows.sort((a, b) => b.points - a.points || b.diff - a.diff);
}
// Reconstruct minutes from the opening lineup and the clock at every change.
export function minutesPlayed(g, f, time = f.elapsed) {
  const active = new Set(g.positions.map((p) => p.playerId)),
    seconds = new Map();
  let last = 0;
  for (const change of [...f.changes, { at: time }]) {
    for (const id of active)
      if (change.at > last || (!time && !change.out))
        seconds.set(id, (seconds.get(id) || 0) + change.at - last);
    last = change.at;
    if (change.out) {
      active.delete(change.out);
      active.add(change.in);
    }
  }
  return { active, seconds };
}
export function leaders(games) {
  const records = new Map();
  for (const g of games) {
    if (!g.event) continue;
    const teams = sides(g);
    for (const f of g.event.fixtures.filter((x) => x.done)) {
      const { seconds } = minutesPlayed(g, f);
      for (const [i, id] of [f.a, f.b].entries()) {
        const players = teams[id].players.filter(
          (p) => g.kind === "quick" || seconds.has(p.id),
        );
        for (const p of players) {
          const r = records.get(p.id) || {
            id: p.id,
            name: p.name,
            played: 0,
            wins: 0,
            draws: 0,
            goals: 0,
            assists: 0,
            mvp: 0,
            seconds: 0,
            mates: new Map(),
            form: [],
          };
          const margin = f.score[i] - f.score[1 - i];
          r.played++;
          r.wins += +(margin > 0);
          r.draws += +(margin === 0);
          r.mvp += +(p.id === f.mvp);
          r.goals += f.actions.filter((x) => x.player === p.id).length;
          r.assists += f.actions.filter((x) => x.assist === p.id).length;
          r.seconds += seconds.get(p.id) ?? f.elapsed;
          r.form.push({
            date: f.date,
            result: margin > 0 ? "W" : margin < 0 ? "L" : "D",
          });
          for (const mate of players)
            if (mate.id !== p.id)
              r.mates.set(mate.name, (r.mates.get(mate.name) || 0) + 1);
          records.set(p.id, r);
        }
      }
    }
  }
  return Array.from(records.values()).map((r) => ({
    ...r,
    rate: Math.round((100 * r.wins) / r.played),
    partner: [...r.mates].sort((a, b) => b[1] - a[1])[0],
    form: r.form.sort((a, b) => b.date - a.date).slice(0, 5),
  }));
}
export function validEvent(g) {
  const e = g.event;
  if (e == null) return true;
  const ids = new Set(g.players.map((p) => p.id)),
    team = (n) => Number.isInteger(n) && n >= 0 && n < sides(g).length;
  const num = (n) => Number.isSafeInteger(n) && n >= 0;
  return (
    ["Match", "Round robin", "Knockout"].includes(e.type) &&
    num(e.minutes) &&
    num(e.periods) &&
    e.periods > 0 &&
    Array.isArray(e.byes) &&
    e.byes.every(team) &&
    (e.champion == null || team(e.champion)) &&
    Array.isArray(e.fixtures) &&
    e.fixtures.length > 0 &&
    e.fixtures.length <= 15 &&
    e.fixtures.every(
      (f) =>
        team(f.a) &&
        team(f.b) &&
        f.a !== f.b &&
        num(f.round) &&
        num(f.elapsed) &&
        num(f.period) &&
        (f.periodStart == null || num(f.periodStart)) &&
        typeof f.done === "boolean" &&
        (!f.done || num(f.date)) &&
        (f.start === null || num(f.start)) &&
        Array.isArray(f.score) &&
        f.score.length === 2 &&
        f.score.every(num) &&
        Array.isArray(f.actions) &&
        f.actions.every(
          (x) =>
            [0, 1].includes(x.side) &&
            (!x.player || ids.has(x.player)) &&
            (!x.assist || ids.has(x.assist)),
        ) &&
        Array.isArray(f.changes) &&
        f.changes.every((x) => ids.has(x.in) && ids.has(x.out) && num(x.at)) &&
        (!f.mvp || ids.has(f.mvp)),
    )
  );
}
