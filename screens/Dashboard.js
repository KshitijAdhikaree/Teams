import React, { useState } from "react";
import { View } from "react-native";
import {
  useUI,
  T,
  Row,
  Icon,
  Tap,
  Btn,
  Card,
  Title,
  Choices,
} from "../components/Kit";
import { duplicateLineup, deleteLineup } from "../utils/storage";

export default function Dashboard() {
  const { c, sport, roster, games, start, go, drafts, wide } = useUI();
  return (
    <>
      <View style={{ gap: 5 }}>
        <T size={13} bold color={c.green} style={{ letterSpacing: 1.5 }}>
          {sport.toUpperCase()}
        </T>
        <T bold size={wide ? 38 : 30}>
          Ready to play?
        </T>
      </View>
      <Row style={{ alignItems: "stretch", gap: 12 }}>
        {[
          [
            "quick",
            "Quick Teams",
            "shuffle-variant",
            "Split players into teams",
          ],
          ["field", "Lineup Manager", "strategy", "Arrange your formation"],
        ].map(([type, label, icon, hint], i) => (
          <Tap
            key={type}
            accessibilityLabel={label}
            onPress={() => start(type)}
            style={{
              flex: 1,
              backgroundColor: i ? "#123B34" : "#006A49",
              borderRadius: 22,
              overflow: "hidden",
              justifyContent: "flex-start",
              padding: wide ? 26 : 15,
              gap: 8,
            }}
          >
            <View
              style={{
                position: "absolute",
                width: 200,
                height: 200,
                right: -90,
                top: -70,
                borderWidth: 28,
                borderColor: "#FFFFFF0D",
                borderRadius: 100,
              }}
            />
            <Row
              style={{
                justifyContent: "space-between",
                marginBottom: wide ? 36 : 14,
              }}
            >
              <View
                style={{
                  backgroundColor: "#ffffff20",
                  borderRadius: 14,
                  padding: 10,
                }}
              >
                <Icon name={icon} color="#A4FFCF" size={28} />
              </View>
              <Icon name="arrow-top-right" color="white" />
            </Row>
            <T bold size={wide ? 26 : 20} color="white">
              {wide ? label : label.replace(" ", "\n")}
            </T>
            <T color="#D3F3E6" size={14}>
              {drafts[sport + ":" + type] ? "Resume draft" : hint}
            </T>
          </Tap>
        ))}
      </Row>
      <Card>
        <Row>
          <Icon name="account-group" />
          <View style={{ flex: 1 }}>
            <T bold size={17}>
              {roster.length} {roster.length === 1 ? "player" : "players"}
            </T>
            <T color={c.muted} size={13}>
              {roster.length
                ? roster.filter((p) => p.availability === "Available").length +
                  " available"
                : "Paste names to get started"}
            </T>
          </View>
          <Btn
            label={roster.length ? "Roster" : "Add players"}
            onPress={() => go("Roster")}
          />
        </Row>
      </Card>
      <Games recent />
    </>
  );
}
export function Games({ recent = false }) {
  const { c, sport, games, start, go, run, refresh } = useUI();
  const [filter, setFilter] = useState("All"),
    [remove, setRemove] = useState(null);
  const list = recent
    ? games.slice(0, 3)
    : games.filter(
        (g) =>
          filter === "All" || (g.kind === "quick") === (filter === "Teams"),
      );
  return (
    <>
      {recent ? (
        <Row style={{ justifyContent: "space-between" }}>
          <T bold size={20}>
            Recent games
          </T>
          <Tap onPress={() => go("Saved")}>
            <T color={c.green} bold>
              See all
            </T>
          </Tap>
        </Row>
      ) : (
        <>
          <Title>Saved games</Title>
          <Choices
            items={["All", "Teams", "Lineups"]}
            value={filter}
            change={setFilter}
          />
        </>
      )}
      {!list.length && (
        <Card style={{ alignItems: "center", padding: 28 }}>
          <Icon name="bookmark-outline" size={32} />
          <T bold>No games here yet</T>
          <T color={c.muted} style={{ textAlign: "center" }}>
            Save a team or lineup to play again.
          </T>
          {!recent && <Btn label="Start a game" onPress={() => go("Home")} />}
        </Card>
      )}
      {list.map((g) => (
        <Card key={g.id}>
          <Tap onPress={() => start(g.kind, g)}>
            <Row>
              <Icon
                name={g.kind === "quick" ? "shuffle-variant" : "strategy"}
              />
              <View style={{ flex: 1, gap: 4 }}>
                <T bold size={17}>
                  {g.name}
                </T>
                <T color={c.muted} size={13}>
                  {g.kind === "quick"
                    ? g.teams.length + " teams"
                    : g.formationName || "Lineup"}{" "}
                  · {g.players.length} {g.players.length === 1 ? "player" : "players"} ·{" "}
                  {new Date(g.updatedAt).toLocaleDateString()}
                </T>
              </View>
              <Icon name="chevron-right" />
            </Row>
          </Tap>
          {!recent &&
            (remove === g.id ? (
              <>
                <T>Delete this saved game?</T>
                <Row>
                  <Btn label="Cancel" onPress={() => setRemove(null)} />
                  <Btn
                    danger
                    label="Delete game"
                    onPress={() =>
                      run(async () => {
                        await deleteLineup(sport, g.id);
                        await refresh();
                        setRemove(null);
                      })
                    }
                  />
                </Row>
              </>
            ) : (
              <Row wrap>
                <Btn
                  label="Replay"
                  icon="replay"
                  onPress={() => start(g.kind, g, true)}
                />
                <Btn
                  label="Duplicate"
                  onPress={() =>
                    run(async () => {
                      await duplicateLineup(sport, g.id);
                      await refresh();
                    })
                  }
                />
                <Btn label="Delete" danger onPress={() => setRemove(g.id)} />
              </Row>
            ))}
        </Card>
      ))}
    </>
  );
}
