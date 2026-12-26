import React, { useState } from "react";
import { Animated, StyleSheet, View, useWindowDimensions } from "react-native";
import {
  useUI,
  useBackAction,
  T,
  Row,
  Icon,
  Tap,
  Btn,
  Card,
} from "../components/Kit";
import { DeckBanner, SectionHeading } from "../components/DeckUI";
import LineupButton from "./LineupButton";
import { Stats } from "./Matchday";
import { duplicateLineup, deleteLineup } from "../utils/storage";

import { ActionFinish, Medallion } from "../components/CardFinish";
import SportCarousel, { faceInset } from "./SportCarousel";

const iconFor = {
  quick: "shuffle-variant",
  field: "strategy",
  tournament: "trophy",
  scoreboard: "scoreboard-outline",
  attendance: "account-group",
};

function HomeCard({ type, label, detail, onPress, height, strip }) {
  const { wide, c, accentFade } = useUI();
  const { width } = useWindowDimensions();
  const attendance = type === "attendance";
  const horizontal = !strip && (attendance || width >= 840);
  const colors = c.accent;
  const compact = height < 120 || strip;
  const tiny = height < 94 && !horizontal;
  const large = wide && height >= 138 && !strip;
  const padding = strip ? 6 : large ? 20 : width < 370 ? 10 : 14;
  const iconSize = tiny ? 15 : large ? 30 : compact ? 20 : 24;
  const badge = (palette) => (
    <Medallion colors={palette} small={!large}>
      <Icon name={iconFor[type]} color={palette[2]} size={iconSize} />
    </Medallion>
  );
  const showDetail = !strip && (attendance || height >= 104);
  const shadow = {
    textShadowColor: "#00162699",
    textShadowRadius: 3,
    textShadowOffset: { width: 0, height: 1 },
  };
  return (
    <Tap
      accessibilityLabel={label}
      accessibilityHint={detail}
      onPress={onPress}
      style={{
        ...(!attendance || strip ? { flex: 1 } : {}),
        ...(horizontal && { flexDirection: "row", alignItems: "center" }),
        height,
        backgroundColor: colors[2],
        borderRadius: 21,
        overflow: "hidden",
        justifyContent: horizontal ? "flex-start" : "center",
        paddingLeft: padding,
        paddingRight: horizontal && attendance ? "24%" : padding,
        gap: horizontal ? 12 : tiny ? 2 : compact ? 5 : 10,
      }}
    >
      <ActionFinish
        colors={colors}
        type={type}
        wide={large}
        horizontal={horizontal}
      />
      {accentFade && (
        <Animated.View
          pointerEvents="none"
          aria-hidden
          style={[
            StyleSheet.absoluteFill,
            {
              opacity: accentFade.opacity,
              backgroundColor: accentFade.colors[2],
            },
          ]}
        >
          <ActionFinish
            previous
            colors={accentFade.colors}
            type={type}
            wide={large}
            horizontal={horizontal}
          />
        </Animated.View>
      )}
      <View style={{ alignSelf: horizontal ? "center" : "flex-start" }}>
        {badge(colors)}
        {accentFade && (
          <Animated.View
            pointerEvents="none"
            aria-hidden
            style={[StyleSheet.absoluteFill, { opacity: accentFade.opacity }]}
          >
            {badge(accentFade.colors)}
          </Animated.View>
        )}
      </View>
      <View style={{ gap: compact ? 1 : 3, flexShrink: 1 }}>
        <T
          bold
          size={
            tiny || strip ? 13 : large ? 22 : wide ? 19 : width < 370 ? 15 : 17
          }
          color="white"
          style={shadow}
        >
          {label}
        </T>
        {showDetail && (
          <T
            size={large ? 15 : width < 370 ? 12 : 13}
            color="#FFFFFFED"
            style={shadow}
          >
            {detail}
          </T>
        )}
      </View>
    </Tap>
  );
}

