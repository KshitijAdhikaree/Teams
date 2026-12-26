import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Image,
  ScrollView,
  BackHandler,
  KeyboardAvoidingView,
  Platform,
  useColorScheme,
  useWindowDimensions,
  ActivityIndicator,
  Animated,
  AccessibilityInfo,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { UI, Icon, T, Row, Tap, palette } from "./components/Kit";
import { getSportMeta } from "./utils/sports";
import * as db from "./utils/storage";
import { openLineup } from "./utils/lineup";
import WelcomeSports from "./screens/WelcomeSports";
import { FlyingCard } from "./screens/SportCarousel";
import { Attendance, EventSetup } from "./screens/HomeTools";
import TeamUpBrand from "./components/TeamUpBrand";
import Dashboard, { Games } from "./screens/Dashboard";
import Players from "./screens/Players";
import Builder from "./screens/Builder";
import Settings from "./screens/Settings";
import { defaults, gamePrefs, optionsKey } from "./utils/preferences";
import { recover } from "./utils/backup";

import { sportTheme } from "./utils/sportTheme";
import BottomNav from "./components/BottomNav";

const themeKey = db.themeKey;
export default function App() {
  return (
    <SafeAreaProvider>
      <Shell />
    </SafeAreaProvider>
  );
}
function Shell() {
  const [options, setOptions] = useState(defaults);
  const [section, setSection] = useState("");
  function changeOptions(patch) {
    const next = { ...options, ...patch };
    return run(async () => {
      await AsyncStorage.setItem(optionsKey, JSON.stringify(next));
      setOptions(next);
    });
  }
  const scheme = useColorScheme(),
    { width } = useWindowDimensions();
  const [appearance, setAppearance] = useState("System"),
    [sport, setSport] = useState("Football"),
    [page, setPage] = useState("Loading");
  const [roster, setRoster] = useState([]),
    [games, setGames] = useState([]),
    [prefs, setPrefs] = useState([]),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const [drafts, setDrafts] = useState({}),
    [kind, setKind] = useState("quick");
  const [toolSeed, setToolSeed] = useState(null);
  const [homeHeight, setHomeHeight] = useState(0);
  const [deckOpen, setDeckOpen] = useState(false);
  const collapseDeck = useRef(null);
  const [flight, setFlight] = useState(null);
  const scroll = useRef(null),
    scrollY = useRef(0),
    lock = useRef(false);
  const fade = useRef(new Animated.Value(1)).current,
    [reduceMotion, setReduceMotion] = useState(true);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
    const subscription = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      setReduceMotion,
    );
    return () => subscription.remove();
  }, []);
  useEffect(() => {
    if (reduceMotion) return;
    fade.setValue(0.65);
    Animated.timing(fade, {
      toValue: 1,
      duration: 150,
      useNativeDriver: Platform.OS !== "web",
    }).start();
  }, [page]);
  const c = palette(
      appearance === "System" ? scheme === "dark" : appearance === "Dark",
    ),
    meta = getSportMeta(sport);
  const motionOff = reduceMotion;
  const transition = page === "Home" && !motionOff ? flight : null;
  const matchGame = options.matchGameAccent !== false;
  const outgoingTheme =
    transition && matchGame && sportTheme(transition.item.name, c.dark);
  // Preview the next palette without changing the deck index or loading its roster.
  const revealingSport =
    transition && !transition.dragging && busy ? transition.next : null;
  Object.assign(c, sportTheme(transition?.next || sport, c.dark, matchGame));
  const key = sport + ":" + kind,
    game = drafts[key];
  function update(patch) {
    setDrafts((all) => ({ ...all, [key]: { ...all[key], ...patch } }));
  }
  const trail = useRef([]);
  const backActions = useRef(new Set());
  const [savedTab, setSavedTab] = useState("All");
  const [playerTitle, setPlayerTitle] = useState("");
  function go(next, returning = false) {
    if (next !== page) setPlayerTitle("");
    if (!returning && next !== page) {
      if (["Welcome", "Home", "Saved", "Settings"].includes(next)) {
        trail.current = [];
        if (next === "Saved") setSavedTab("All");
      } else {
        trail.current.push({ page, y: scrollY.current });
      }
    }
    if (next !== "Home") {
      setDeckOpen(false);
      setFlight(null);
    }
    setError("");
    setSection("");
    if (
      page === "Build" &&
      next !== "Build" &&
      (game?.event || kind === "savedGame")
    )
      setDrafts((all) => ({ ...all, [key]: null }));
    setPage(next);
    scroll.current?.scrollTo({ y: 0, animated: false });
  }
  async function run(action) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (e) {
      setError(e.message || "Please try again.");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  async function refresh(name = sport, preferredSports) {
    const [players, saves] = await Promise.all([
      db.getPlayers(name),
      db.getLineups(name),
    ]);
    if (preferredSports) {
      await db.savePreferredSports(preferredSports);
      setPrefs(preferredSports);
    }
    setRoster(players);
    setGames(saves);
    setSport(name);
    return players;
  }
  async function reload(restored = false) {
    await recover();
    const [settings, theme, raw] = await Promise.all([
      db.getSportPreferences(),
      AsyncStorage.getItem(themeKey),
      AsyncStorage.getItem(optionsKey),
    ]);
    const next = raw ? JSON.parse(raw) : defaults;
    setOptions(next);
    setAppearance(theme || "System");
    setPrefs(settings.preferredSports);
    if (restored) setDrafts({});
    // Each sport selection moves it to the front of the saved history.
    if (settings.onboardingComplete) await refresh(settings.preferredSports[0]);
    go(settings.onboardingComplete ? "Home" : "Welcome");
  }
  function boot() {
    run(async () => {
      await reload();
    });
  }
  useEffect(() => {
    boot();
  }, []);
  function choose(name, favoriteOrder) {
    return run(async () => {
      const sports =
        page === "Welcome" && favoriteOrder
          ? favoriteOrder
          : [name, ...prefs.filter((x) => x !== name)];
      if (favoriteOrder || page === "Welcome") {
        const next = {
          ...options,
          ...(favoriteOrder && { customFavoriteOrder: true }),
          favorites: [
            ...new Set([...(favoriteOrder || options.favorites), name]),
          ],
        };
        await AsyncStorage.setItem(optionsKey, JSON.stringify(next));
        setOptions(next);
      }
      await refresh(name, sports);
      if (page === "Welcome") go("Home");
    });
  }
  function reset(eraseGames) {
    run(async () => {
      await db.resetTeamUp(eraseGames);
      setAppearance("System");
      setOptions(defaults);
      setPrefs([]);
      setSport("Football");
      setRoster([]);
      setGames([]);
      if (eraseGames) setDrafts({});
      go("Welcome");
    });
  }
  function showField() {
    const id = sport + ":field";
    const next = openLineup(
      sport,
      gamePrefs(options, meta),
      roster,
      drafts[id],
    );
    setDrafts((all) => ({ ...all, [id]: { ...next, fromPicker: false } }));
    setKind("field");
    go("Build");
  }
  function openTool(tool, seed = null) {
    setToolSeed(seed);
    go(tool);
  }
  function start(type, source, replay = false, players) {
    if (
      source?.kind === "quick" &&
      !source.players.length &&
      (replay || !source.event)
    )
      return openTool(
        source.teams.length > 2 ? "Tournament" : "Scoreboard",
        source,
      );
    if (type === "field" && !source && !players) return showField();
    // Standalone events must not replace unfinished teams or lineups.
    const slot = source
      ? source.event && !replay
        ? "matchday"
        : "savedGame"
      : type;
    const id = sport + ":" + slot;
    const config = gamePrefs(options, meta);
    const draft = source
      ? {
          ...source,
          count: source.teams.length || 2,
          ...(replay
            ? {
                id: undefined,
                createdAt: undefined,
                name: source.name + " rematch",
                event: null,
              }
            : {}),
          stage: "board",
        }
      : {
          kind: type,
          sport,
          name: "",
          mode: config.mode,
          players: players || [],
          teams: [],
          positions: [],
          count: config.count,
          formationName: config.formation,
          stage: "pick",
        };
    if (source || players || !drafts[id] || drafts[id]?.event)
      setDrafts((all) => ({ ...all, [id]: draft }));
    setKind(slot);
    go("Build");
  }
  function returnToOrigin() {
    const origin = trail.current.pop();
    go(origin?.page || "Home", true);
    if (origin?.y)
      requestAnimationFrame(() =>
        scroll.current?.scrollTo({ y: origin.y, animated: false }),
      );
  }
  function close(destination) {
    setDrafts((all) => ({ ...all, [key]: null }));
    if (destination === "Saved") {
      if (
        trail.current.at(-1)?.page === "Saved" &&
        ["All", game.kind === "field" ? "Lineups" : "Teams"].includes(savedTab)
      )
        returnToOrigin();
      else go("Saved");
    } else returnToOrigin();
  }
  function back() {
    if (busy) return;
    const nested = [...backActions.current].sort(
      (a, b) => b.priority - a.priority,
    )[0];
    if (nested) return nested.run();
    if (page === "Settings" && section) openSection("");
    else if (page === "Build" && game.event) close();
    else if (page === "Build" && game.stage === "board" && game.fromPicker) {
      update({ stage: "pick", fromPicker: false });
      scroll.current?.scrollTo({ y: 0 });
    } else returnToOrigin();
  }
  const latestBack = useRef(back);
  latestBack.current = back;
  useEffect(() => {
    if (Platform.OS !== "web") return;
    const history = window.history;
    const inside = !["Home", "Welcome", "Loading"].includes(page);
    if (inside && !history.state?.teamUp)
      history.pushState({ teamUp: true }, "");
    if (!inside && history.state?.teamUp) history.back();
    const pop = () => {
      if (!inside || history.state?.teamUp) return;
      history.pushState({ teamUp: true }, "");
      latestBack.current();
    };
    window.addEventListener("popstate", pop);
    return () => window.removeEventListener("popstate", pop);
  }, [page]);
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (["Welcome", "Home", "Loading"].includes(page)) return false;
      latestBack.current();
      return true;
    });
    return () => sub.remove();
  }, [page, game, section]);
  const settingsOffset = useRef(0);
  function openSection(name) {
    if (name && !section) settingsOffset.current = scrollY.current;
    setSection(name);
    requestAnimationFrame(() =>
      scroll.current?.scrollTo({
        y: name ? 0 : settingsOffset.current,
        animated: false,
      }),
    );
  }
  const welcome = page === "Welcome";
  const eventSetup = page === "Scoreboard" || page === "Tournament";
  const settingsPage = page === "Settings";
  const compactPage =
    eventSetup || (settingsPage && !!section) || page === "Attendance" || page === "Roster";
  const setupTitle =
    playerTitle ||
    (settingsPage
      ? section
      : eventSetup
        ? page
        : page === "Attendance"
          ? "Who’s Playing?"
          : page === "Roster"
            ? "Manage roster"
            : page === "Build" && game && !game.event
              ? game.kind === "quick"
                ? "Quick Teams"
                : "Lineup Manager"
              : null);

  const value = {
    options,
    changeOptions,
    config: gamePrefs(options, meta),
    section,
    openSection,
    reload,
    appearance,
    setFlight,
    draggingCard: flight?.dragging ? flight.item.name : null,
    deckOpen,
    setDeckOpen,
    collapseDeck,
    motionOff,
    revealingSport,
    accentFade: outgoingTheme && {
      colors: outgoingTheme.accent,
      wordmark: outgoingTheme.wordmark,
      opacity: transition.fade,
    },
    changeTheme: (x) =>
      run(async () => {
        await AsyncStorage.setItem(themeKey, x);
        setAppearance(x);
      }),
    sport,
    meta,
    c,
    roster,
    games,
    refresh,
    run,
    busy,
    error,
    go,
    openTool,
    back,
    backActions,
    savedTab,
    setSavedTab,
    start,
    close,
    game,
    update,
    drafts,
    scroll,
    scrollY,
    wide: width >= 680,
    fail: setError,
  };
  if (page === "Loading" && !error) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: "#101815",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <StatusBar style="light" />
        <Image
          source={require("./assets/teamup-header.png")}
          style={{ width: 240, height: 240 }}
          resizeMode="contain"
          accessibilityLabel="TeamUp"
        />
      </View>
    );
  }
  return (
    <UI.Provider value={value}>
      <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
        <StatusBar style={c.dark ? "light" : "dark"} />
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={{ flex: 1 }}
        >
          <Animated.View
            style={{
              opacity: fade,
              flex: 1,
              width: "100%",
              maxWidth: 1024,
              alignSelf: "center",
            }}
          >
            {welcome ||
            page === "Saved" ||
            (settingsPage && !section) ||
            (page === "Build" && game?.stage === "board") ? null : deckOpen ? (
              <Row
                style={{
                  paddingHorizontal: 18,
                  height: 56,
                  justifyContent: "space-between",
                }}
              >
                <T bold size={22}>
                  Favorites
                </T>
                <Tap
                  accessibilityLabel="Collapse sports"
                  onPress={() => collapseDeck.current?.()}
                  style={{ width: 44, alignItems: "center" }}
                >
                  <Icon name="chevron-up" size={30} color={c.green} />
                </Tap>
              </Row>
            ) : (
              <Row
                style={{
                  paddingHorizontal: 18,
                  paddingVertical: compactPage || page === "Build" ? 10 : 8,
                  justifyContent:
                    compactPage || page === "Build" ? "flex-start" : "center",
                }}
              >
                {compactPage || page === "Build" ? (
                  <Tap
                    accessibilityLabel={
                      settingsPage ? "Back to settings" : "Back"
                    }
                    onPress={back}
                    style={{ width: 44 }}
                  >
                    <Icon name="arrow-left" color={c.ink} />
                  </Tap>
                ) : (
                  <TeamUpBrand />
                )}
                {setupTitle && (
                  <T bold size={20}>
                    {setupTitle}
                  </T>
                )}
                {busy && (
                  <ActivityIndicator
                    color={c.green}
                    style={{ position: "absolute", right: 18 }}
                  />
                )}
              </Row>
            )}
            {error ? (
              <Tap
                onPress={() => (page === "Loading" ? boot() : setError(""))}
                style={{ padding: 12, backgroundColor: c.card }}
              >
                <T color={c.red}>
                  {error} · {page === "Loading" ? "Retry" : "Dismiss"}
                </T>
              </Tap>
            ) : null}
            {welcome ? (
              <WelcomeSports choose={choose} />
            ) : page === "Build" ? (
              <Builder
                key={key}
                editingPlayer={playerTitle}
                setEditingPlayer={setPlayerTitle}
              />
            ) : (
              <ScrollView
                ref={scroll}
                onLayout={({ nativeEvent }) => {
                  if (page === "Home" && !deckOpen)
                    setHomeHeight(nativeEvent.layout.height);
                }}
                bounces={page !== "Home" || deckOpen}
                scrollEventThrottle={16}
                onScroll={(event) => {
                  scrollY.current = event.nativeEvent.contentOffset.y;
                }}
                showsVerticalScrollIndicator={false}
                showsHorizontalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{
                  paddingHorizontal: width >= 680 ? 24 : 16,
                  paddingTop: compactPage
                    ? 2
                    : page === "Home" && !deckOpen
                      ? 4
                      : 12,
                  paddingBottom: page === "Home" ? 12 : 40,
                  gap: compactPage ? 12 : page === "Home" ? 0 : 18,
                }}
              >
                {page === "Home" && (
                  <Dashboard choose={choose} viewport={homeHeight} />
                )}
                {page === "Attendance" && <Attendance />}
                {eventSetup && (
                  <EventSetup
                    key={page}
                    tournament={page === "Tournament"}
                    seed={toolSeed}
                  />
                )}
                {page === "Roster" && (
                  <Players onEditingChange={setPlayerTitle} />
                )}
                {page === "Saved" && <Games />}
                {page === "Settings" && (
                  <Settings reset={reset} error={error} />
                )}
              </ScrollView>
            )}
          </Animated.View>
        </KeyboardAvoidingView>
        {!deckOpen && !welcome && page !== "Loading" && (
          <BottomNav page={trail.current[0]?.page || page} />
        )}
      </SafeAreaView>
      {page === "Home" && flight && (flight.dragging || !value.motionOff) && (
        <FlyingCard key={flight.id} flight={flight} />
      )}
    </UI.Provider>
  );
}
