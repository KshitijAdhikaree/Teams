import React, { useState } from "react";
import {
  View,
  Image,
  Modal,
  ScrollView,
  useWindowDimensions,
  PanResponder,
  Animated,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  T,
  Tap,
  Card,
  Btn,
  Row,
  Avatar,
  Icon,
  useUI,
  useBackAction,
} from "../components/Kit";
import {
  openSlots,
  matchupProjection,
  matchupHeight,
  matchupMove,
} from "../utils/lineup";
import { CardColor } from "../components/CardFinish";
import TacticalSurface from "../components/TacticalSurface";
import { arrange } from "../utils/match";
import { getFormation, markerSpan, smallFormation } from "../utils/sports";
import LineupPlayer from "./LineupPlayer";
import { status } from "./Players";

import { Badge } from "../components/SettingsControls";
export function Marker({
  kit,
  numbers,
  p,
  x,
  y,
  width,
  height,
  press,
  drop,
  active,
  index,
  span = 0.2,
}) {
  const { config } = useUI();
  const [dragging, drag] = useState(false);
  const offset = React.useRef(new Animated.ValueXY()).current;
  const pan = PanResponder.create({
    onMoveShouldSetPanResponder: (_, s) => Math.abs(s.dx) + Math.abs(s.dy) > 5,
    onPanResponderGrant: () => drag(true),
    onPanResponderMove: (_, s) => offset.setValue({ x: s.dx, y: s.dy }),
    onPanResponderRelease: (_, s) => {
      drag(false);
      offset.setValue({ x: 0, y: 0 });
      drop(s.dx / width, s.dy / height);
    },
    onPanResponderTerminate: () => {
      drag(false);
      offset.setValue({ x: 0, y: 0 });
    },
  });
  const w = Math.min(74, Math.max(34, width * span));
  return (
    <Animated.View
      {...pan.panHandlers}
      style={{
        position: "absolute",
        left: x * width - w / 2,
        top: y * height - 26,
        width: w,
        zIndex: dragging ? 10 : active ? 5 : 1,
        transform: offset.getTranslateTransform(),
        ...(Platform.OS === "web" ? { touchAction: "none" } : {}),
      }}
    >
      <Tap
        accessibilityLabel={p ? p.name : "Open position " + (index + 1)}
        onPress={press}
        style={{ alignItems: "center", gap: 2 }}
      >
        {p ? (
          p.photo && !kit ? (
            <Image
              source={{ uri: p.photo }}
              style={{
                width: 34,
                height: 34,
                borderRadius: 17,
                borderWidth: 2,
                borderColor: active ? "#FFCB63" : "white",
              }}
            />
          ) : (
            <Badge
              style={
                kit
                  ? { ...config, home: kit, numbers: numbers ?? config.numbers }
                  : config
              }
              number={p.jersey}
              name={p.name}
              active={active}
            />
          )
        ) : (
          <T
            bold
            color="white"
            size={23}
            style={{
              backgroundColor: "#145A46",
              borderWidth: 2,
              borderColor: "#B1FAD5",
              width: 34,
              height: 34,
              textAlign: "center",
              borderRadius: 17,
            }}
          >
            +
          </T>
        )}
        {p && (
          <T
            numberOfLines={1}
            size={11}
            bold
            style={{
              maxWidth: w,
              backgroundColor: "#082C22",
              borderRadius: 5,
              paddingHorizontal: 4,
              paddingVertical: 2,
            }}
            color="white"
          >
            {p.name.replace(/\s*\(Demo\)$/, "")}
          </T>
        )}
      </Tap>
    </Animated.View>
  );
}
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
export default function Pitch({
  history,
  focus,
  switchTeam,
  teamBar,
  changePlayers,
  matchup,
}) {
  const { game, update: applyDraft, meta, c, roster, scroll, config } = useUI();
  const gradient = "pitch" + React.useId().replace(/[^a-zA-Z0-9]/g, "");
  const g = game;
  const other = matchup?.combined
    ? matchup.teams[matchup.bottom ? 0 : 1]
    : null;
  const opponent = other && matchupProjection(other, !matchup.bottom);
  const [selected, pick] = useState(null),
    [width, resize] = useState(310);
  const [full, expand] = useState(false);
  const screen = useWindowDimensions(),
    landscape = full && screen.width > screen.height;
  const projection = matchup && matchupProjection(g, matchup.bottom);
  const height = matchup
    ? matchupHeight(matchup.teams, width, screen.height - (full ? 0 : 140))
    : landscape
      ? Math.max(g.positions.length >= 12 ? 360 : 290, screen.height - 100)
      : Math.min(
          width * 1.32,
          Math.max(
            g.positions.length >= 12 ? 360 : 320,
            screen.height - (full ? 250 : 370),
          ),
        );
  const fullScroll = React.useRef(null);
  const container = full ? fullScroll : scroll;
  const { past, future } = history;
  const update = applyDraft;
  function travel(undo) {
    pick(null);
    edit(null);
    history.travel(undo);
  }
  const lastFocus = React.useRef(focus);
  React.useEffect(() => {
    if (lastFocus.current === focus) return;
    lastFocus.current = focus;
    preview(null);
    pick(null);
    choose(false);
    edit(focus.player || null);
  }, [focus]);

  const formation = getFormation(g.sport, g.formationName);
  const slots = formation.slots;
  const small = smallFormation(g.sport, g.players.length);
  const choices = [...(small ? [small] : []), ...meta.formations];
  if (!choices.some((f) => f.name === formation.name))
    choices.unshift(formation);
  const roleOf = (p) => g.positions.find((pos) => pos.playerId === p.id)?.role;
  const subs = g.players.filter(
    (p) => !g.positions.some((x) => x.playerId === p.id),
  );
  const starters = g.positions
    .map((pos) => g.players.find((p) => p.id === pos.playerId))
    .filter(Boolean);
  const others = g.sample
    ? []
    : roster.filter((p) => !g.players.some((x) => x.id === p.id));
  const [previewPositions, preview] = useState(null);
  const displayed =
    previewPositions && matchup
      ? matchupProjection({ ...g, positions: previewPositions }, matchup.bottom)
          .positions
      : previewPositions || projection?.positions || g.positions;
  const [editing, edit] = useState(null);
  const player = g.players.find((p) => p.id === editing);
  const spot = g.positions.find((pos) => pos.playerId === editing);
  function applyPlayer({
    availability,
    role,
    jersey,
    skill,
    bench,
    placement,
  }) {
    update({
      players: g.players.map((p) =>
        p.id === editing
          ? {
              ...p,
              availability,
              jersey,
              skill,
              position: bench || role !== spot?.role ? role : p.position,
            }
          : !bench && p.id === placement.swappedId
            ? { ...p, position: spot.role }
            : p,
      ),
      positions: bench
        ? g.positions.filter((pos) => pos.playerId !== editing)
        : placement.positions,
    });
    edit(null);
    pick(null);
  }
  const current = g.players.find((p) => p.id === selected);
  const reset = (name) => {
    pick(null);
    update({
      formationName: name,
      formationChosen: true,
      positions: arrange(
        [
          ...g.positions
            .map((pos) => g.players.find((p) => p.id === pos.playerId))
            .filter(Boolean),
          ...subs.filter((p) => p.availability !== "Unavailable"),
        ],
        getFormation(g.sport, name).slots,
      ),
    });
  };
  function assign(id) {
    if (!selected || selected === id) {
      pick(selected ? null : id);
      return;
    }
    if (subs.some((p) => p.id === selected) && subs.some((p) => p.id === id)) {
      pick(id);
      return;
    }
    update({
      positions: g.positions.map((pos) => ({
        ...pos,
        playerId:
          pos.playerId === selected
            ? id
            : pos.playerId === id
              ? selected
              : pos.playerId,
      })),
    });
    pick(null);
  }
  function move(i, dx, dy) {
    if (matchup) {
      update({
        positions: matchupMove(g, matchup.bottom, i, dx, dy, width, height),
      });
      pick(null);
      return;
    }
    const origin = g.positions[i];
    const x = clamp(origin.x + dx, 0.1, 0.9),
      y = clamp(origin.y + dy, 0.08, 0.92);
    const vacancy = openSlots(slots, g.positions).find(
      (p) => Math.abs(p.x - x) * width < 30 && Math.abs(p.y - y) * height < 36,
    );
    const target = g.positions.find(
      (p, j) =>
        j !== i &&
        Math.abs(p.x - x) * width < 34 &&
        Math.abs(p.y - y) * height < 46,
    );
    if (target) {
      update({
        positions: g.positions.map((p) =>
          p === origin
            ? { ...p, playerId: target.playerId }
            : p === target
              ? { ...p, playerId: origin.playerId }
              : p,
        ),
      });
      pick(null);
      return;
    }
    update({
      positions: g.positions.map((pos, j) =>
        i === j
          ? {
              ...pos,
              ...(vacancy || { x, y }),
            }
          : pos,
      ),
    });
  }
  const idx = g.positions.findIndex((pos) => pos.playerId === selected);
  const [choosing, choose] = useState(false);
  const [showList, list] = useState(false);
  useBackAction(
    full || choosing || !!selected || showList,
    () => {
      if (choosing) choose(false);
      else if (full) expand(false);
      else if (selected) pick(null);
      else list(false);
    },
    3,
  );
  const action = (label, icon, onPress, disabled = false) => (
    <Tap
      key={label}
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={{
        width: 44,
        alignItems: "center",
        backgroundColor: c.tint,
        borderRadius: 14,
      }}
    >
      <Icon name={icon} size={21} />
    </Tap>
  );
  const controls = (
    <Row style={{ gap: 6 }}>
      <Tap
        accessibilityLabel={"Formation · " + formation.name}
        accessibilityState={{ expanded: choosing }}
        onPress={() => choose(!choosing)}
        style={{
          flex: 1,
          backgroundColor: c.tint,
          borderRadius: 14,
          paddingHorizontal: screen.width < 355 ? 5 : 10,
        }}
      >
        <Row style={{ gap: 5 }}>
          {screen.width >= 380 && <Icon name="strategy" size={19} />}
          <View style={{ flex: 1 }}>
            <T
              numberOfLines={1}
              size={screen.width < 355 ? 10 : 11}
              color={c.green}
              bold
            >
              Formation
            </T>
            <T size={14} bold>
              {formation.name}
            </T>
          </View>
          <Icon
            name={choosing ? "chevron-up" : "chevron-down"}
            size={screen.width < 355 ? 14 : 18}
          />
        </Row>
      </Tap>
      {action("Undo", "undo", () => travel(true), !past.length)}
      {action("Redo", "redo", () => travel(false), !future.length)}
      {action("Reset formation", "restore", () => reset(formation.name))}
      {action(
        full ? "Done" : "Expand",
        full ? "fullscreen-exit" : "fullscreen",
        () => expand(!full),
      )}
    </Row>
  );
  const body = (
    <>
      {choosing && (
        <Card style={{ padding: 10, gap: 6 }}>
          {choices
            .filter((f) => !matchup || !["6 v 6", "Drill 12"].includes(f.name))
            .map((f) => {
              const project = matchup
                ? matchupProjection(
                    { ...g, positions: [], formationName: f.name },
                    matchup.bottom,
                  ).project
                : (slot) => slot;
              const active = f.name === formation.name;
              const capacity = f.slots.length;
              const benched = Math.max(0, g.players.length - capacity);
              return (
                <Tap
                  key={f.name}
                  accessibilityLabel={f.name}
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    if (!active) reset(f.name);
                    choose(false);
                  }}
                  style={{
                    padding: 8,
                    borderRadius: 13,
                    backgroundColor: active ? c.tint : c.card,
                  }}
                >
                  <Row>
                    <View
                      style={{
                        width: 56,
                        height: 60,
                        borderRadius: 9,
                        backgroundColor: c.accent[2],
                      }}
                    >
                      <View
                        style={{
                          position: "absolute",
                          top: 30,
                          width: 56,
                          height: 1,
                          backgroundColor: "#FFFFFF40",
                        }}
                      />
                      {f.slots.map((slot, i) => {
                        const { x, y } = project(slot);
                        return (
                          <View
                            key={i}
                            style={{
                              position: "absolute",
                              left: x * 56 - 2.5,
                              top: y * 60 - 2.5,
                              height: 5,
                              width: 5,
                              borderRadius: 3,
                              backgroundColor: "white",
                            }}
                          />
                        );
                      })}
                    </View>
                    <View style={{ flex: 1, gap: 3 }}>
                      <T bold size={16}>
                        {f.name}
                      </T>
                      <T color={c.muted} size={12}>
                        {f.practice ? "Practice · " : ""}
                        {capacity} {capacity === 1 ? "spot" : "spots"}
                        {benched ? " · " + benched + " on bench" : ""}
                      </T>
                    </View>
                    <Icon
                      name={active ? "check-circle" : "circle-outline"}
                      color={active ? c.green : c.muted}
                    />
                  </Row>
                </Tap>
              );
            })}
        </Card>
      )}
      <View
        style={{
          width: "100%",
          maxWidth: matchup
            ? 550
            : landscape
              ? 900
              : Math.min(
                  full ? 620 : 480,
                  Math.max(310, screen.height - (full ? 250 : 340)),
                ),
          alignSelf: "center",
          borderRadius: 18,
          overflow: "hidden",
          backgroundColor: "#0A3328",
        }}
        collapsable={false}
      >
        {!matchup && (
          <Row
            style={{
              paddingLeft: 12,
              paddingRight: 6,
              justifyContent: "space-between",
              gap: 4,
            }}
          >
            <View
              pointerEvents="none"
              aria-hidden
              style={{ position: "absolute", inset: 0 }}
            >
              <CardColor colors={c.accent} gradient={gradient} />
            </View>
            <View style={{ flex: 1 }}>
              <T bold color="white" size={14}>
                {g.sample ? "Sample · " : ""}
                {g.positions.length}/{slots.length} on field
              </T>
              <T size={12} color="white">
                {formation.practice ? "Practice · " : ""}
                {subs.length} on bench
              </T>
            </View>
            {!full && (
              <Tap
                accessibilityLabel={
                  g.sample ? "Use my players" : "Change players"
                }
                onPress={() => changePlayers()}
                style={{ paddingHorizontal: 9 }}
              >
                <Row style={{ gap: 5 }}>
                  <Icon name="account-edit-outline" color="white" size={19} />
                  <T color="white" bold size={13}>
                    {g.sample ? "Use my players" : "Edit squad"}
                  </T>
                </Row>
              </Tap>
            )}
          </Row>
        )}
        <View
          onLayout={(e) => resize(e.nativeEvent.layout.width)}
          style={{ height }}
        >
          <TacticalSurface sportName={g.sport} accent="#D2F8E580" />
          {displayed.map((pos, i) => {
            const p = g.players.find((x) => x.id === pos.playerId);
            return (
              p && (
                <Marker
                  key={p.id}
                  kit={matchup || g.kit !== config.home ? g.kit : undefined}
                  span={markerSpan(projection?.scaled || displayed, i)}
                  p={p}
                  x={clamp(pos.x, 0.1, 0.9)}
                  y={projection ? pos.y : clamp(pos.y, 0.08, 0.92)}
                  width={width}
                  height={height}
                  index={i}
                  active={selected === p.id}
                  press={() => (!selected ? edit(p.id) : assign(p.id))}
                  drop={(dx, dy) => move(i, dx, dy)}
                />
              )
            );
          })}
          {other &&
            opponent.positions.map((pos, i) => {
              const p = other.players.find((x) => x.id === pos.playerId);
              return (
                p && (
                  <Marker
                    key={"other-" + p.id}
                    kit={other.kit}
                    p={p}
                    x={pos.x}
                    y={pos.y}
                    width={width}
                    height={height}
                    span={markerSpan(opponent.scaled, i)}
                    index={i}
                    press={() => switchTeam(p.id)}
                    drop={(dx, dy) =>
                      switchTeam(
                        null,
                        matchupMove(
                          other,
                          !matchup.bottom,
                          i,
                          dx,
                          dy,
                          width,
                          height,
                        ),
                      )
                    }
                  />
                )
              );
            })}
          {(!matchup || subs.length || selected || !g.positions.length
            ? openSlots(slots, previewPositions || g.positions)
            : []
          ).map((slot, i) => (
            <Marker
              key={"slot-" + i}
              {...(projection ? projection.project(slot) : slot)}
              index={i}
              width={width}
              height={height}
              drop={() => {}}
              press={() => {
                const p =
                  selected ||
                  subs.find(
                    (p) =>
                      p.availability !== "Unavailable" &&
                      p.position === slot.role,
                  )?.id ||
                  subs.find((p) => p.availability !== "Unavailable")?.id;
                if (p) {
                  update({
                    positions: [
                      ...g.positions.filter((x) => x.playerId !== p),
                      { ...slot, playerId: p },
                    ],
                  });
                  pick(null);
                } else {
                  expand(false);
                  changePlayers(slot);
                  scroll.current.scrollTo({ y: 0 });
                }
              }}
            />
          ))}
        </View>
      </View>
      <Row style={{ gap: 6 }}>
        <Icon name={current ? "swap-horizontal" : "gesture-tap"} size={18} />
        <T size={13} color={c.muted} accessibilityLiveRegion="polite">
          {current
            ? current.name +
              (idx < 0
                ? " · Tap an open spot or a starter."
                : " · Tap another player to swap.")
            : "Tap a player to edit or drag to move."}
        </T>
      </Row>
      {player && (
        <LineupPlayer
          player={player}
          spot={spot}
          formation={formation}
          lineup={g}
          onClose={() => edit(null)}
          onApply={applyPlayer}
          onPreview={preview}
          onSwap={() => {
            edit(null);
            pick(player.id);
            container.current?.scrollTo({ y: 0 });
          }}
        />
      )}
      {idx >= 0 && (
        <Card>
          <T bold>{current.name}</T>
          <Row wrap>
            {[
              ["Left", -0.04, 0],
              ["Right", 0.04, 0],
              ["Up", 0, -0.04],
              ["Down", 0, 0.04],
            ].map(([label, x, y]) =>
              action(label, "arrow-" + label.toLowerCase(), () =>
                move(idx, x, y),
              ),
            )}
          </Row>
          <Btn
            icon="seat-outline"
            label="Move to bench"
            onPress={() => {
              update({ positions: g.positions.filter((_, i) => i !== idx) });
              pick(null);
            }}
          />
        </Card>
      )}
      {matchup && !full && (
        <Btn
          icon="account-edit-outline"
          label={(g.sample ? "Use my players" : "Edit squad") + " · " + g.name}
          onPress={() => changePlayers()}
        />
      )}
      <Card style={{ padding: 10, gap: 8 }}>
        <Tap
          accessibilityLabel={"All players · " + g.players.length}
          accessibilityState={{ expanded: showList }}
          onPress={() => list(!showList)}
        >
          <Row>
            <Icon name="account-group-outline" />
            <T bold style={{ flex: 1 }}>
              {matchup ? g.name : "All players"} · {g.players.length}
            </T>
            <T color={c.muted} size={12}>
              {subs.length} on bench
            </T>
            <Icon name={showList ? "chevron-up" : "chevron-down"} />
          </Row>
        </Tap>
        {showList && (
          <>
            {[
              ["On field", starters],
              ["Substitutes", subs],
              ["Other roster players", others],
            ].map(([label, players], group) =>
              group === 2 && !players.length ? null : (
                <View key={label} style={{ gap: 6 }}>
                  <T bold color={c.green} size={13}>
                    {label} · {players.length}
                  </T>
                  {!players.length && (
                    <T size={13} color={c.muted}>
                      {group ? "No substitutes" : "No starters"}
                    </T>
                  )}
                  <Row wrap style={{ gap: 8, alignItems: "stretch" }}>
                    {players.map((p, i) => {
                      const active = selected === p.id;
                      const availability = status(p, roster);
                      return (
                        <Tap
                          key={p.id}
                          accessibilityLabel={
                            group === 2
                              ? "Add " + p.name + " to bench"
                              : label + " · " + p.name
                          }
                          accessibilityState={{ selected: active }}
                          onPress={() => {
                            if (group !== 2)
                              return !selected ||
                                p.availability === "Unavailable"
                                ? edit(p.id)
                                : assign(p.id);
                            update({
                              players: [...g.players, p],
                              positions: g.positions,
                            });
                            if (p.availability === "Unavailable") edit(p.id);
                            else pick(p.id);
                          }}
                          style={{
                            flexGrow: 1,
                            flexBasis: screen.width >= 560 ? 200 : 260,
                            padding: 8,
                            borderWidth: 1,
                            borderColor: active ? c.green : c.line,
                            borderRadius: 13,
                            backgroundColor: active ? c.tint : c.card,
                          }}
                        >
                          <Row>
                            <Avatar p={p} index={i} />
                            <View style={{ flex: 1, gap: 3 }}>
                              <T bold>{p.name}</T>
                              <T color={c.muted} size={12}>
                                {[
                                  group === 0
                                    ? roleOf(p) || p.position
                                    : p.position,
                                  p.guest && p.availability !== "Available"
                                    ? p.availability
                                    : null,
                                  availability !== "Available"
                                    ? availability
                                    : null,
                                  p.skill ? p.skill + "/5" : null,
                                ]
                                  .filter(Boolean)
                                  .join(" · ")}
                              </T>
                            </View>
                            <Icon
                              name={
                                group === 2
                                  ? "plus-circle-outline"
                                  : active
                                    ? "check-circle"
                                    : "circle-outline"
                              }
                              color={active || group === 2 ? c.green : c.muted}
                              size={20}
                            />
                          </Row>
                        </Tap>
                      );
                    })}
                  </Row>
                </View>
              ),
            )}
            {other && (
              <View style={{ gap: 6 }}>
                <T bold color={c.green}>
                  {other.name} · {other.players.length}
                </T>
                <Row wrap>
                  {other.players.map((p) => (
                    <Btn
                      key={p.id}
                      icon={
                        other.positions.some((pos) => pos.playerId === p.id)
                          ? "tshirt-crew-outline"
                          : "seat-outline"
                      }
                      label={p.name}
                      onPress={() => switchTeam(p.id)}
                    />
                  ))}
                </Row>
              </View>
            )}
            <Btn
              icon="arrow-up"
              label="Back to field"
              onPress={() => container.current?.scrollTo({ y: 0 })}
            />
          </>
        )}
      </Card>
    </>
  );
  return full ? (
    <Modal
      visible
      supportedOrientations={[
        "portrait",
        "landscape",
        "landscape-left",
        "landscape-right",
      ]}
      onRequestClose={() => expand(false)}
    >
      <SafeAreaView
        style={{ flex: 1, backgroundColor: c.bg, paddingHorizontal: 10 }}
      >
        {teamBar}
        {controls}
        <ScrollView
          ref={fullScroll}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ gap: 10, paddingVertical: 10 }}
        >
          {body}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  ) : (
    <>
      {teamBar}
      {controls}
      {body}
    </>
  );
}
