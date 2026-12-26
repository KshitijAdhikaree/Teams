import React, { useState } from "react";
import { Animated, View, ScrollView } from "react-native";
import Matchday, { Setup, MatchdayHeader } from "./Matchday";
import ExportPreview from "./ExportPreview";
import { Toggle } from "../components/SettingsControls";
import { colors, teamColor } from "../utils/preferences";
import {
  T,
  Avatar,
  Tap,
  Icon,
  Row,
  Btn,
  Card,
  Choices,
  Input,
  useUI,
  useBackAction,
} from "../components/Kit";
import { saveLineup } from "../utils/storage";

import { complete, generate, transfer, strength, rating } from "../utils/match";
import {
  DeckAction,
  DeckBanner,
  DeckChoices,
  SectionHeading,
} from "../components/DeckUI";
import Players, { status } from "./Players";
import LineupButton from "./LineupButton";
import BuilderHeader from "../components/BuilderHeader";
import LineupManager from "./LineupManager";
import { applySquad } from "../utils/lineup";

function BuilderLayout({ children, footer, header }) {
  const { scroll, scrollY, wide, c } = useUI();
  const paddingHorizontal = wide ? 24 : 16;
  return (
    <>
      {header}
      <ScrollView
        ref={scroll}
        scrollEventThrottle={16}
        onScroll={(event) => {
          scrollY.current = event.nativeEvent.contentOffset.y;
        }}
        showsVerticalScrollIndicator={false}
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingHorizontal,
          paddingTop: footer ? 2 : 12,
          paddingBottom: footer ? 18 : 40,
          gap: 12,
        }}
      >
        {children}
      </ScrollView>
      {footer && (
        <View
          style={{
            paddingHorizontal,
            paddingVertical: 8,
            borderTopWidth: 1,
            borderColor: c.line,
          }}
        >
          {footer}
        </View>
      )}
    </>
  );
}

