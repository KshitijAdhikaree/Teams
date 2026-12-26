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
import { UI, Icon, T, Row, Tap, Btn, palette, useUI } from "./components/Kit";
import { SPORTS, getSportMeta } from "./utils/sports";
import * as db from "./utils/storage";
import Dashboard, { Games } from "./screens/Dashboard";
import Players from "./screens/Players";
import Builder from "./screens/Builder";
import Settings from "./screens/Settings";
import { defaults, gamePrefs, optionsKey } from "./utils/preferences";
import { recover } from "./utils/backup";

const tabs = {
  Home: "home-variant",
  Roster: "account-group",
  Saved: "bookmark",
  Settings: "cog",
};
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
    [kind, setKind] = useState("quick"),
    [returnTo, setReturn] = useState("Home");
  const scroll = useRef(null),
    lock = useRef(false);
  const fade = useRef(new Animated.Value(1)).current,
    reduceMotion = useRef(true);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then((value) => {
      reduceMotion.current = value;
    });
    const subscription = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      (value) => {
        reduceMotion.current = value;
      },
    );
    return () => subscription.remove();
  }, []);
  useEffect(() => {
    if (reduceMotion.current || options.reduce) return;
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
  const key = sport + ":" + kind,
    game = drafts[key];
  function update(patch) {
    setDrafts((all) => ({ ...all, [key]: { ...all[key], ...patch } }));
  }
  function go(next) {
    setError("");
    if (next !== "Sports" && !(page === "Sports" && next === "Settings"))
      setSection("");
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
  async function refresh(name = sport) {
    const [players, saves] = await Promise.all([
      db.getPlayers(name),
      db.getLineups(name),
    ]);
    setRoster(players);
    setGames(saves);
    setSport(name);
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
    if (settings.onboardingComplete)
      await refresh(
        next.startup === "Last used"
          ? settings.preferredSports[0]
          : next.startup,
      );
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
  function choose(name) {
    run(async () => {
      const sports = [name, ...prefs.filter((x) => x !== name)];
      await db.savePreferredSports(sports);
      await refresh(name);
      setPrefs(sports);
      go(page === "Sports" && returnTo === "Settings" ? "Settings" : "Home");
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
  function start(type, source, replay = false, players) {
    const id = sport + ":" + type;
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
    if (source || players || !drafts[id])
      setDrafts((all) => ({ ...all, [id]: draft }));
    setKind(type);
    go("Build");
  }
  function close() {
    setDrafts((all) => ({ ...all, [key]: null }));
    go("Home");
  }
  function back() {
    if (page === "Settings" && section) openSection("");
    else if (page === "Sports") go(returnTo);
    else if (page === "Build" && game.stage === "board") {
      update({ stage: "pick" });
      scroll.current.scrollTo({ y: 0 });
    } else go("Home");
  }
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (["Welcome", "Home", "Loading"].includes(page)) return false;
      back();
      return true;
    });
    return () => sub.remove();
  }, [page, game, returnTo, section]);
  function openSection(name) {
    setSection(name);
    scroll.current?.scrollTo({ y: 0, animated: false });
  }
  const sports = ["Welcome", "Sports"].includes(page);
  const value = {
    options,
    changeOptions,
    config: gamePrefs(options, meta),
    section,
    openSection,
    reload,
    appearance,
    motionOff: options.reduce || reduceMotion.current,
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
    go,
    start,
    close,
    game,
    update,
    drafts,
    scroll,
    wide: width >= 680,
    fail: setError,
    switchSport: () => {
      setReturn(page);
      go("Sports");
    },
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
            <Row
              style={{
                paddingHorizontal: 18,
                paddingVertical: 10,
                justifyContent: "space-between",
              }}
            >
              {page === "Build" || page === "Sports" ? (
                <Tap
                  accessibilityLabel="Back"
                  onPress={back}
                  style={{ width: 44 }}
                >
                  <Icon name="arrow-left" color={c.ink} />
                </Tap>
              ) : (
                <Row>
                  <View
                    style={{
                      width: 36,
                      height: 36,
                      overflow: "hidden",
                      borderRadius: 10,
                      backgroundColor: "#101815",
                    }}
                  >
                    <Image
                      source={require("./assets/teamup-header.png")}
                      resizeMode="contain"
                      style={{
                        width: 36,
                        height: 36,
                        transform: [{ scale: 1.5 }],
                      }}
                      accessible={false}
                    />
                  </View>
                  <T bold size={23}>
                    TeamUp
                  </T>
                </Row>
              )}
              {busy && <ActivityIndicator color={c.green} />}
              {!sports &&
                page !== "Loading" &&
                (page === "Build" ? (
                  <T bold>{sport}</T>
                ) : (
                  <Btn
                    icon={meta.icon}
                    label={sport + "  ▾"}
                    onPress={value.switchSport}
                  />
                ))}
            </Row>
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
            <ScrollView
              ref={scroll}
              showsVerticalScrollIndicator={false}
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{
                paddingHorizontal: width >= 680 ? 24 : 16,
                paddingVertical: 12,
                paddingBottom: 40,
                gap: 18,
              }}
            >
              {sports && (
                <Sports choose={choose} welcome={page === "Welcome"} />
              )}
              {page === "Home" && <Dashboard />}
              {page === "Roster" && <Players />}
              {page === "Saved" && <Games />}
              {page === "Build" && <Builder key={key} />}
              {page === "Settings" && <Settings reset={reset} error={error} />}
            </ScrollView>
          </Animated.View>
        </KeyboardAvoidingView>
        {!sports && page !== "Loading" && (
          <Row
            style={{
              borderTopWidth: 1,
              borderColor: c.line,
              backgroundColor: c.card,
              paddingVertical: 8,
              gap: 0,
            }}
          >
            {Object.entries(tabs).map(([label, icon]) => {
              const active =
                  page === label || (label === "Home" && page === "Build"),
                color = active ? c.green : c.muted;
              return (
                <Tap
                  key={label}
                  accessibilityLabel={label}
                  disabled={busy}
                  accessibilityState={{ selected: active }}
                  onPress={() => go(label)}
                  style={{ flex: 1, alignItems: "center", gap: 3 }}
                >
                  <View
                    style={{
                      paddingHorizontal: 16,
                      paddingVertical: 3,
                      borderRadius: 20,
                      backgroundColor: active ? c.tint : "transparent",
                    }}
                  >
                    <Icon name={icon} color={color} />
                  </View>
                  <T bold color={color} size={12}>
                    {label}
                  </T>
                </Tap>
              );
            })}
          </Row>
        )}
      </SafeAreaView>
    </UI.Provider>
  );
}
function Sports({ choose, welcome }) {
  const { wide, c, sport, options } = useUI();
  const favorite = (s) => options.favorites.includes(s.name);
  return (
    <>
      <View
        style={{
          backgroundColor: "#073F30",
          padding: 24,
          borderRadius: 24,
          overflow: "hidden",
          gap: 8,
        }}
      >
        <View
          style={{
            position: "absolute",
            right: -35,
            top: -65,
            width: 210,
            height: 210,
            borderWidth: 30,
            borderRadius: 110,
            borderColor: "#12563F",
          }}
        />
        <T color="#78E4B7" bold size={12} style={{ letterSpacing: 2 }}>
          {welcome ? "GET STARTED" : "SWITCH SPORT"}
        </T>
        <T bold size={wide ? 40 : 31} color="white">
          What are you playing?
        </T>
        <T color="#CFEBDF">Pick a sport. You can switch anytime.</T>
      </View>
      <Row wrap style={{ gap: 12, justifyContent: "space-between" }}>
        {[...SPORTS]
          .sort((a, b) => Number(favorite(b)) - Number(favorite(a)))
          .map((s) => (
            <Tap
              key={s.name}
              accessibilityLabel={s.name}
              onPress={() => choose(s.name)}
              style={{
                width: wide ? "18.5%" : "48%",
                borderRadius: 18,
                padding: 15,
                gap: 14,
                backgroundColor: c.card,
                borderWidth: 1,
                borderColor: !welcome && s.name === sport ? c.green : c.line,
              }}
            >
              <Row style={{ justifyContent: "space-between" }}>
                <View
                  style={{
                    backgroundColor: s.accent + "35",
                    padding: 10,
                    borderRadius: 14,
                  }}
                >
                  <Icon
                    name={s.icon}
                    size={28}
                    color={c.dark ? s.accent : c.ink}
                  />
                </View>
                <Icon
                  name={
                    !welcome && sport === s.name
                      ? "check-circle"
                      : "arrow-top-right"
                  }
                  size={18}
                  color={c.muted}
                />
              </Row>
              <T bold size={17}>
                {favorite(s) ? "★ " : ""}
                {s.name}
              </T>
            </Tap>
          ))}
      </Row>
    </>
  );
}
