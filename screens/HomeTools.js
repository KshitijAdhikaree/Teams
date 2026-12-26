import React, { useMemo, useState } from "react";
import { View } from "react-native";
import {
  Avatar,
  Btn,
  Card,
  FormCard,
  Icon,
  Input,
  Row,
  T,
  useUI,
} from "../components/Kit";
import { DeckBanner, DeckAction, DeckChoices } from "../components/DeckUI";

import { saveLineup, savePlayer } from "../utils/storage";
import { generateBalancedTeams } from "../utils/teamGenerator";
import { teamColor } from "../utils/preferences";
import { Setup } from "./Matchday";

const statuses = ["Available", "Maybe", "Unavailable"];

function AttendanceTotals({ totals }) {
  const { c } = useUI();
  return (
    <Row style={{ gap: 6 }}>
      {statuses.map((status, i) => (
        <View
          key={status}
          style={{
            flex: 1,
            alignItems: "center",
            gap: 3,
            paddingVertical: 9,
            borderRadius: 14,
            backgroundColor: i === 0 ? c.tint : c.bg,
            borderWidth: 1,
            borderColor: c.line,
          }}
        >
          <T bold size={22} color={i === 0 ? c.green : c.ink}>
            {totals[i]}
          </T>
          <T
            bold
            size={12}
            color={i === 0 ? c.green : c.muted}
            adjustsFontSizeToFit
            numberOfLines={1}
          >
            {status}
          </T>
        </View>
      ))}
    </Row>
  );
}

export function Attendance() {
  const { sport, roster, c, busy, refresh, run, go } = useUI();
  const totals = statuses.map(
    (status) => roster.filter((p) => p.availability === status).length,
  );
  function mark(player, availability) {
    if (player.availability === availability) return;
    run(async () => {
      await savePlayer(sport, { ...player, availability });
      await refresh();
    });
  }
  return (
    <>
      {!roster.length ? (
        <FormCard icon="account-group-outline" title="Start your squad">
          <T color={c.muted}>Add players once and choose them in any sport.</T>
          <DeckAction
            label="Add players"
            icon="account-plus-outline"
            onPress={() => go("Roster")}
          />
        </FormCard>
      ) : (
        <>
          <FormCard
            icon="account-group-outline"
            title="Attendance"
            detail={
              roster.length + (roster.length === 1 ? " player" : " players")
            }
          >
            <AttendanceTotals totals={totals} />
            <Row>
              <Btn
                style={{ flex: 1 }}
                label="Manage roster"
                icon="account-edit-outline"
                onPress={() => go("Roster")}
              />
              <DeckAction
                label="Done"
                icon="check"
                style={{ paddingHorizontal: 16 }}
                disabled={busy}
                onPress={() => go("Home")}
              />
            </Row>
            <T color={c.muted} size={13}>
              Attendance saves automatically for this sport.
            </T>
          </FormCard>
          <View style={{ gap: 12 }}>
            {roster.map((player, index) => (
              <Card key={player.id} style={{ padding: 12, gap: 10 }}>
                <Row>
                  <Avatar p={player} index={index} />
                  <T bold style={{ flex: 1 }}>
                    {player.name}
                  </T>
                </Row>
                <DeckChoices
                  items={statuses}
                  labelPrefix={player.name + " · "}
                  proportional
                  disabled={busy}
                  value={player.availability}
                  change={(status) => mark(player, status)}
                />
              </Card>
            ))}
          </View>
        </>
      )}
    </>
  );
}

export function EventSetup({ tournament, seed }) {
  const { back } = useUI();
  const { sport, roster, games, config, c, busy, start, run, refresh, go } =
    useUI();
  const [count, setCount] = useState(
    seed?.teams.length || (tournament ? 4 : 2),
  );
  const [names, setNames] = useState(() =>
    Array.from(
      { length: 6 },
      (_, i) => seed?.teams[i]?.name || "Team " + String.fromCharCode(65 + i),
    ),
  );
  const [include, setInclude] = useState(false);
  const players = useMemo(
    () => roster.filter((p) => p.availability === "Available"),
    [roster],
  );
  const withPlayers = include && players.length >= count;
  const teams = useMemo(
    () => generateBalancedTeams(withPlayers ? players : [], count),
    [players, count, withPlayers],
  );
  const labels = names.slice(0, count).map((n) => n.trim());
  const valid =
    labels.every(Boolean) &&
    new Set(labels.map((n) => n.toLowerCase())).size === count;
  const resume =
    !seed &&
    games.find(
      (g) =>
        g.event &&
        (g.event.type !== "Match") === tournament &&
        g.event.fixtures.some((f) => !f.done),
    );
  function create(event) {
    run(async () => {
      const saved = await saveLineup(sport, {
        kind: "quick",
        mode: withPlayers ? "Balanced" : "Manual",
        event,
        name: tournament ? sport + " · " + event.type : labels.join(" vs "),
        teams: teams.map((t, i) => ({ ...t, name: labels[i] })),
        players: withPlayers ? players : [],
      });
      await refresh();
      start(saved.kind, saved);
    });
  }
  return (
    <>
      {resume && (
        <DeckBanner
          title={tournament ? "Resume tournament" : "Resume match"}
          icon="play"
          detail={resume.name}
          onPress={() => start(resume.kind, resume)}
        />
      )}
      <Card style={{ padding: 12, gap: 10 }}>
        <Row>
          <Icon name="account-group-outline" size={20} />
          <T bold size={16} style={{ flex: 1 }}>
            Teams
          </T>
        </Row>
        {tournament && (
          <DeckChoices items={[3, 4, 5, 6]} value={count} change={setCount} />
        )}
        {players.length >= count && (
          <DeckAction
            label={
              withPlayers
                ? "Use team names only"
                : "Balance " + players.length + " available players"
            }
            icon="account-group"
            onPress={() => setInclude(!include)}
          />
        )}
        {teams.map((team, i) => (
          <View key={team.id} style={{ gap: 4 }}>
            <Row>
              <View
                style={{
                  backgroundColor: teamColor(config, i),
                  borderWidth: 1,
                  borderColor: c.line,
                  width: 36,
                  height: 36,
                  borderRadius: 12,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <T
                  bold
                  color={
                    teamColor(config, i) === "#F6F9F8" ? "#10261E" : "white"
                  }
                >
                  {i + 1}
                </T>
              </View>
              <View style={{ flex: 1 }}>
                <Input
                  accessibilityLabel={"Team " + (i + 1)}
                  placeholder={"Team " + (i + 1)}
                  maxLength={40}
                  value={names[i]}
                  selectTextOnFocus
                  onChangeText={(text) =>
                    setNames((prev) => prev.map((n, j) => (j === i ? text : n)))
                  }
                />
              </View>
            </Row>
            {withPlayers && (
              <T color={c.muted} size={13}>
                {team.players.map((p) => p.name).join(", ")}
              </T>
            )}
          </View>
        ))}
        {!valid && <T color={c.red}>Give each team a different name.</T>}
      </Card>
      <Setup
        count={count}
        onCreate={create}
        disabled={busy || !valid}
        cancel={back}
      />
    </>
  );
}