export default function Builder({ editingPlayer, setEditingPlayer }) {
  const { game: g, update, run, close, scroll, refresh, c, busy } = useUI();
  const { options, games } = useUI();
  const [details, toggleDetails] = useState(false);
  const [setup, setSetup] = useState(false);
  React.useEffect(() => {
    if (g.stage !== "pick") setEditingPlayer("");
  }, [g.stage, setEditingPlayer]);
  const [discard, setDiscard] = useState(false),
    [preview, setPreview] = useState(null);
  const quick = g.kind === "quick",
    count = g.count || g.teams.length || 2,
    valid = quick
      ? complete(g) &&
        g.teams.every((t) => t.name.trim()) &&
        new Set(g.teams.map((t) => t.name.trim().toLowerCase())).size ===
          g.teams.length
      : !!g.positions.length;
  const [previous, remember] = useState(null);
  useBackAction(
    !!preview || discard || (setup && !g.event) || !!previous,
    () => {
      if (preview) setPreview(null);
      else if (discard) setDiscard(false);
      else if (setup && !g.event) setSetup(false);
      else {
        update({ ...previous, pendingSlot: null });
        remember(null);
      }
      scroll.current?.scrollTo({ y: 0, animated: false });
    },
  );
  function board() {
    const patch = { stage: "board", pendingSlot: null };
    if (quick && !g.teams.length)
      patch.teams = generate(g.players, count, g.mode, {
        games,
        rotate: g.rotate,
      });
    if (!quick)
      Object.assign(patch, applySquad(g, previous), { workspace: undefined });
    patch.fromPicker = previous ? !!previous.fromPicker : true;
    remember(null);
    update(patch);
    scroll.current.scrollTo({ y: 0, animated: false });
  }
  if (preview)
    return (
      <BuilderLayout
        header={
          g.event ? <MatchdayHeader /> : <BuilderHeader title="Quick Teams" />
        }
      >
        <ExportPreview
          game={g}
          settings={preview}
          change={setPreview}
          onClose={() => setPreview(null)}
        />
      </BuilderLayout>
    );
  if (g.event) {
    const share = () => {
      setPreview(options.sharing);
      scroll.current?.scrollTo({ y: 0 });
    };
    return (
      <BuilderLayout header={<MatchdayHeader onShare={share} />}>
        <Matchday />
      </BuilderLayout>
    );
  }
  if (!quick && g.stage === "board") return <LineupManager source={g} />;
  const heading = "Quick Teams";
  const boardOpen = g.stage === "board";

  const changePlayers = (pendingSlot = null) => {
    setSetup(false);
    remember(g);
    update(
      g.sample
        ? { stage: "pick", players: [], positions: [], sample: false }
        : { stage: "pick", pendingSlot },
    );
    scroll.current.scrollTo({ y: 0 });
  };
  const exit = (
    <Btn
      icon="delete-outline"
      label="Discard draft"
      onPress={() => {
        setDiscard(true);
        scroll.current.scrollTo({ y: 0 });
      }}
    />
  );
  const snapshot =
    boardOpen && !discard && !setup
      ? { ...g, name: g.name?.trim() || g.sport + " " + heading }
      : null;
  const header = boardOpen && (
    <BuilderHeader
      title={heading}
      snapshot={snapshot}
      valid={valid}
      onSave={() =>
        run(async () => {
          const saved = await saveLineup(g.sport, snapshot);
          update({ id: saved.id, createdAt: saved.createdAt });
          await refresh();
        })
      }
      onUnsaved={() => update({ id: undefined, createdAt: undefined })}
      onShare={() => {
        setPreview(options.sharing);
        scroll.current.scrollTo({ y: 0 });
      }}
    />
  );
  const missing = count - g.players.length;
  const footer = quick &&
    !editingPlayer &&
    !discard &&
    !setup &&
    !boardOpen && (
      <Row>
        <View style={{ flex: 1 }}>
          <T bold size={16}>
            {g.players.length} selected
          </T>
          <T color={c.muted} size={12}>
            {missing > 0
              ? "Pick " + missing + " more"
              : count + " teams · " + g.mode}
          </T>
        </View>
        <DeckAction
          style={{ flex: 1.5 }}
          disabled={missing > 0 || busy}
          label={
            g.teams.length
              ? "Review teams"
              : g.mode === "Manual"
                ? "Assign players"
                : "Generate teams"
          }
          icon={
            g.teams.length
              ? "arrow-right"
              : g.mode === "Manual"
                ? "account-plus-outline"
                : "shuffle-variant"
          }
          onPress={board}
        />
      </Row>
    );
  return (
    <BuilderLayout footer={footer} header={header}>
      {!editingPlayer && discard && (
        <Card>
          <T bold>Discard unsaved changes?</T>
          <Row wrap>
            <Btn label="Keep editing" onPress={() => setDiscard(false)} />
            <Btn danger label="Discard" onPress={() => close()} />
          </Row>
        </Card>
      )}
      {g.stage === "pick" ? (
        <>
          {!editingPlayer && g.pendingSlot && (
            <T color={c.green}>Select or add a player for the open position.</T>
          )}
          {!editingPlayer && !quick && (
            <Row>
              <Icon name="account-group-outline" />
              <T bold size={18} style={{ flex: 1 }}>
                Squad · {g.players.length}
              </T>
              <DeckAction
                icon="check"
                label="Apply"
                disabled={!g.players.length}
                onPress={board}
                style={{ paddingHorizontal: 18 }}
              />
            </Row>
          )}
          {!editingPlayer && quick && <QuickSetup count={count} />}
          <Players picker onEditingChange={setEditingPlayer} />
          {!editingPlayer && quick && !!g.players.length && exit}
          {!editingPlayer && !quick && g.players.length > 6 && (
            <DeckAction icon="check" label="Apply squad" onPress={board} />
          )}
        </>
      ) : (
        <>
          <Teams changePlayers={() => changePlayers()} />
          {valid && (
            <>
              <SectionHeading>Game options</SectionHeading>
              <View style={{ gap: 12 }}>
                <Btn
                  icon={details ? "chevron-up" : "calendar-edit"}
                  label={
                    details
                      ? "Hide match details"
                      : g.name || "Match details · optional"
                  }
                  onPress={() => toggleDetails(!details)}
                />
                {details &&
                  Object.entries({
                    name: "Game name",
                    matchDate: "Date",
                    venue: "Venue",
                    opponent: "Opponent",
                  }).map(([k, label]) => (
                    <Input
                      key={k}
                      label={label}
                      placeholder={
                        k === "name" ? g.sport + " " + heading : "Optional"
                      }
                      value={g[k] || ""}
                      onChangeText={(v) => update({ [k]: v })}
                    />
                  ))}
              </View>
              {valid &&
                (setup ? (
                  <Setup cancel={() => setSetup(false)} />
                ) : (
                  <DeckAction
                    icon={g.teams.length > 2 ? "trophy" : "scoreboard-outline"}
                    label={
                      g.teams.length > 2 ? "Start tournament" : "Start match"
                    }
                    onPress={() => setSetup(true)}
                  />
                ))}
            </>
          )}
          {!valid &&
            g.teams.flatMap((t) => t.players).length === g.players.length && (
              <T color={c.red}>
                Give each team a unique name and at least one player.
              </T>
            )}

          {exit}
        </>
      )}
    </BuilderLayout>
  );
}
function QuickSetup({ count }) {
  const { game: g, update, c, games } = useUI();
  const [more, expand] = useState(false);
  const modes = {
    Random: ["shuffle-variant", "Split players randomly into even teams."],
    Balanced: [
      "scale-balance",
      "Balance skill and positions. Unrated players start at 3/5.",
    ],
    Manual: [
      "hand-pointing-up",
      "Place players yourself or run a captain draft.",
    ],
  };
  const rotate = g.mode !== "Manual" && games.some((x) => x.teams.length);
  useBackAction(more, () => expand(false), 2);
  return (
    <Card style={{ padding: 12, gap: 10 }}>
      <Row>
        <Icon name="account-group-outline" size={20} />
        <T bold size={16} style={{ flex: 1 }}>
          Teams
        </T>
        {g.players.length >= count && g.mode !== "Manual" && (
          <T size={12} color={c.green} bold>
            {Math.floor(g.players.length / count)}
            {g.players.length % count
              ? "–" + Math.ceil(g.players.length / count)
              : ""}{" "}
            per team
          </T>
        )}
      </Row>
      <DeckChoices
        items={[2, 3, 4, 5, 6]}
        value={count}
        change={(n) => {
          if (n !== count) update({ count: n, teams: [] });
        }}
      />
      <Row style={{ gap: 6 }}>
        {Object.entries(modes).map(([mode, [icon]]) => {
          const active = mode === g.mode;
          return (
            <Tap
              key={mode}
              accessibilityLabel={mode}
              accessibilityState={{ selected: active }}
              onPress={() => {
                if (!active) {
                  expand(false);
                  update({ mode, teams: [] });
                }
              }}
              style={{
                flex: 1,
                gap: 5,
                paddingVertical: 10,
                borderRadius: 15,
                borderWidth: 1,
                alignItems: "center",
                backgroundColor: active ? c.primary : c.card,
                borderColor: active ? c.primary : c.line,
              }}
            >
              <Icon name={icon} size={23} color={active ? "white" : c.muted} />
              <T bold size={13} color={active ? "white" : c.ink}>
                {mode}
              </T>
            </Tap>
          );
        })}
      </Row>
      <Row>
        <T size={13} color={c.muted} style={{ flex: 1 }}>
          {modes[g.mode][1]}
        </T>
        {(rotate || g.mode === "Balanced") && (
          <Tap
            accessibilityLabel="Split options"
            accessibilityState={{ expanded: more }}
            onPress={() => expand(!more)}
            style={{
              width: 44,
              borderRadius: 14,
              backgroundColor: c.tint,
              alignItems: "center",
            }}
          >
            <Icon name={more ? "chevron-up" : "tune-variant"} />
          </Tap>
        )}
      </Row>
      {more && (
        <>
          {rotate && (
            <Toggle
              label="Mix up teammates"
              hint="Prefer new pairings from the last five saves."
              value={!!g.rotate}
              onChange={(rotate) => update({ rotate, teams: [] })}
            />
          )}
          {g.mode === "Balanced" && <Ratings />}
        </>
      )}
    </Card>
  );
}

