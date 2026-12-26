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
load("teamGenerator");
const { generate, complete, transfer, arrange, gameText } = load("match");
const db = load("storage");
const prefs = load("preferences");
const backup = load("backup");
const { exportDetails } = load("exportDetails");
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
  incoming.sports.Football.players[0].jersey = "7";
  const first = backup.planRestore(device, incoming);
  assert.equal(first.result.sports.Football.players[0].jersey, "12");
  const picked = backup.planRestore(device, incoming, false, {
    [first.conflicts[0].id]: true,
  });
  assert.equal(
    picked.result.sports.Football.players[0].contact,
    "secret@email",
  );
  assert.equal(picked.result.sports.Football.players[0].jersey, "7");
  const before = new Map(data);
  const store = deps["@react-native-async-storage/async-storage"];
  let interrupt = true;
  store.multiGet = async (keys) => keys.map((k) => [k, data.get(k) ?? null]);
  store.multiSet = async (pairs) => {
    for (const [key, value] of pairs) {
      data.set(key, value);
      if (interrupt && key === "teamup:Football:players") {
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
  for (const { name } of SPORTS) {
    const p = await db.savePlayer(name, { name: "Alex" });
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
