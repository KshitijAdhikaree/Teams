import AsyncStorage from "@react-native-async-storage/async-storage";
import { SPORTS } from "./sports";
import {
  getPlayers,
  getLineups,
  getSportPreferences,
  themeKey,
} from "./storage";
import { optionsKey, defaults, validateOptions } from "./preferences";

const journal = "teamup:restoreJournal";
const names = SPORTS.map((s) => s.name);
export const groups = ["players", "games"];
const copy = (x) => JSON.parse(JSON.stringify(x));
export function equalData(a, b) {
  if (a === b) return true;
  if (
    !a ||
    !b ||
    typeof a !== "object" ||
    typeof b !== "object" ||
    Array.isArray(a) !== Array.isArray(b)
  )
    return false;
  const keys = Object.keys(a);
  return (
    keys.length === Object.keys(b).length &&
    keys.every(
      (k) =>
        Object.prototype.hasOwnProperty.call(b, k) && equalData(a[k], b[k]),
    )
  );
}
const canonical = (s) => s.trim().toLowerCase();
const key = (name, group) =>
  "teamup:" + name + ":" + (group === "games" ? "lineups" : "players");
export function countRecords(snapshot, group) {
  return names.reduce(
    (total, name) => total + snapshot.sports[name][group].length,
    0,
  );
}
export async function snapshot() {
  const sports = {};
  for (const name of names)
    sports[name] = {
      players: await getPlayers(name),
      games: await getLineups(name),
    };
  const { preferredSports } = await getSportPreferences();
  return {
    type: "TeamUp",
    version: 1,
    created: new Date().toISOString(),
    contacts: true,
    notes: true,
    theme: (await AsyncStorage.getItem(themeKey)) || "System",
    preferredSports,
    options:
      JSON.parse((await AsyncStorage.getItem(optionsKey)) || "null") ||
      defaults,
    sports,
  };
}
export function redact(data, contacts, notes) {
  return JSON.parse(
    JSON.stringify({ ...data, contacts, notes }, (k, v) =>
      (k === "contact" && !contacts) ||
      (k === "notes" && typeof v !== "boolean" && !notes)
        ? undefined
        : v,
    ),
  );
}

function requireValid(ok) {
  if (!ok)
    throw Error(
      "Invalid or unsupported TeamUp backup. Choose a complete version 1 file.",
    );
}
const string = (x) => typeof x === "string" && x.trim().length > 0;
const unique = (list, get) => new Set(list.map(get)).size === list.length;
function players(list) {
  requireValid(
    Array.isArray(list) &&
      list.every(
        (p) =>
          p &&
          string(p.id) &&
          string(p.name) &&
          ["contact", "notes", "availability", "jersey", "position"].every(
            (k) => p[k] === undefined || typeof p[k] === "string",
          ) &&
          (p.skill === undefined || [1, 2, 3, 4, 5].includes(p.skill)) &&
          (p.guest === undefined || typeof p.guest === "boolean"),
      ) &&
      unique(list, (p) => p.id),
  );
}
export function parseBackup(raw) {
  try {
    const x = JSON.parse(raw);
    requireValid(
      x.type === "TeamUp" &&
        x.version === 1 &&
        typeof x.contacts === "boolean" &&
        typeof x.notes === "boolean" &&
        ["Light", "Dark", "System"].includes(x.theme) &&
        Array.isArray(x.preferredSports) &&
        x.preferredSports.length &&
        x.preferredSports.every((n) => names.includes(n)) &&
        validateOptions(x.options, SPORTS) &&
        Object.keys(x.sports).length === names.length,
    );
    for (const name of names) {
      const group = x.sports[name];
      players(group.players);
      requireValid(
        unique(group.players, (p) => canonical(p.name)) &&
          Array.isArray(group.games) &&
          unique(group.games, (g) => g.id),
      );
      for (const g of group.games) {
        requireValid(
          g.sport === name &&
            string(g.name) &&
            string(g.id) &&
            ["quick", "field"].includes(g.kind) &&
            [
              "formationName",
              "matchDate",
              "venue",
              "opponent",
              "createdAt",
              "updatedAt",
            ].every((k) => typeof g[k] === "string") &&
            ["Random", "Balanced", "Manual"].includes(g.mode) &&
            Array.isArray(g.positions) &&
            Array.isArray(g.teams),
        );
        players(g.players);
        const ids = new Set(g.players.map((p) => p.id));
        requireValid(
          g.positions.every(
            (p) =>
              ids.has(p.playerId) &&
              [p.x, p.y].every((n) => Number.isFinite(n) && n >= 0 && n <= 1),
          ) && unique(g.positions, (p) => p.playerId),
        );
        for (const t of g.teams) {
          requireValid(string(t.name) && string(t.id));
          players(t.players);
        }
        if (g.kind === "quick") {
          const assigned = g.teams.flatMap((t) => t.players);
          requireValid(
            g.teams.length >= 2 &&
              g.teams.length <= 6 &&
              assigned.length === ids.size &&
              unique(assigned, (p) => p.id) &&
              assigned.every((p) => ids.has(p.id)),
          );
        }
      }
    }
    return redact(x, x.contacts, x.notes);
  } catch {
    requireValid(false);
  }
}