function Ratings() {
  const { game: g, update, c } = useUI(),
    [show, setShow] = useState(false);
  return (
    <>
      <T color={c.muted}>
        {g.players.length
          ? "Ratings only affect this game."
          : "Select players to adjust their ratings."}
      </T>
      {g.players.length > 1 &&
        new Set(g.players.map((p) => p.skill)).size === 1 && (
          <T>Positions help balance players with similar ratings.</T>
        )}
      {!!g.players.length && (
        <Btn
          icon="star-outline"
          label={show ? "Hide ratings" : "Adjust ratings"}
          onPress={() => setShow(!show)}
        />
      )}
      {show &&
        g.players.map((p) => (
          <View key={p.id} style={{ gap: 6 }}>
            <T bold>{p.name}</T>
            <Choices
              items={[1, 2, 3, 4, 5]}
              value={p.skill}
              change={(skill) =>
                update({
                  teams: [],
                  players: g.players.map((x) =>
                    x.id === p.id ? { ...x, skill } : x,
                  ),
                })
              }
            />
          </View>
        ))}
    </>
  );
}
function Teams({ changePlayers }) {
  const { game: g, update, c, roster, wide, config } = useUI(),
    [chosen, pick] = useState(null);
  const { games, motionOff } = useUI();
  const [edit, setEdit] = useState(false),
    [draft, setDraft] = useState(false),
    [last, setLast] = useState(null),
    [notice, say] = useState("");
  const fade = React.useRef(new Animated.Value(1)).current;
  function change(i, patch) {
    rememberPick(null);
    update({
      teams: g.teams.map((t, j) => (i === j ? { ...t, ...patch } : t)),
    });
  }
  function shuffle() {
    try {
      const teams = generate(g.players, g.teams.length, g.mode, {
        previous: g.teams,
        games: games.filter((x) => x.id !== g.id),
        rotate: g.rotate,
      });
      setLast(g.teams);
      pick(null);
      say("");
      update({ teams });
      if (!motionOff) {
        fade.setValue(0.25);
        Animated.timing(fade, {
          toValue: 1,
          duration: 320,
          useNativeDriver: false,
        }).start();
      }
    } catch (e) {
      say(e.message);
    }
  }
  const turn = g.teams.reduce((count, t) => count + t.players.length, 0);
  const round = Math.floor(turn / g.teams.length);
  const next =
    round % 2
      ? g.teams.length - 1 - (turn % g.teams.length)
      : turn % g.teams.length;
  const unassigned = g.players.filter(
    (p) => !g.teams.some((t) => t.players.some((x) => x.id === p.id)),
  );
  function move(i, swap) {
    rememberPick(null);
    update({ teams: transfer(g.teams, chosen, i, swap) });
    pick(null);
  }
  const [target, setTarget] = useState(0);
  const [priorPick, rememberPick] = useState(null);
  const destination = draft ? next : target;
  useBackAction(
    !!chosen || edit,
    () => {
      pick(null);
      setEdit(false);
    },
    2,
  );
  const tool = (label, icon, onPress, active = false) => (
    <Tap
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={{
        width: 44,
        alignItems: "center",
        borderRadius: 14,
        backgroundColor: active ? c.primary : c.tint,
      }}
    >
      <Icon name={icon} color={active ? "white" : c.green} />
    </Tap>
  );
  return (
    <>
      <DeckBanner
        title={g.teams.length + " teams · " + g.players.length + " players"}
        icon="account-group"
        detail={g.mode + " · Edit setup"}
        actionLabel="Edit setup"
        onPress={changePlayers}
      />
      <Row style={{ gap: 6 }}>
        {g.mode !== "Manual" &&
          (last && !wide ? (
            tool("Reshuffle", "shuffle-variant", shuffle)
          ) : (
            <DeckAction
              style={{ flex: 1, minHeight: 44 }}
              icon="shuffle-variant"
              label="Reshuffle"
              onPress={shuffle}
            />
          ))}
        {!unassigned.length && <LineupButton compact game={g} />}
        {priorPick &&
          !unassigned.length &&
          tool("Undo assignment", "undo", () => {
            update({ teams: priorPick });
            rememberPick(null);
            pick(null);
          })}
        {last &&
          tool("Compare previous", "history", () => {
            setLast(g.teams);
            update({ teams: last });
            pick(null);
          })}
        {g.mode === "Manual" && !!unassigned.length && (
          <T bold style={{ flex: 1 }}>
            Assign players
          </T>
        )}
        {tool(
          edit ? "Done" : "Customize teams",
          edit ? "check" : "tune-variant",
          () => {
            pick(null);
            setEdit(!edit);
          },
          edit,
        )}
      </Row>
      {!!notice && <T color={c.red}>{notice}</T>}
      {edit && (
        <Card>
          <T bold>Team settings</T>
          <T color={c.muted}>
            {g.mode === "Manual"
              ? "Choose captains and customize the jerseys."
              : "Pinned players stay on their team when you reshuffle."}
          </T>
          <Btn
            label="Pick strongest captains"
            onPress={() =>
              update({
                teams: g.teams.map((t) => {
                  const captain = [...t.players].sort(
                    (a, b) => rating(b) - rating(a),
                  )[0]?.id;
                  return {
                    ...t,
                    captain,
                    locks: captain
                      ? [...new Set([...(t.locks || []), captain])]
                      : [],
                  };
                }),
              })
            }
          />
        </Card>
      )}
      {!!unassigned.length && (
        <Card style={{ padding: 12, gap: 10 }}>
          <Row>
            <T bold style={{ flex: 1 }}>
              {turn} of {g.players.length} assigned
            </T>
            {!turn && (
              <Btn
                icon="crown-outline"
                label="Captain draft"
                active={draft}
                style={{ paddingHorizontal: 7 }}
                onPress={() => setDraft(!draft)}
              />
            )}
            {priorPick &&
              tool("Undo assignment", "undo", () => {
                update({ teams: priorPick });
                rememberPick(null);
              })}
          </Row>
          <View style={{ height: 5, borderRadius: 4, backgroundColor: c.line }}>
            <View
              style={{
                height: 5,
                borderRadius: 4,
                width: (100 * turn) / g.players.length + "%",
                backgroundColor: c.green,
              }}
            />
          </View>
          {!draft && (
            <Row wrap style={{ gap: 6 }}>
              {g.teams.map((team, i) => (
                <Btn
                  key={team.id}
                  active={target === i}
                  style={{
                    flexGrow: 1,
                    flexBasis: "45%",
                    paddingHorizontal: 5,
                  }}
                  label={team.name + " · " + team.players.length}
                  onPress={() => setTarget(i)}
                />
              ))}
            </Row>
          )}
          <T size={14} color={c.green} bold accessibilityLiveRegion="polite">
            {draft && !round ? "Choose a captain for " : "Tap to add to "}
            {g.teams[destination].name}
          </T>
          <Row wrap style={{ gap: 7 }}>
            {unassigned.map((p) => (
              <Tap
                key={p.id}
                accessibilityLabel={
                  "Add " + p.name + " to " + g.teams[destination].name
                }
                style={{
                  flexBasis: wide ? "30%" : "46%",
                  flexGrow: 1,
                  borderRadius: 13,
                  padding: 8,
                  backgroundColor: c.tint,
                }}
                onPress={() => {
                  const teams = transfer(g.teams, p, destination);
                  if (draft && !round) teams[destination].captain = p.id;
                  rememberPick(g.teams);
                  update({ teams });
                  pick(null);
                }}
              >
                <Row style={{ gap: 5 }}>
                  <Icon name="plus-circle-outline" size={18} />
                  <View style={{ flex: 1 }}>
                    <T size={14} bold>
                      {p.name}
                    </T>
                    {p.availability !== "Available" && (
                      <T size={12} color={c.muted}>
                        {status(p, roster)}
                      </T>
                    )}
                  </View>
                </Row>
              </Tap>
            ))}
          </Row>
        </Card>
      )}
      {!edit && !!turn && (
        <Row style={{ gap: 6 }}>
          <Icon name="swap-horizontal" size={18} />
          <T size={13} color={c.muted} style={{ flex: 1 }}>
            {chosen
              ? chosen.name +
                " · Tap another player to swap or move to another team."
              : "Tap a player to move or swap."}
          </T>
          {chosen && tool("Cancel selection", "close", () => pick(null))}
        </Row>
      )}
      <Animated.View style={{ opacity: fade }}>
        <Row
          wrap
          style={{ alignItems: "flex-start", justifyContent: "space-between" }}
        >
          {g.teams.map((t, i) => (
            <Card
              key={t.id}
              style={{
                width: wide ? "49%" : "100%",
                padding: 10,
              }}
            >
              <DeckBanner
                jersey={t.color || teamColor(config, i)}
                icon="tshirt-crew"
                title={
                  [t.emblem, t.name].filter(Boolean).join(" ") ||
                  "Team " + (i + 1)
                }
                detail={
                  t.players.length +
                  (t.players.length === 1 ? " player" : " players") +
                  (t.players.length
                    ? " · " +
                      (strength(t) / t.players.length).toFixed(1) +
                      "/5 avg"
                    : "")
                }
              />
              {g.mode === "Balanced" && (
                <View
                  style={{
                    height: 5,
                    borderRadius: 4,
                    backgroundColor: c.line,
                  }}
                >
                  <View
                    style={{
                      height: 5,
                      borderRadius: 4,
                      width:
                        (100 * strength(t)) /
                          Math.max(1, ...g.teams.map(strength)) +
                        "%",
                      backgroundColor: t.color || teamColor(config, i),
                    }}
                  />
                </View>
              )}

              {edit && (
                <>
                  <Input
                    label="Team name"
                    value={t.name}
                    maxLength={32}
                    onChangeText={(name) => change(i, { name })}
                  />
                  <T size={13} bold>
                    Jersey color
                  </T>
                  <Row wrap>
                    {colors.map((color, n) => (
                      <Tap
                        key={color}
                        accessibilityLabel={
                          [
                            "Green",
                            "Blue",
                            "Red",
                            "Purple",
                            "Orange",
                            "Teal",
                            "Charcoal",
                            "White",
                          ][n] + " jersey"
                        }
                        onPress={() => change(i, { color })}
                        style={{
                          width: 44,
                          backgroundColor: color,
                          borderRadius: 13,
                          borderWidth: 1,
                          borderColor: c.line,
                          alignItems: "center",
                        }}
                      >
                        <Icon
                          name={
                            (t.color || teamColor(config, i)) === color
                              ? "check-bold"
                              : "tshirt-crew-outline"
                          }
                          color={n === 7 ? "#11221B" : "white"}
                        />
                      </Tap>
                    ))}
                  </Row>
                  <T size={13} bold>
                    Badge
                  </T>
                  <Choices
                    items={["★", "◆", "▲", "⚡", "None"]}
                    value={t.emblem || "None"}
                    change={(v) => change(i, { emblem: v === "None" ? "" : v })}
                  />
                </>
              )}
              {chosen && !t.players.some((p) => p.id === chosen.id) && (
                <Btn
                  primary
                  icon="account-arrow-right-outline"
                  label={"Move " + chosen.name + " here"}
                  onPress={() => move(i)}
                />
              )}
              {t.players.map((p, playerIndex) =>
                edit ? (
                  <Row key={p.id} style={{ gap: 6 }}>
                    <Avatar p={p} index={playerIndex} />
                    <T bold style={{ flex: 1 }}>
                      {p.name}
                    </T>
                    {tool(
                      "Captain · " + p.name,
                      "crown-outline",
                      () =>
                        change(i, {
                          captain: t.captain === p.id ? null : p.id,
                          locks:
                            t.captain === p.id
                              ? (t.locks || []).filter((id) => id !== p.id)
                              : [...new Set([...(t.locks || []), p.id])],
                        }),
                      t.captain === p.id,
                    )}
                    {g.mode !== "Manual" &&
                      tool(
                        (t.locks?.includes(p.id) ? "Unpin " : "Pin ") + p.name,
                        "pin-outline",
                        () =>
                          change(i, {
                            locks: t.locks?.includes(p.id)
                              ? t.locks.filter((id) => id !== p.id)
                              : [...(t.locks || []), p.id],
                          }),
                        !!t.locks?.includes(p.id),
                      )}
                  </Row>
                ) : (
                  <Tap
                    key={p.id}
                    accessibilityLabel={p.name}
                    accessibilityState={{ selected: chosen?.id === p.id }}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 10,
                      padding: 7,
                      borderRadius: 14,
                      borderWidth: 1,
                      borderColor: chosen?.id === p.id ? c.green : c.line,
                      backgroundColor: chosen?.id === p.id ? c.tint : c.card,
                    }}
                    onPress={() =>
                      !chosen
                        ? pick(p)
                        : chosen.id === p.id
                          ? pick(null)
                          : move(i, p)
                    }
                  >
                    <Avatar p={p} index={playerIndex} />
                    <T bold style={{ flex: 1 }}>
                      {(config.numbers && p.jersey
                        ? "#" + p.jersey + " "
                        : "") +
                        p.name +
                        (status(p, roster) === "Former player"
                          ? " · Former player"
                          : p.guest
                            ? " · Guest"
                            : "")}
                    </T>
                    {t.captain === p.id && (
                      <Icon name="crown-outline" size={18} />
                    )}
                    {g.mode !== "Manual" && t.locks?.includes(p.id) && (
                      <Icon name="pin-outline" size={17} />
                    )}
                    <Icon
                      name={
                        chosen?.id === p.id ? "check-circle" : "swap-horizontal"
                      }
                      size={20}
                      color={chosen ? c.green : c.muted}
                    />
                  </Tap>
                ),
              )}
            </Card>
          ))}
        </Row>
      </Animated.View>
    </>
  );
}