export default function Dashboard({ choose, viewport }) {
  const { start, wide, deckOpen, openTool, options, roster, c } = useUI();
  const { width, height } = useWindowDimensions();
  const room = Math.floor(viewport || height - 124) - 16;
  const strip = room < 400 && width >= 480;
  const tight = room < 525;
  const gap = tight ? 9 : wide ? 18 : 14;
  const favorites = options.favorites.length;
  const inset = favorites ? faceInset : 0;
  const sectionSpace = strip ? 30 : tight ? 36 : wide ? 62 : 54;
  const usable = room - inset - (strip ? sectionSpace : 2 * sectionSpace + gap);
  const attendanceHeight = Math.max(
    58,
    Math.min(102, Math.floor(usable * 0.17)),
  );
  const cardHeight = Math.max(
    strip ? 64 : 72,
    Math.min(
      wide ? 212 : 180,
      Math.floor(strip ? usable / 2 : (usable - attendanceHeight) / 3),
    ),
  );
  const row = { flexDirection: "row", gap };
  const sectionHeader = (title) => (
    <Row style={{ height: sectionSpace, gap: 12 }}>
      <T
        accessibilityRole="header"
        bold
        size={strip ? 13 : tight ? 17 : wide ? 24 : 20}
      >
        {title}
      </T>
      {!strip && (
        <View style={{ height: 1, flex: 1, backgroundColor: c.line }} />
      )}
    </Row>
  );
  const available = roster.filter((p) => p.availability === "Available").length;
  const actions = [
    ["quick", "Quick Teams", "Divide players", () => start("quick")],
    ["field", "Lineup Manager", "Position players", () => start("field")],
    ["tournament", "Tournament", "Plan fixtures", () => openTool("Tournament")],
    [
      "scoreboard",
      "Scoreboard",
      "Track live scores",
      () => openTool("Scoreboard"),
    ],
    [
      "attendance",
      "Who’s Playing?",
      roster.length
        ? available + " of " + roster.length + " available"
        : "Add players to your roster",
      () => openTool("Attendance"),
    ],
  ];
  const cards = actions.map(([type, label, detail, onPress]) => (
    <HomeCard
      key={type}
      type={type}
      label={label}
      detail={detail}
      onPress={onPress}
      strip={strip}
      height={!strip && type === "attendance" ? attendanceHeight : cardHeight}
    />
  ));
  return (
    <>
      <SportCarousel choose={choose} height={cardHeight} headingSpace={0} />
      {!deckOpen && (
        <View>
          {strip ? (
            <>
              <View style={row}>
                <View style={{ flex: 4, marginRight: gap * 3 }}>
                  {sectionHeader("Game day tools")}
                </View>
                <View style={{ flex: 1 }}>{sectionHeader("Attendance")}</View>
              </View>
              <View style={row}>{cards}</View>
            </>
          ) : (
            <>
              {sectionHeader("Game day tools")}
              <View style={[row, { marginBottom: gap }]}>
                {cards.slice(0, 2)}
              </View>
              <View style={row}>{cards.slice(2, 4)}</View>
              {sectionHeader("Attendance")}
              {cards[4]}
            </>
          )}
        </View>
      )}
    </>
  );
}
const tabs = {
  All: "view-grid-outline",
  Teams: "account-group-outline",
  Lineups: "strategy",
  Stats: "chart-bar",
};

export function Games() {
  const { c, games, start, savedTab: filter, setSavedTab, scroll } = useUI();
  const [menu, setMenu] = useState(null);
  const [remove, setRemove] = useState(false);
  useBackAction(!!menu, () => (remove ? setRemove(false) : setMenu(null)));
  function change(tab) {
    setMenu(null);
    setRemove(false);
    setSavedTab(tab);
    scroll.current?.scrollTo({ y: 0, animated: false });
  }
  const list = games.filter(
    (g) => filter === "All" || (g.kind === "quick") === (filter === "Teams"),
  );
  const teams = games.filter((g) => g.kind === "quick").length;
  const lineups = games.length - teams;
  return (
    <>
      <DeckBanner
        hero
        title="Saved games"
        icon="bookmark"
        detail={
          teams +
          (teams === 1 ? " team split" : " team splits") +
          " · " +
          lineups +
          (lineups === 1 ? " lineup" : " lineups")
        }
      />
      <Row
        style={{
          gap: 4,
          backgroundColor: c.card,
          padding: 4,
          borderWidth: 1,
          borderColor: c.line,
          borderRadius: 19,
        }}
      >
        {Object.entries(tabs).map(([name, icon]) => {
          const active = filter === name;
          return (
            <Tap
              key={name}
              accessibilityLabel={name}
              accessibilityState={{ selected: active }}
              onPress={() => change(name)}
              style={{
                flex: 1,
                alignItems: "center",
                borderRadius: 15,
                gap: 4,
                paddingVertical: 8,
                backgroundColor: active ? c.primary : c.card,
              }}
            >
              <Icon name={icon} color={active ? "white" : c.muted} size={21} />
              <T bold size={12} color={active ? "white" : c.muted}>
                {name}
              </T>
            </Tap>
          );
        })}
      </Row>
      {filter === "Stats" ? (
        <Stats />
      ) : (
        <>
          <Row style={{ justifyContent: "space-between" }}>
            <SectionHeading>
              {filter === "All" ? "All games" : filter}
            </SectionHeading>
            <T size={12} color={c.muted}>
              {list.length} saved
            </T>
          </Row>
          {!list.length && (
            <Card style={{ alignItems: "center", padding: 20 }}>
              <Icon name={tabs[filter]} size={34} />
              <T bold size={18}>
                No {filter === "All" ? "games" : filter.toLowerCase()} saved yet
              </T>
              <T color={c.muted} style={{ textAlign: "center" }}>
                Save{" "}
                {filter === "Lineups"
                  ? "a formation"
                  : filter === "Teams"
                    ? "a team split"
                    : "a team split or lineup"}{" "}
                to play again.
              </T>
              {filter !== "Lineups" && (
                <Btn
                  primary
                  icon="shuffle-variant"
                  label="Quick Teams"
                  onPress={() => start("quick")}
                />
              )}
              {filter !== "Teams" && (
                <Btn
                  primary
                  icon="strategy"
                  label="Lineup Manager"
                  onPress={() => start("field")}
                />
              )}
            </Card>
          )}
          {list.map((g) => (
            <SavedGame
              key={g.id}
              g={g}
              expanded={menu === g.id}
              toggle={() => {
                setMenu(menu === g.id ? null : g.id);
                setRemove(false);
              }}
              remove={remove}
              confirm={setRemove}
            />
          ))}
        </>
      )}
    </>
  );
}

