import AsyncStorage from "@react-native-async-storage/async-storage";
import { SPORTS } from "./sports";

export const rosterKey = "teamup:roster";
const keyForPlayers = (sport) => `teamup:${sport}:players`;
const keyForLineups = (sport) => `teamup:${sport}:lineups`;
const preferredSportsKey = "teamup:preferredSports";
const onboardingCompleteKey = "teamup:sportOnboardingComplete";
export const themeKey = "teamup:appearance";

export async function resetTeamUp(eraseGames = false) {
  const keys = [
    themeKey,
    preferredSportsKey,
    onboardingCompleteKey,
    "teamup:options",
  ];
  if (eraseGames) {
    for (const { name } of SPORTS) {
      keys.push(keyForPlayers(name), keyForLineups(name));
    }
    // Prevent the pre-migration football list from repopulating the roster.
    keys.push(
      rosterKey,
      "players",
      "teamup:legacyPlayersMigrated",
      "teamup:restoreJournal",
    );
  }
  await AsyncStorage.multiRemove(keys);
}

export const createId = (prefix = "id") =>
  `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const parseJson = (value, fallback) => {
  try {
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
};

const sanitizeSportNames = (sports) => {
  const validSports = new Set(SPORTS.map((sport) => sport.name));
  return [...new Set((sports || []).filter((sport) => validSports.has(sport)))];
};

export const getSportPreferences = async () => {
  const [storedSports, storedOnboarding] = await Promise.all([
    AsyncStorage.getItem(preferredSportsKey),
    AsyncStorage.getItem(onboardingCompleteKey),
  ]);
  const onboardingComplete = storedOnboarding === "true";
  const preferredSports = sanitizeSportNames(parseJson(storedSports, []));

  return {
    onboardingComplete,
    preferredSports:
      preferredSports.length || !onboardingComplete
        ? preferredSports
        : [SPORTS[0].name],
  };
};

export const savePreferredSports = async (sports) => {
  const preferredSports = sanitizeSportNames(sports);
  await Promise.all([
    AsyncStorage.setItem(preferredSportsKey, JSON.stringify(preferredSports)),
    AsyncStorage.setItem(onboardingCompleteKey, "true"),
  ]);
  return preferredSports;
};

export const normalizePlayer = (player) => {
  if (typeof player === "string") {
    return {
      id: createId("player"),
      name: player,
      jersey: "",
      position: "",
      skill: 3,
      contact: "",
      availability: "Available",
      notes: "",
    };
  }

  return {
    id: player.id || createId("player"),
    guest: !!player.guest,
    ...(player.photo ? { photo: player.photo } : {}),
    ...(player.attack ? { attack: player.attack } : {}),
    ...(player.defense ? { defense: player.defense } : {}),
    name: player.name || "",
    jersey: player.jersey || "",
    position: player.position || "",
    skill: Number(player.skill || 3),
    contact: player.contact || "",
    availability: player.availability || "Available",
    notes: player.notes || "",
  };
};

const sortPlayers = (players) =>
  [...players].sort((a, b) =>
    a.name.toLowerCase().localeCompare(b.name.toLowerCase()),
  );

// Omit Auto ratings so they follow the player's skill in this sport.
function playingProfile({ position, availability, skill, attack, defense }) {
  return {
    position,
    availability,
    skill: skill ?? 3,
    ...(attack && { attack }),
    ...(defense && { defense }),
  };
}

// Older shared rosters had a single rating. Keep it for sports already
// configured for this player, leaving new sports at average skill.
export function migrateRatings(record) {
  const { skill, attack, defense, bySport, ...identity } = record;
  if (skill === undefined && attack === undefined && defense === undefined)
    return record;
  return {
    ...identity,
    bySport: Object.fromEntries(
      Object.entries(bySport).map(([sport, profile]) => [
        sport,
        playingProfile({ skill, attack, defense, ...profile }),
      ]),
    ),
  };
}

function rosterRecord(player, sport, previous) {
  const { position, availability, skill, attack, defense, ...profile } =
    normalizePlayer(player);
  return {
    ...profile,
    bySport: {
      ...previous?.bySport,
      [sport]: playingProfile({
        position,
        availability,
        skill,
        attack,
        defense,
      }),
    },
  };
}

export function combineRosters(sports) {
  const records = new Map(),
    used = new Set();
  for (const { name } of SPORTS) {
    for (const raw of sports[name].players) {
      const p = normalizePlayer(raw);
      const previous = records.get(p.id);
      const record = rosterRecord(p, name, previous);
      if (previous) {
        previous.bySport = record.bySport;
        continue;
      }
      // Names alone cannot establish identity. Keep both IDs and their history.
      let suffix = 2;
      while (used.has(record.name.trim().toLowerCase()))
        record.name = p.name + " (" + suffix++ + ")";
      used.add(record.name.trim().toLowerCase());
      records.set(p.id, record);
    }
  }
  return sortPlayers([...records.values()]);
}

async function readRoster() {
  const raw = await AsyncStorage.getItem(rosterKey);
  if (raw != null) {
    const original = JSON.parse(raw);
    const roster = original.map(migrateRatings);
    if (roster.some((p, i) => p !== original[i]))
      await AsyncStorage.setItem(rosterKey, JSON.stringify(roster));
    return roster;
  }
  await migrateLegacyPlayers("Football");
  const sports = {};
  for (const { name } of SPORTS) {
    const stored = await AsyncStorage.getItem(keyForPlayers(name));
    sports[name] = { players: stored ? JSON.parse(stored) : [] };
  }
  const roster = combineRosters(sports);
  await AsyncStorage.setItem(rosterKey, JSON.stringify(roster));
  // Retire old copies only after the shared roster has been written.
  await AsyncStorage.multiRemove([
    "players",
    ...SPORTS.map((s) => keyForPlayers(s.name)),
  ]);
  return roster;
}

let loadingRoster;
export function getRoster() {
  if (!loadingRoster)
    loadingRoster = readRoster().finally(() => {
      loadingRoster = null;
    });
  return loadingRoster;
}

export const getPlayers = async (sport) =>
  (await getRoster()).map(({ bySport, ...p }) =>
    normalizePlayer({ ...p, ...playingProfile(bySport[sport] || {}) }),
  );

export const savePlayer = async (sport, player) => {
  const players = await getRoster();
  const normalized = normalizePlayer(player);
  if (
    players.some(
      (p) =>
        p.id !== normalized.id &&
        p.name.trim().toLowerCase() === normalized.name.trim().toLowerCase(),
    )
  )
    throw new Error(
      "A player with this name is already in your shared roster.",
    );
  const existing = players.find((p) => p.id === normalized.id);
  const record = rosterRecord(normalized, sport, existing);
  const nextPlayers = players.filter((p) => p.id !== normalized.id);
  nextPlayers.push(record);
  await AsyncStorage.setItem(
    rosterKey,
    JSON.stringify(sortPlayers(nextPlayers)),
  );
  return normalized;
};

export const deletePlayers = async (sport, playerIds) => {
  const ids = new Set(playerIds);
  const remaining = (await getRoster()).filter((p) => !ids.has(p.id));
  await AsyncStorage.setItem(rosterKey, JSON.stringify(remaining));
  // Saved matches own their player and position snapshots.
  return getPlayers(sport);
};

export const getLineups = async (sport) => {
  const storedLineups = await AsyncStorage.getItem(keyForLineups(sport));
  const lineups = parseJson(storedLineups, []).map((lineup) => ({
    id: lineup.id || createId("lineup"),
    sport: lineup.sport || sport,
    kind: lineup.kind || "field",
    event: lineup.event || null,
    rotate: !!lineup.rotate,
    mode: lineup.mode || "Balanced",
    name: lineup.name || `${sport} lineup`,
    formationName: lineup.formationName || "",
    ...(lineup.kit && { kit: lineup.kit }),
    players: (lineup.players || []).map(normalizePlayer),
    positions: lineup.positions || [],
    teams: lineup.teams || [],
    opponent: lineup.opponent || "",
    venue: lineup.venue || "",
    matchDate: lineup.matchDate || "",
    createdAt: lineup.createdAt || new Date().toISOString(),
    updatedAt: lineup.updatedAt || new Date().toISOString(),
  }));

  return lineups.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
};

// Keep thumbnails in the roster only, avoiding repeated image data in game history.
const snapshotPlayer = ({ photo, ...p }) => normalizePlayer(p);
// Compare the same fields we persist, excluding identity and timestamps.
export function lineupContent(sport, lineup) {
  return {
    event: lineup.event || null,
    rotate: !!lineup.rotate,
    sport,
    kind: lineup.kind || "field",
    mode: lineup.mode || "Balanced",
    name: lineup.name?.trim() || `${sport} lineup`,
    formationName: lineup.formationName || "",
    ...(lineup.kit && { kit: lineup.kit }),
    players: (lineup.players || []).map(snapshotPlayer),
    positions: lineup.positions || [],
    teams: (lineup.teams || []).map((t) => ({
      ...t,
      players: t.players.map(snapshotPlayer),
    })),
    opponent: lineup.opponent || "",
    venue: lineup.venue || "",
    matchDate: lineup.matchDate || "",
  };
}

export const saveLineup = async (sport, lineup) => {
  const lineups = await getLineups(sport);
  const now = new Date().toISOString();
  const normalized = {
    ...lineupContent(sport, lineup),
    id: lineup.id || createId("lineup"),
    createdAt: lineup.createdAt || now,
    updatedAt: now,
  };

  const nextLineups = lineups.some((existing) => existing.id === normalized.id)
    ? lineups.map((existing) =>
        existing.id === normalized.id ? normalized : existing,
      )
    : [normalized, ...lineups];

  await AsyncStorage.setItem(keyForLineups(sport), JSON.stringify(nextLineups));
  return normalized;
};

export const deleteLineup = async (sport, lineupId) => {
  const lineups = await getLineups(sport);
  const nextLineups = lineups.filter((lineup) => lineup.id !== lineupId);
  await AsyncStorage.setItem(keyForLineups(sport), JSON.stringify(nextLineups));
  return nextLineups;
};

export const duplicateLineup = async (sport, lineupId) => {
  const lineups = await getLineups(sport);
  const lineup = lineups.find((item) => item.id === lineupId);
  if (!lineup) return null;

  return saveLineup(sport, {
    ...lineup,
    event: null,
    id: createId("lineup"),
    name: `${lineup.name} Copy`,
    createdAt: new Date().toISOString(),
  });
};

export const getSportStats = async (sport) => {
  const [players, lineups] = await Promise.all([
    getPlayers(sport),
    getLineups(sport),
  ]);
  return { sport, playerCount: players.length, lineupCount: lineups.length };
};

const migrateLegacyPlayers = async (sport) => {
  if (sport !== "Football") return;

  const migratedFlag = await AsyncStorage.getItem(
    "teamup:legacyPlayersMigrated",
  );
  if (migratedFlag) return;

  const existingSportPlayers = await AsyncStorage.getItem(keyForPlayers(sport));
  if (existingSportPlayers) {
    await AsyncStorage.setItem("teamup:legacyPlayersMigrated", "true");
    return;
  }

  const legacyPlayers = parseJson(await AsyncStorage.getItem("players"), []);
  if (Array.isArray(legacyPlayers) && legacyPlayers.length) {
    const normalized = sortPlayers(legacyPlayers.map(normalizePlayer));
    await AsyncStorage.setItem(
      keyForPlayers(sport),
      JSON.stringify(normalized),
    );
  }

  await AsyncStorage.setItem("teamup:legacyPlayersMigrated", "true");
};
