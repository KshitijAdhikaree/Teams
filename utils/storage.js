import AsyncStorage from "@react-native-async-storage/async-storage";
import { SPORTS } from "./sports";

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

export const getPlayers = async (sport) => {
  await migrateLegacyPlayers(sport);
  const storedPlayers = await AsyncStorage.getItem(keyForPlayers(sport));
  const players = parseJson(storedPlayers, []).map(normalizePlayer);
  const sortedPlayers = sortPlayers(players);
  if (storedPlayers && parseJson(storedPlayers, []).some((p) => !p.id)) {
    await AsyncStorage.setItem(
      keyForPlayers(sport),
      JSON.stringify(sortedPlayers),
    );
  }
  return sortedPlayers;
};

export const savePlayer = async (sport, player) => {
  const players = await getPlayers(sport);
  const normalized = normalizePlayer(player);
  const duplicate = players.find(
    (existing) =>
      existing.id !== normalized.id &&
      existing.name.trim().toLowerCase() ===
        normalized.name.trim().toLowerCase(),
  );

  if (duplicate) {
    throw new Error("A player with this name already exists for this sport.");
  }

  const nextPlayers = players.some((existing) => existing.id === normalized.id)
    ? players.map((existing) =>
        existing.id === normalized.id ? normalized : existing,
      )
    : [...players, normalized];

  const sortedPlayers = sortPlayers(nextPlayers);
  await AsyncStorage.setItem(
    keyForPlayers(sport),
    JSON.stringify(sortedPlayers),
  );
  return normalized;
};

export const deletePlayers = async (sport, playerIds) => {
  const players = await getPlayers(sport);
  const ids = new Set(playerIds);
  const nextPlayers = players.filter((player) => !ids.has(player.id));
  await AsyncStorage.setItem(keyForPlayers(sport), JSON.stringify(nextPlayers));

  // Saved matches own their player and position snapshots.
  return nextPlayers;
};

export const getLineups = async (sport) => {
  const storedLineups = await AsyncStorage.getItem(keyForLineups(sport));
  const lineups = parseJson(storedLineups, []).map((lineup) => ({
    id: lineup.id || createId("lineup"),
    sport: lineup.sport || sport,
    kind: lineup.kind || "field",
    mode: lineup.mode || "Balanced",
    name: lineup.name || `${sport} lineup`,
    formationName: lineup.formationName || "",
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

export const saveLineup = async (sport, lineup) => {
  const lineups = await getLineups(sport);
  const now = new Date().toISOString();
  const normalized = {
    id: lineup.id || createId("lineup"),
    sport,
    kind: lineup.kind || "field",
    mode: lineup.mode || "Balanced",
    name: lineup.name?.trim() || `${sport} lineup`,
    formationName: lineup.formationName || "",
    players: (lineup.players || []).map(normalizePlayer),
    positions: lineup.positions || [],
    teams: lineup.teams || [],
    opponent: lineup.opponent || "",
    venue: lineup.venue || "",
    matchDate: lineup.matchDate || "",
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
