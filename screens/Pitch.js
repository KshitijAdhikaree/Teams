import React, { useState } from "react";
import { View, PanResponder, Animated, Platform } from "react-native";
import { T, Tap, Card, Choices, Btn, Row, useUI } from "../components/Kit";
import TacticalSurface from "../components/TacticalSurface";
import { arrange } from "../utils/match";
import { getFormation } from "../utils/sports";
import { status } from "./Players";

import { Badge } from "../components/SettingsControls";
function Marker({ p, x, y, width, height, press, drop, active, index }) {
  const { config } = useUI();
  const offset = React.useRef(new Animated.ValueXY()).current;
  const pan = PanResponder.create({
    onMoveShouldSetPanResponder: (_, s) => Math.abs(s.dx) + Math.abs(s.dy) > 5,
    onPanResponderMove: (_, s) => offset.setValue({ x: s.dx, y: s.dy }),
    onPanResponderRelease: (_, s) => {
      offset.setValue({ x: 0, y: 0 });
      drop(s.dx / width, s.dy / height);
    },
    onPanResponderTerminate: () => offset.setValue({ x: 0, y: 0 }),
  });
  const w = Math.min(74, width / 5);
  return (
    <Animated.View
      {...pan.panHandlers}
      style={{
        position: "absolute",
        left: x * width - w / 2,
        top: y * height - 26,
        width: w,
        zIndex: active ? 5 : 1,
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
          <Badge
            style={config}
            number={p.jersey}
            name={p.name}
            active={active}
          />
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
            {p.name}
          </T>
        )}
      </Tap>
    </Animated.View>
  );
}
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
export default function Pitch() {
  const { game: g, update, meta, c, roster, scroll } = useUI();
  const [selected, pick] = useState(null),
    [width, resize] = useState(310);
  const height = width * 1.32;
  const slots = getFormation(g.sport, g.formationName).slots;
  const subs = g.players.filter(
    (p) => !g.positions.some((x) => x.playerId === p.id),
  );
  const current = g.players.find((p) => p.id === selected);
  const reset = (name) => {
    pick(null);
    update({
      formationName: name,
      positions: arrange(g.players, getFormation(g.sport, name).slots),
      teams: [],
    });
  };
  function assign(id) {
    if (!selected || selected === id) {
      pick(selected ? null : id);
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
    update({
      positions: g.positions.map((pos, j) =>
        i === j
          ? {
              ...pos,
              x: clamp(pos.x + dx, 0.1, 0.9),
              y: clamp(pos.y + dy, 0.08, 0.92),
            }
          : pos,
      ),
    });
  }
  const idx = g.positions.findIndex((pos) => pos.playerId === selected);
  return (
    <>
      <Choices
        items={meta.formations.map((f) => f.name)}
        value={g.formationName}
        change={reset}
      />
      <T color={c.muted}>
        {current
          ? current.name + " selected. Tap another player to swap."
          : "Drag a player or tap two players to swap."}
      </T>
      <View
        style={{
          width: "100%",
          maxWidth: 480,
          alignSelf: "center",
          borderRadius: 18,
          overflow: "hidden",
          backgroundColor: "#0A3328",
        }}
        collapsable={false}
      >
        <Row style={{ padding: 14, justifyContent: "space-between" }}>
          <T bold color="white">
            {g.name || g.sport}
          </T>
          <T color="#A3F7C8">{g.formationName}</T>
        </Row>
        <View
          onLayout={(e) => resize(e.nativeEvent.layout.width)}
          style={{ height }}
        >
          <TacticalSurface sportName={g.sport} accent="#D2F8E580" />
          {g.positions.map((pos, i) => {
            const p = g.players.find((x) => x.id === pos.playerId);
            return (
              p && (
                <Marker
                  key={p.id}
                  p={p}
                  x={clamp(pos.x, 0.1, 0.9)}
                  y={clamp(pos.y, 0.08, 0.92)}
                  width={width}
                  height={height}
                  index={i}
                  active={selected === p.id}
                  press={() => assign(p.id)}
                  drop={(dx, dy) => move(i, dx, dy)}
                />
              )
            );
          })}
          {slots
            .filter(
              (s) =>
                !g.positions.some(
                  (pos) => Math.hypot(pos.x - s.x, pos.y - s.y) < 0.06,
                ),
            )
            .slice(0, Math.max(0, slots.length - g.positions.length))
            .map((slot, i) => (
              <Marker
                key={i}
                {...slot}
                index={i}
                width={width}
                height={height}
                drop={() => {}}
                press={() => {
                  const p = selected || subs[0]?.id;
                  if (p) {
                    update({
                      positions: [
                        ...g.positions.filter((x) => x.playerId !== p),
                        { ...slot, playerId: p },
                      ],
                    });
                    pick(null);
                  } else {
                    update({ stage: "pick", pendingSlot: slot });
                    scroll.current.scrollTo({ y: 0 });
                  }
                }}
              />
            ))}
        </View>
        <T style={{ padding: 12 }} color="#E4FCED" size={12}>
          TeamUp · {g.players.length}{" "}
          {g.players.length === 1 ? "player" : "players"}
          {subs.length ? " · Subs: " + subs.map((p) => p.name).join(", ") : ""}
        </T>
      </View>
      {idx >= 0 && (
        <Card>
          <T bold>{current.name}</T>
          <Row wrap>
            {[
              ["Left", -0.04, 0],
              ["Right", 0.04, 0],
              ["Up", 0, -0.04],
              ["Down", 0, 0.04],
            ].map(([label, x, y]) => (
              <Btn key={label} label={label} onPress={() => move(idx, x, y)} />
            ))}
          </Row>
          <Btn
            label="Move to bench"
            onPress={() => {
              update({ positions: g.positions.filter((_, i) => i !== idx) });
              pick(null);
            }}
          />
        </Card>
      )}
      <Card>
        <T bold>Substitutes · {subs.length}</T>
        {!subs.length && <T color={c.muted}>Extra players will appear here.</T>}
        <Row wrap>
          {subs.map((p) => (
            <Btn
              key={p.id}
              label={p.name}
              active={p.id === selected}
              onPress={() => assign(p.id)}
            />
          ))}
        </Row>
        {g.players
          .filter((p) => status(p, roster) === "Former player")
          .map((p) => (
            <T key={p.id}>{p.name} · Former player</T>
          ))}
        <Btn label="Reset formation" onPress={() => reset(g.formationName)} />
      </Card>
    </>
  );
}