// Match private fields by player ID, including team lists inside a historical game.
function preserve(record, previous, source) {
  const candidates = new Map();
  function visit(x, save) {
    if (!x || typeof x !== "object") return;
    if (x.id && x.name && !x.players) {
      if (save) candidates.set(x.id, x);
      else
        for (const field of ["contact", "notes"]) {
          if (!source[field === "contact" ? "contacts" : "notes"])
            x[field] = candidates.get(x.id)?.[field] || "";
        }
    }
    Object.values(x).forEach((v) => visit(v, save));
  }
  visit(previous, true);
  visit(record, false);
  return record;
}

export function planRestore(device, source, replace = false, choices = {}) {
  const result = copy(replace ? source : device);
  const conflicts = [];
  let added = 0,
    matched = 0,
    removed = 0;
  for (const name of names) {
    for (const group of groups) {
      const target = result.sports[name][group];
      const existing = device.sports[name][group];
      const incoming = source.sports[name][group];
      if (replace)
        removed += existing.filter(
          (x) => !incoming.some((y) => x.id === y.id),
        ).length;
      for (const item of incoming) {
        const index = existing.findIndex((x) => x.id === item.id);
        const current = existing[index];
        if (current) matched++;
        else added++;
        if (replace) continue;
        const candidate = preserve(copy(item), current, source);
        const id = JSON.stringify([name, group, item.id]);
        if (current) {
          if (equalData(current, candidate)) continue;
          conflicts.push({ id, name, group, current, candidate });
          if (choices[id]) target[index] = candidate;
        } else target.push(candidate);
      }
      // Name collisions must not silently join unrelated players or break saved references.
      if (!replace && group === "players") {
        const used = new Set();
        for (const p of target) {
          const original = p.name;
          let i = 2;
          while (used.has(canonical(p.name)))
            p.name = original + " (" + i++ + ")";
          if (p.name !== original)
            conflicts.push({ rename: true, name, original, renamed: p.name });
          used.add(canonical(p.name));
        }
      }
    }
  }
  return { result, conflicts, added, matched, removed };
}

function entries(data) {
  const pairs = [
    [themeKey, data.theme],
    [optionsKey, JSON.stringify(data.options)],
    ["teamup:preferredSports", JSON.stringify(data.preferredSports)],
    ["teamup:sportOnboardingComplete", "true"],
    ["teamup:legacyPlayersMigrated", "true"],
  ];
  for (const name of names)
    for (const group of groups)
      pairs.push([key(name, group), JSON.stringify(data.sports[name][group])]);
  return pairs;
}
export async function recover() {
  const raw = await AsyncStorage.getItem(journal);
  if (!raw) return;
  const original = JSON.parse(raw);
  await AsyncStorage.multiSet(original.filter(([, v]) => v !== null));
  await AsyncStorage.multiRemove(
    original.filter(([, v]) => v === null).map(([k]) => k),
  );
  await AsyncStorage.removeItem(journal);
}
export async function restore(data) {
  const pairs = entries(data);
  await recover();
  const before = await AsyncStorage.multiGet([
    ...pairs.map(([k]) => k),
    "players",
  ]);
  await AsyncStorage.setItem(journal, JSON.stringify(before));
  try {
    await AsyncStorage.multiSet(pairs);
    await AsyncStorage.removeItem("players");
    await AsyncStorage.removeItem(journal);
  } catch (e) {
    await recover();
    throw e;
  }
}
