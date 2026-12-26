const assert = require("node:assert/strict");
const test = require("node:test");
const data = new Map();
const deps = {
  "@react-native-async-storage/async-storage": {
    getItem: async (k) => data.get(k),
    setItem: async (k, v) => data.set(k, v),
    multiRemove: async (keys) => keys.forEach((key) => data.delete(key)),
  },
};
function load(name) {
  const { code } = require("@babel/core").transformFileSync(
    require.resolve("./" + name + ".js"),
    {
      babelrc: false,
      configFile: false,
      plugins: ["@babel/plugin-transform-modules-commonjs"],
    },
  );
  const exports = {};
  new Function("require", "exports", code)((key) => deps[key], exports);
  return (deps["./" + name] = exports);
}
const { SPORTS } = load("sports");
const { sportFinishes, sportTheme } = load("sportTheme");
test("each sport uses its card colors and readable controls in both themes", () => {
  function luminance(hex) {
    const channels = hex
      .slice(1)
      .match(/../g)
      .map((pair) => {
        const v = parseInt(pair, 16) / 255;
        return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
      });
    return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
  }
  function contrast(a, b) {
    const x = luminance(a),
      y = luminance(b);
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  }
  for (const { name } of SPORTS) {
    for (const dark of [true, false]) {
      const theme = sportTheme(name, dark);
      assert.deepEqual(theme.accent, sportFinishes[name], name);
      assert(contrast(theme.primary, "#FFFFFF") >= 4.5, name + " button");
      assert(contrast(theme.green, theme.tint) >= 4.5, name + " selection");
    }
  }
});
load("teamGenerator");
const { generate, complete, transfer, arrange, gameText } = load("match");
const db = load("storage");
const prefs = load("preferences");
test("Clear Glass stays fixed across sports and accepts older appearance backups", () => {
  const { matchGameAccent, ...legacy } = prefs.defaults;
  assert.equal(matchGameAccent, true);
  assert(prefs.validateOptions(legacy, SPORTS));
  assert(prefs.validateOptions({ ...legacy, matchGameAccent: false }, SPORTS));
  assert(!prefs.validateOptions({ ...legacy, matchGameAccent: "no" }, SPORTS));
  for (const dark of [true, false]) {
    const glass = sportTheme("Football", dark, false);
    for (const { name } of SPORTS) {
      assert.deepEqual(sportTheme(name, dark, false), glass);
      assert.deepEqual(
        sportTheme(name, dark, legacy.matchGameAccent).accent,
        sportFinishes[name],
      );
    }
  }
});
const { openLineup, lineupCopies, applySquad, openSlots } = load("lineup");
test("every sport opens directly with a demo or available players", () => {
  for (const s of SPORTS) {
    const config = prefs.gamePrefs(prefs.defaults, s);
    const demo = openLineup(s.name, config, []);
    assert.equal(demo.positions.length, 12);
    assert(demo.players.every((p) => p.guest));
    const real = openLineup(s.name, config, [
      ...players.slice(0, 1),
      { ...players[1], availability: "Unavailable" },
    ]);
    assert.equal(real.players.length, 1);
    assert.equal(real.positions[0].playerId, players[0].id);
    real.positions[0].x = 0.34;
    assert.equal(openLineup(s.name, config, [], real).positions[0].x, 0.34);
  }
});
test("team previews and substitutions preserve the source game", () => {
  const g = {
    sport: "Football",
    kind: "quick",
    teams: generate(players, 3, "Balanced"),
  };
  const copies = lineupCopies(g, { formation: "4-3-3" });
  assert.equal(copies.length, 3);
  assert.equal(copies[1].positions.length, g.teams[1].players.length);
  const field = copies[0],
    out = field.positions[0].playerId;
  const [live] = lineupCopies(field, {}, { changes: [{ out, in: "sub" }] });
  assert.equal(live.positions[0].playerId, "sub");
  assert.equal(field.positions[0].playerId, out);
});
const md = load("matchday");
const backup = load("backup");
const { exportDetails } = load("exportDetails");
test("pinned players, captains and kit survive balanced draws", () => {
  const group = players
    .slice(0, 8)
    .map((p, i) => ({ ...p, position: i < 2 ? "Keeper" : "Wing", skill: 3 }));
  const previous = generate(group, 2, "Balanced");
  assert(
    previous.every(
      (t) => t.players.filter((p) => p.position === "Keeper").length === 1,
    ),
  );
  const id = previous[0].players[0].id;
  Object.assign(previous[0], {
    name: "Reds",
    color: "#BB3B4A",
    locks: [id],
    captain: id,
  });
  const teams = generate(group, 2, "Balanced", { previous });
  assert.equal(teams[0].captain, id);
  assert.equal(teams[0].name, "Reds");
  assert(teams[0].players.some((p) => p.id === id));
});
test("round robin and knockout schedules for 2–6 teams including byes", () => {
  for (let n = 2; n <= 6; n++) {
    const e = md.schedule(n, "Round robin", 10, 2);
    assert.equal(
      new Set(e.fixtures.map((f) => [f.a, f.b].sort().join())).size,
      (n * (n - 1)) / 2,
    );
    let k = md.schedule(n, "Knockout", 10, 2);
    assert.throws(() => md.finish(k, 0));
    for (let i = 0; i < n - 1; i++) {
      k.fixtures[i].score = [2, 1];
      k = md.finish(k, i);
    }
    assert.equal(k.champion, 0);
    assert.equal(k.fixtures.length, n - 1);
  }
});
test("standalone scoreboard and tournament saves survive backup without a roster", async () => {
  data.clear();
  await db.savePreferredSports(["Basketball"]);
  for (const [count, type] of [
    [2, "Match"],
    [3, "Round robin"],
    [4, "Knockout"],
  ]) {
    const event = md.schedule(count, type, 10, 2);
    event.fixtures[0].score = [1, 0];
    event.fixtures[0].actions.push({ side: 0, player: null, assist: null });
    await db.saveLineup("Basketball", {
      name: type,
      mode: "Manual",
      kind: "quick",
      players: [],
      teams: deps["./teamGenerator"].generateBalancedTeams([], count),
      event: md.finish(event, 0),
    });
  }
  const saved = backup.parseBackup(JSON.stringify(await backup.snapshot()))
    .sports.Basketball.games;
  assert.equal(saved.length, 3);
  assert(saved.every((g) => g.event.fixtures[0].score[0] === 1));
  assert.deepEqual(md.leaders(saved), []);
  data.clear();
});
test("substitution minutes, attendance, scores and replay-safe results", async () => {
  data.clear();
  await db.savePreferredSports(["Football"]);
  const [a, b, c] = players;
  let event = md.schedule(2, "Match", 1, 2);
  Object.assign(event.fixtures[0], {
    score: [1, 0],
    start: 1000,
    actions: [{ side: 0, player: a.id, assist: b.id }],
    changes: [{ out: a.id, in: c.id, at: 25 }],
    mvp: a.id,
  });
  event = md.finish(event, 0, 61000);
  const game = await db.saveLineup("Football", {
    kind: "field",
    players: [a, b, c],
    positions: arrange([a, b], SPORTS[0].formations[0].slots),
    event,
    opponent: "Visitors",
  });
  await db.duplicateLineup("Football", game.id);
  const snapshot = backup.parseBackup(JSON.stringify(await backup.snapshot()));
  const rows = md.leaders(snapshot.sports.Football.games);
  assert.equal(rows.length, 3);
  assert.deepEqual(
    rows.map((x) => x.seconds),
    [25, 60, 35],
  );
  assert.equal(rows[0].wins, 1);
  assert.equal(rows[0].goals, 1);
  assert.equal(rows[1].assists, 1);
  assert(
    !exportDetails(game, { names: false, opponent: false }).message.includes(
      "Visitors",
    ),
  );
  const broken = snapshot.sports.Football.games.find((x) => x.event);
  broken.event.fixtures[0].b = 17;
  assert.throws(() => backup.parseBackup(JSON.stringify(snapshot)));
  data.clear();
});
test("standings award three points for wins, one for draws", () => {
  let event = md.schedule(3, "Round robin", 15, 1);
  event.fixtures[0].score = [1, 2];
  event = md.finish(md.finish(event, 0), 1);
  const rows = md.table({
    kind: "quick",
    teams: generate(players, 3, "Random"),
    event,
  });
  assert.equal(
    rows.reduce((n, r) => n + r.points, 0),
    5,
  );
  assert.equal(rows[0].diff, 1);
});
test("new games use defaults only for their own sport", () => {
  const football = SPORTS[0],
    other = SPORTS[1];
  const config = {
    ...prefs.defaults,
    bySport: {
      [football.name]: {
        ...prefs.gamePrefs(prefs.defaults, football),
        count: 5,
        mode: "Random",
      },
    },
  };
  assert(prefs.validateOptions(config, SPORTS));
  assert.equal(prefs.gamePrefs(config, football).count, 5);
  assert.equal(prefs.gamePrefs(config, other).count, 2);
});
test("backup privacy, merge choices, replace and recovery after interruption", async () => {
  data.clear();
  await db.savePreferredSports(["Football"]);
  const p = await db.savePlayer("Football", {
    name: "Alex",
    jersey: "12",
    contact: "secret@email",
    notes: "secret note",
  });
  const guest = db.normalizePlayer({
    name: "Joe",
    guest: true,
    notes: "secret Guest",
  });
  const players = [p, guest];
  await db.saveLineup("Football", {
    kind: "quick",
    players,
    teams: generate(players, 2, "Random"),
  });
  const device = await backup.snapshot();
  const serialized = JSON.stringify(backup.redact(device, false, false));
  assert(!serialized.includes("secret"));
  const incoming = backup.parseBackup(serialized);
  assert.equal(backup.planRestore(device, incoming).conflicts.length, 0);
  incoming.roster[0].jersey = "7";
  const first = backup.planRestore(device, incoming);
  assert.equal(first.result.roster[0].jersey, "12");
  const picked = backup.planRestore(device, incoming, false, {
    [first.conflicts[0].id]: true,
  });
  assert.equal(picked.result.roster[0].contact, "secret@email");
  assert.equal(picked.result.roster[0].jersey, "7");
  const before = new Map(data);
  const store = deps["@react-native-async-storage/async-storage"];
  let interrupt = true;
  store.multiGet = async (keys) => keys.map((k) => [k, data.get(k) ?? null]);
  store.multiSet = async (pairs) => {
    for (const [key, value] of pairs) {
      data.set(key, value);
      if (interrupt && key === db.rosterKey) {
        interrupt = false;
        throw Error("interrupted");
      }
    }
  };
  store.removeItem = async (key) => data.delete(key);
  await assert.rejects(backup.restore(picked.result), /interrupted/);
  assert.deepEqual(data, before);
  await backup.restore(backup.planRestore(device, incoming, true).result);
  assert.equal((await db.getPlayers("Football"))[0].contact, "");
  assert.equal((await db.getPlayers("Football"))[0].jersey, "7");
  assert.throws(() => backup.parseBackup("{}"));
  incoming.sports.Football.games[0].teams[0].players = [];
  assert.throws(() => backup.parseBackup(JSON.stringify(incoming)));
});
test("anonymous shares protect bench players and do not invent jersey numbers", () => {
  const game = {
    sport: "Football",
    players,
    kind: "field",
    positions: [{ playerId: players[0].id, x: 0.5, y: 0.5 }],
    venue: "PRIVATE",
    matchDate: "hidden",
    opponent: "hidden",
  };
  const out = exportDetails(game, {
    ...prefs.sharing,
    names: false,
    date: false,
    opponent: false,
    watermark: false,
  });
  assert(!/PRIVATE|hidden|TeamUp|#/.test(out.message));
  assert.equal(out.positions[0].number, "");
  assert(out.message.includes("Substitutes"));
  assert(!out.message.includes("Player 0"));
});
test("reset preferences keeps games, full reset removes only TeamUp data", async () => {
  data.clear();
  data.set("unrelated", "keep");
  data.set("players", JSON.stringify(["Legacy"]));
  await db.savePreferredSports(["Football"]);
  data.set(db.themeKey, "Dark");
  const p = await db.savePlayer("Football", { name: "Alex" });
  for (const { name } of SPORTS) {
    await db.saveLineup(name, { name: "Match", players: [p] });
  }
  await db.resetTeamUp();
  assert.equal(data.has(db.themeKey), false);
  assert.equal((await db.getSportPreferences()).onboardingComplete, false);
  for (const { name } of SPORTS) {
    assert((await db.getPlayers(name)).some((p) => p.name === "Alex"));
    assert.equal((await db.getLineups(name)).length, 1);
  }
  await db.resetTeamUp(true);
  assert.deepEqual([...data], [["unrelated", "keep"]]);
  assert.deepEqual(await db.getPlayers("Football"), []);
  data.clear();
});
const players = Array.from({ length: 13 }, (_, i) =>
  db.normalizePlayer({
    name: "Player " + i,
    skill: (i % 5) + 1,
    guest: true,
    contact: "PRIVATE",
  }),
);
test("automatic splits and swaps preserve each participant once", () => {
  for (const mode of ["Random", "Balanced"])
    for (let count = 2; count <= 6; count++) {
      const teams = generate(players, count, mode);
      assert(complete({ players, teams }));
      const lengths = teams.map((t) => t.players.length);
      assert(Math.max(...lengths) - Math.min(...lengths) <= 1);
      assert(
        complete({
          players,
          teams: transfer(teams, teams[0].players[0], 1, teams[1].players[0]),
        }),
      );
      assert(!complete({ players: players.slice(1), teams }));
      assert(!gameText({ kind: "quick", teams }).includes("PRIVATE"));
    }
  assert.throws(() => generate(players.slice(0, 2), 3, "Random"));
});
test("manual assignments require everyone", () => {
  let teams = generate(players, 3, "Manual");
  for (const [i, p] of players.entries()) {
    assert(!complete({ players, teams }));
    teams = transfer(teams, p, i % 3);
  }
  assert(complete({ players, teams }));
});
test("twelve football players fill the right rows in the editor, saved lineup and poster", async () => {
  const roles = [
    "Goalkeeper",
    ...Array(4).fill("Defender"),
    ...Array(4).fill("Midfielder"),
    ...Array(3).fill("Forward"),
  ];
  const squad = players
    .slice(0, 12)
    .map((p, i) => ({ ...p, position: roles[11 - i] }));
  const game = openLineup(
    "Football",
    { formation: "4-4-2", mode: "Balanced" },
    squad,
  );
  assert.equal(game.formationName, "4-4-3");
  assert.equal(new Set(game.positions.map((p) => p.playerId)).size, 12);
  assert.deepEqual(
    game.positions.map((p) => p.role),
    roles,
  );
  const rows = new Map();
  for (const pos of game.positions) {
    assert.equal(squad.find((p) => p.id === pos.playerId).position, pos.role);
    assert(pos.x >= 0.1 && pos.x <= 0.9 && pos.y >= 0.08 && pos.y <= 0.92);
    if (!rows.has(pos.y)) rows.set(pos.y, new Set());
    rows.get(pos.y).add(pos.x);
  }
  assert.deepEqual(
    [...rows.values()].map((row) => row.size),
    [1, 4, 4, 3],
  );
  const saved = await db.saveLineup("Football", game);
  const loaded = (await db.getLineups("Football")).find(
    (g) => g.id === saved.id,
  );
  const poster = exportDetails(loaded, { names: true });
  assert.deepEqual(
    poster.positions.map(({ x, y, label }) => [x, y, label]),
    game.positions.map((p) => [
      p.x,
      p.y,
      squad.find((s) => s.id === p.playerId).name,
    ]),
  );
  const partial = squad.map((p) => ({
    ...p,
    position: p.position === "Goalkeeper" ? "Goalkeeper" : "",
  }));
  assert.equal(
    openLineup("Football", { formation: "4-3-3" }, partial).positions[0]
      .playerId,
    squad[11].id,
  );
  const standard = openLineup(
    "Football",
    { formation: "4-4-2" },
    squad.slice(1),
  );
  assert.equal(standard.positions.length, 11);
  assert.equal(standard.formationName, "4-4-2");
  data.clear();
});
test("every sport has a twelve-player layout with distinct role-matched slots and matching exports", () => {
  for (const sport of SPORTS) {
    const layout = sport.formations.find((f) => f.slots.length === 12);
    assert.ok(layout, sport.name);
    const squad = layout.slots
      .map(({ role }, i) => ({ ...players[i], position: role }))
      .reverse();
    const config = prefs.gamePrefs(prefs.defaults, sport);
    const g = openLineup(sport.name, config, squad);
    assert.equal(g.formationName, layout.name);
    assert.equal(new Set(g.positions.map((pos) => pos.playerId)).size, 12);
    assert.deepEqual(
      lineupCopies(
        {
          sport: sport.name,
          kind: "quick",
          teams: [{ name: "Team A", players: squad }],
        },
        config,
      )[0].positions,
      g.positions,
    );
    const poster = exportDetails(g, { names: true });
    for (const [i, pos] of g.positions.entries()) {
      const p = squad.find((p) => p.id === pos.playerId);
      assert.equal(p.position, pos.role);
      assert.equal(poster.positions[i].label, p.name);
      assert.deepEqual(
        [poster.positions[i].x, poster.positions[i].y],
        [pos.x, pos.y],
      );
    }
    for (const f of sport.formations) {
      for (const [i, { role, x, y }] of f.slots.entries()) {
        const context = sport.name + " " + f.name + " " + role;
        assert(sport.positions.includes(role), context);
        assert(x >= 0.1 && x <= 0.9 && y >= 0.11 && y <= 0.89, context);
        for (const other of f.slots.slice(i + 1))
          assert(
            Math.abs(other.x - x) >= 0.145 || Math.abs(other.y - y) >= 0.155,
            context + " overlaps " + other.role,
          );
        if (sport.name === "Cricket")
          assert(
            ((x - 0.5) / 0.46875) ** 2 + ((y - 0.5) / 0.47) ** 2 < 1,
            context,
          );
        if (sport.name === "Volleyball")
          assert(x > 38 / 320 && x < 282 / 320, context);
        if (role === "Goalkeeper")
          assert(x === 0.5 && (y < 0.18 || y > 0.82), context);
        if (role === "Pitcher")
          assert(x === 0.5 && y > 0.6 && y < 0.68, context);
        if (role === "Outfield") {
          // Keep the full marker inside the curved fence even on a 360px poster.
          const t = (x * 320 - 8) / 304;
          const fence = (113 - 344 * t * (1 - t)) / 480;
          assert(y - 26 / 360 > fence && y < 0.4, context);
        }
        if (role === "Catcher") assert(x === 0.5 && y > 0.85, context);
        if (role === "Wicketkeeper") assert(x === 0.5 && y < 0.375, context);
        if (role === "Bowler") assert(x === 0.5 && y > 0.625, context);
      }
      if (f.name === "6 v 6" || f.name === "Drill 12")
        assert.equal(f.slots.filter((s) => s.y < 0.5).length, 6);
    }
  }
});
test("formations across ten sports", () => {
  assert.equal(SPORTS.length, 10);
  for (const sport of SPORTS)
    for (const f of sport.formations) {
      const starters = arrange(players, f.slots);
      assert.equal(starters.length, Math.min(players.length, f.slots.length));
      assert(starters.every((p) => p.x > 0 && p.x < 1 && p.y > 0 && p.y < 1));
    }
});
test("legacy lineup, duplicate names, guests and roster removal", async () => {
  const sport = "Football",
    regular = await db.savePlayer(sport, { name: "Sam" });
  await assert.rejects(db.savePlayer(sport, { name: " sam " }));
  const positions = arrange([regular], SPORTS[0].formations[0].slots);
  data.set(
    "teamup:Football:lineups",
    JSON.stringify([{ id: "old", players: [regular], positions }]),
  );
  const group = [regular, ...players.slice(0, 4)];
  const game = await db.saveLineup(sport, {
    kind: "quick",
    mode: "Random",
    players: group,
    teams: generate(group, 2, "Random"),
  });
  await db.deletePlayers(sport, [regular.id]);
  const legacy = (await db.getLineups(sport)).find((g) => g.id === "old");
  assert.equal(legacy.kind, "field");
  assert.deepEqual(legacy.positions, positions);
  const copy = await db.duplicateLineup(sport, game.id);
  assert.notEqual(copy.id, game.id);
  assert(complete(copy));
  assert.equal(copy.players.filter((p) => p.guest).length, 4);
  assert.equal(copy.players[0].name, "Sam");
  assert.deepEqual(await db.getPlayers(sport), []);
});
test("squad changes respect explicit formations and place newcomers in the requested slot", () => {
  for (const sport of SPORTS) {
    for (const formation of sport.formations) {
      const slots = formation.slots;
      const squad = Array.from(
        { length: Math.max(12, slots.length) },
        (_, i) => ({ id: String(i) }),
      );
      const previous = {
        sport: sport.name,
        players: squad.slice(0, 2),
        positions: arrange(squad.slice(0, 2), slots),
        formationName: formation.name,
      };
      previous.positions[0].x += 0.013;
      const pendingSlot = openSlots(slots, previous.positions)[0];
      const next = applySquad(
        { ...previous, players: squad, pendingSlot },
        previous,
      );
      assert.equal(next.formationName, formation.name);
      assert.equal(next.positions.length, slots.length);
      assert.equal(
        new Set(next.positions.map((p) => p.playerId)).size,
        slots.length,
      );
      assert.deepEqual(next.positions[0], previous.positions[0]);
      if (pendingSlot)
        assert.deepEqual(
          next.positions.find((p) => p.playerId === "2"),
          { ...pendingSlot, playerId: "2" },
        );
      assert.deepEqual(openSlots(slots, next.positions), []);
    }
  }
});
test("a sample can switch to a standard formation and keep it with twelve real players", () => {
  const sample = openLineup("Football", { formation: "4-4-2" }, []);
  const next = applySquad(
    {
      ...sample,
      formationChosen: true,
      formationName: "4-3-3",
      players: players.slice(0, 12),
    },
    sample,
  );
  assert.equal(next.formationName, "4-3-3");
  assert.equal(next.positions.length, 11);
  assert.deepEqual(
    next.positions.map((p) => p.role),
    [
      "Goalkeeper",
      ...Array(4).fill("Defender"),
      ...Array(3).fill("Midfielder"),
      ...Array(3).fill("Forward"),
    ],
  );
});
test("combined previews keep each side on its own half and reverse the drag transform", () => {
  const { matchupProjection } = deps["./lineup"];
  for (const sport of SPORTS) {
    for (const formation of sport.formations) {
      const team = { sport: sport.name, formationName: formation.name };
      for (const bottom of [true, false]) {
        const { project, invert } = matchupProjection(team, bottom);
        for (const slot of formation.slots) {
          const point = project(slot);
          assert(
            bottom ? point.y > 0.5 : point.y < 0.5,
            sport.name + " " + formation.name,
          );
          const restored = invert(point);
          assert(
            Math.abs(slot.x - restored.x) < 0.0001 &&
              Math.abs(slot.y - restored.y) < 0.0001,
            sport.name + " " + formation.name + " " + slot.role,
          );
        }
      }
    }
  }
});
test("small-sided matches use centered rows and keep edited player IDs on both ends", () => {
  const { matchupProjection, matchupMove } = deps["./lineup"];
  for (const sport of ["Football", "Hockey"]) {
    for (let n = 4; n <= 10; n++) {
      const teams = [0, 1].map((side) => ({
        name: String(side),
        players: Array.from({ length: n }, (_, i) => ({ id: side + "-" + i })),
      }));
      const copies = lineupCopies(
        { kind: "quick", teams, sport },
        { formation: "4-4-2" },
      );
      copies.forEach((team, side) => {
        const bottom = side === 1;
        const { positions } = matchupProjection(team, bottom);
        assert.equal(positions.length, n);
        assert.equal(positions[0].role, "Goalkeeper");
        assert.equal(positions[0].x, 0.5);
        if (n === 6) assert.equal(team.formationName, "2-2-1");
        const from = positions[0],
          to = positions[1];
        const swapped = matchupMove(
          team,
          bottom,
          0,
          to.x - from.x,
          to.y - from.y,
          340,
          530,
        );
        assert.equal(swapped[1].playerId, from.playerId);
        const vacant = {
          ...team,
          positions: team.positions.filter((_, i) => i !== 1),
        };
        const filled = matchupMove(
          vacant,
          bottom,
          0,
          to.x - from.x,
          to.y - from.y,
          340,
          530,
        );
        assert.deepEqual(filled[0], {
          ...team.positions[1],
          playerId: from.playerId,
        });
        const moved = matchupMove(team, bottom, 0, 0.1, 0, 340, 530);
        const displayed = matchupProjection(
          { ...team, positions: moved },
          bottom,
        );
        assert(Math.abs(displayed.positions[0].x - 0.6) < 1e-6);
        assert.equal(displayed.positions[0].playerId, from.playerId);
      });
    }
  }
});
test("combined court previews use one side per team, with excess players benched", () => {
  for (const [sport, count] of [
    ["Basketball", 5],
    ["Volleyball", 6],
    ["Badminton", 2],
  ]) {
    const teams = [0, 1].map((side) => ({
      players: Array.from({ length: 12 }, (_, i) => ({ id: side + "-" + i })),
    }));
    const copies = lineupCopies({ kind: "quick", teams, sport }, {});
    assert(
      copies.every(
        (team) => team.positions.length === count && team.players.length === 12,
      ),
    );
  }
});
test("opposing markers have room for badges and labels on narrow phones", () => {
  const { matchupHeight, matchupProjection } = deps["./lineup"];
  const { smallFormation } = deps["./sports"];
  for (const sport of SPORTS) {
    const small = Array.from({ length: 7 }, (_, i) =>
      smallFormation(sport.name, i + 4),
    ).filter(Boolean);
    for (const f of [...sport.formations, ...small]) {
      const team = {
        sport: sport.name,
        formationName: f.name,
        positions: f.slots,
      };
      const height = matchupHeight([team, team], 292, 640);
      const points = [false, true].flatMap(
        (bottom) => matchupProjection(team, bottom).positions,
      );
      for (const [i, a] of points.entries()) {
        for (const b of points.slice(i + 1))
          assert(
            Math.abs(a.x - b.x) * 292 >= 40 ||
              Math.abs(a.y - b.y) * height >= 54,
            sport.name + " " + f.name,
          );
      }
    }
  }
});
test("role changes swap occupants without changing any field slots", () => {
  const { roleChange } = deps["./lineup"];
  for (const sport of SPORTS)
    for (const f of sport.formations) {
      const positions = f.slots.map((s, i) => ({ ...s, playerId: String(i) }));
      for (const role of new Set(f.slots.map((s) => s.role))) {
        const result = roleChange(f, positions, "0", role);
        const dest = result.positions.find((p) => p.playerId === "0");
        assert.equal(dest.role, role, sport.name);
        assert.deepEqual(
          result.positions.map(({ playerId, ...p }) => p),
          f.slots,
        );
        if (role === positions[0].role)
          assert.equal(result.positions, positions);
        else assert.equal(result.positions[0].playerId, result.swappedId);
        if (["6 v 6", "Drill 12"].includes(f.name)) assert(dest.y < 0.5);
        assert.equal(
          new Set(result.positions.map((p) => p.playerId)).size,
          positions.length,
        );
      }
    }
});
test("an open formation spot takes priority over swapping with a closer teammate", () => {
  const { roleChange } = deps["./lineup"];
  const f = SPORTS[0].formations[0];
  const positions = f.slots
    .map((s, i) => ({ ...s, playerId: String(i) }))
    .slice(0, -1);
  const moved = roleChange(f, positions, "0", "Forward");
  assert.deepEqual(moved.positions[0], { ...f.slots.at(-1), playerId: "0" });
  assert.deepEqual(moved.positions.slice(1), positions.slice(1));
  assert.equal(positions[0].role, "Goalkeeper");
});
test("both sides retain local edits, bench, kits and score through storage and backup", async () => {
  data.clear();
  const { lineupSnapshot } = deps["./lineup"];
  const sport = "Basketball";
  await db.savePreferredSports([sport]);
  const config = prefs.gamePrefs(
    prefs.defaults,
    SPORTS.find((s) => s.name === sport),
  );
  const source = {
    sport,
    kind: "quick",
    teams: generate(players.slice(0, 12), 2, "Balanced"),
  };
  const sides = lineupCopies(source, config);
  sides[1].positions[0].x = 0.31;
  const game = lineupSnapshot(source, sides);
  assert.equal(game.positions.length, 10);
  assert.equal(new Set(game.positions.map((p) => p.playerId)).size, 10);
  const poster = exportDetails(game, { names: false });
  assert.equal(new Set(poster.positions.map((p) => p.kit)).size, 2);
  const event = md.schedule(2, "Match", 10, 2);
  const changes = sides.map((t) => ({
    out: t.positions[0].playerId,
    in: t.players.find((p) => !t.positions.some((x) => x.playerId === p.id)).id,
    at: 10,
  }));
  Object.assign(event.fixtures[0], {
    changes,
    score: [1, 1],
    actions: changes.map((c, side) => ({ side, player: c.in })),
  });
  await db.saveLineup(sport, { ...game, event });
  const [saved] = backup.parseBackup(JSON.stringify(await backup.snapshot()))
    .sports[sport].games;
  assert.deepEqual(
    md.sides(saved).map((t) => t.name),
    sides.map((t) => t.name),
  );
  assert.deepEqual(
    lineupCopies(saved, config).map((t) => t.positions),
    sides.map((t) => t.positions),
  );
  const live = lineupCopies(saved, config, saved.event.fixtures[0]);
  live.forEach((t, i) => {
    assert.equal(t.positions[0].playerId, changes[i].in);
    assert.equal(t.kit, sides[i].kit);
    const single = lineupSnapshot(saved, [t]);
    assert.equal(single.id, undefined);
    assert.deepEqual(lineupCopies(single, config)[0].positions, t.positions);
  });
});
test("sport ratings drive balancing independently and survive backups and Auto resets", async () => {
  data.clear();
  await db.savePreferredSports(["Football", "Basketball"]);
  const { rating } = deps["./match"];
  const player = async (sport) => (await db.getPlayers(sport))[0];
  const ratings = async (sport) => {
    const p = await player(sport);
    return [p.skill, p.attack, p.defense, rating(p)];
  };
  await db.savePlayer("Football", {
    name: "Jordan",
    skill: 5,
    attack: 5,
    defense: 3,
  });
  assert.deepEqual(await ratings("Basketball"), [3, undefined, undefined, 3]);
  await db.savePlayer("Basketball", {
    ...(await player("Basketball")),
    skill: 2,
    attack: 1,
    defense: 5,
  });
  const saved = await backup.snapshot();
  assert.equal(saved.roster[0].skill, undefined);
  await db.savePlayer("Basketball", {
    ...(await player("Basketball")),
    skill: 4,
    attack: undefined,
    defense: undefined,
  });
  assert.deepEqual(await ratings("Basketball"), [4, undefined, undefined, 4]);
  assert.deepEqual(await ratings("Football"), [5, 5, 3, 4.5]);
  await backup.restore(backup.parseBackup(JSON.stringify(saved)));
  assert.deepEqual(await ratings("Basketball"), [2, 1, 5, 2.5]);
  assert.deepEqual(await ratings("Football"), [5, 5, 3, 4.5]);
  saved.roster[0].bySport.Football.attack = 6;
  assert.throws(() => backup.parseBackup(JSON.stringify(saved)));
  data.clear();
});
test("previous shared ratings migrate to existing sport profiles only", async () => {
  data.clear();
  await db.savePreferredSports(["Football"]);
  const legacy = [
    {
      id: "old",
      name: "Lee",
      skill: 5,
      attack: 4,
      defense: 2,
      bySport: {
        Football: { position: "Goalkeeper", availability: "Available" },
      },
    },
  ];
  const file = { ...(await backup.snapshot()), roster: legacy };
  data.set(db.rosterKey, JSON.stringify(legacy));
  const [p] = await db.getPlayers("Football");
  assert.deepEqual([p.skill, p.attack, p.defense], [5, 4, 2]);
  assert.equal((await db.getPlayers("Basketball"))[0].skill, 3);
  assert.deepEqual(
    backup.parseBackup(JSON.stringify(file)).roster,
    await db.getRoster(),
  );
  const both = db.combineRosters(
    Object.fromEntries(
      SPORTS.map(({ name }) => [
        name,
        {
          players: [
            { id: "same", name: "Lee", skill: name === "Football" ? 5 : 2 },
          ],
        },
      ]),
    ),
  );
  assert.equal(both.length, 1);
  assert.equal(both[0].bySport.Basketball.skill, 2);
  assert.equal(both[0].bySport.Football.skill, 5);
  data.clear();
});
test("one shared roster, separate sport positions, attendance and saved games", async () => {
  data.clear();
  await db.savePreferredSports(["Football"]);
  const p = await db.savePlayer("Football", {
    name: "River",
    position: "Goalkeeper",
    availability: "Unavailable",
    skill: 4,
    photo: "data:image/jpeg;base64,AAAA",
  });
  for (const { name } of SPORTS) {
    const [selected] = await db.getPlayers(name);
    assert.equal(selected.id, p.id);
    assert.equal(selected.skill, name === "Football" ? 4 : 3);
    assert.equal(selected.position, name === "Football" ? "Goalkeeper" : "");
    assert.equal(
      selected.availability,
      name === "Football" ? "Unavailable" : "Available",
    );
  }
  await assert.rejects(db.savePlayer("Basketball", { name: " river " }));
  const [basketball] = await db.getPlayers("Basketball");
  await db.savePlayer("Basketball", {
    ...basketball,
    name: "River S",
    position: "Center",
    availability: "Maybe",
  });
  const [football] = await db.getPlayers("Football");
  assert.equal(football.name, "River S");
  assert.equal(football.availability, "Unavailable");
  assert.equal(football.position, "Goalkeeper");
  await db.saveLineup("Football", { players: [football], name: "Past game" });
  const copy = backup.parseBackup(JSON.stringify(await backup.snapshot()));
  assert.equal(backup.countRecords(copy, "players"), 1);
  assert.equal(backup.countRecords(copy, "games"), 1);
  assert.equal(copy.roster[0].bySport.Basketball.position, "Center");
  await db.deletePlayers("Hockey", [p.id]);
  assert.deepEqual(await db.getPlayers("Football"), []);
  assert.equal((await db.getLineups("Football"))[0].players[0].name, "River S");
  assert.deepEqual(await db.getLineups("Basketball"), []);
});
test("old sport rosters and v1 backups migrate without merging namesakes or reappearing after removal", async () => {
  data.clear();
  await db.savePreferredSports(["Basketball"]);
  const old = { ...(await backup.snapshot()), version: 1 };
  delete old.roster;
  data.delete(db.rosterKey);
  for (const { name } of SPORTS) old.sports[name].players = [];
  for (const name of ["Football", "Basketball"]) {
    const list = [db.normalizePlayer({ name: "Lee", id: name })];
    old.sports[name].players = list;
    data.set("teamup:" + name + ":players", JSON.stringify(list));
  }
  const migrated = await db.getPlayers("Volleyball");
  assert.deepEqual(
    migrated.map((p) => p.name),
    ["Lee", "Lee (2)"],
  );
  assert.equal(new Set(migrated.map((p) => p.id)).size, 2);
  const incoming = backup.parseBackup(JSON.stringify(old));
  assert.equal(backup.countRecords(incoming, "players"), 2);
  assert.equal(backup.planRestore(await backup.snapshot(), incoming).added, 0);
  await db.deletePlayers(
    "Football",
    migrated.map((p) => p.id),
  );
  assert.deepEqual(await db.getPlayers("Basketball"), []);
  data.clear();
  data.set("players", JSON.stringify(["Legacy"]));
  assert.equal((await db.getPlayers("Basketball"))[0].name, "Legacy");
  data.clear();
});