function SavedGame({ g, expanded, toggle, remove, confirm }) {
  const { c, sport, start, run, refresh, busy } = useUI();
  const field = g.kind === "field",
    event = g.event,
    match = event?.type === "Match";
  const icon = event
    ? match
      ? "scoreboard-outline"
      : "trophy-outline"
    : field
      ? "strategy"
      : "shuffle-variant";
  const type = event
    ? match
      ? "Match"
      : event.type
    : field
      ? "Lineup"
      : "Teams";
  const done = event?.fixtures.filter((f) => f.done).length;
  const finished = event && done === event.fixtures.length;
  const open = () => start(g.kind, g);
  const info = [
    field ? g.formationName : g.teams.length + " teams",
    g.players.length
      ? g.players.length + (g.players.length === 1 ? " player" : " players")
      : null,
    field && g.players.length > g.positions.length
      ? g.players.length - g.positions.length + " on bench"
      : null,
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <Card style={{ padding: 13, gap: 9 }}>
      <Row style={{ gap: 6 }}>
        <Tap
          onPress={open}
          accessibilityLabel={"Open " + g.name}
          style={{ flex: 1 }}
        >
          <Row>
            <View
              style={{
                width: 44,
                height: 44,
                borderRadius: 15,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: c.tint,
              }}
            >
              <Icon name={icon} size={24} />
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <T size={12} bold color={c.green}>
                {type} · {new Date(g.updatedAt).toLocaleDateString()}
              </T>
              <T bold size={18} numberOfLines={2}>
                {g.name}
              </T>
              <T size={13} color={c.muted}>
                {info}
              </T>
            </View>
          </Row>
        </Tap>
        <Tap
          accessibilityLabel={"More options for " + g.name}
          accessibilityState={{ expanded }}
          onPress={toggle}
          style={{
            width: 44,
            alignItems: "center",
            borderRadius: 14,
            backgroundColor: expanded ? c.tint : undefined,
          }}
        >
          <Icon name={expanded ? "close" : "dots-horizontal"} />
        </Tap>
      </Row>
      {event && (
        <Tap
          onPress={open}
          style={{ backgroundColor: c.tint, borderRadius: 13, padding: 10 }}
        >
          <Row style={{ gap: 6 }}>
            <Icon
              name={finished ? "check-circle-outline" : "play-circle-outline"}
              size={19}
            />
            <T color={c.green} bold size={13} style={{ flex: 1 }}>
              {match
                ? (finished ? "Final" : "Resume") +
                  " · " +
                  (g.teams[0]?.name || "Us") +
                  " " +
                  event.fixtures[0].score.join(" – ") +
                  " " +
                  (g.teams[1]?.name || g.opponent || "Opponent")
                : (finished ? "Complete" : "Resume") +
                  " · " +
                  done +
                  "/" +
                  event.fixtures.length +
                  " matches" +
                  (event.champion != null
                    ? " · " + g.teams[event.champion].name + " win"
                    : "")}
            </T>
            <Icon name="chevron-right" size={17} />
          </Row>
        </Tap>
      )}
      <Row style={{ gap: 7 }}>
        {field && !event ? (
          <Btn
            active
            style={{ flex: 1, paddingHorizontal: 4 }}
            icon="strategy"
            label="Edit lineup"
            onPress={open}
          />
        ) : (
          g.players.length > 0 && <LineupButton compact game={g} />
        )}
        <Btn
          style={{ flex: 1, paddingHorizontal: 4 }}
          label="Replay"
          icon="replay"
          onPress={() => start(g.kind, g, true)}
        />
      </Row>
      {expanded &&
        (remove ? (
          <>
            <T bold>Delete this saved game?</T>
            <Row wrap>
              <Btn label="Cancel" onPress={() => confirm(false)} />
              <Btn
                danger
                icon="trash-can-outline"
                disabled={busy}
                label="Delete game"
                onPress={() =>
                  run(async () => {
                    await deleteLineup(sport, g.id);
                    await refresh();
                    toggle();
                  })
                }
              />
            </Row>
          </>
        ) : (
          <>
            {field && !event && <LineupButton game={g} />}
            <Row wrap>
              <Btn
                label="Duplicate"
                icon="content-copy"
                disabled={busy}
                onPress={() =>
                  run(async () => {
                    await duplicateLineup(sport, g.id);
                    await refresh();
                    toggle();
                  })
                }
              />
              <Btn
                danger
                label="Delete"
                icon="trash-can-outline"
                onPress={() => confirm(true)}
              />
            </Row>
          </>
        ))}
    </Card>
  );
}
