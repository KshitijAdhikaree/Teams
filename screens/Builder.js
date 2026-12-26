import React, { useState } from "react";
import { View } from "react-native";
import ExportPreview from "./ExportPreview";
import { teamColor } from "../utils/preferences";
import {
  T,
  Row,
  Btn,
  Card,
  Choices,
  Input,
  Title,
  useUI,
} from "../components/Kit";
import { saveLineup } from "../utils/storage";
import { getFormation } from "../utils/sports";
import { arrange, complete, generate, transfer } from "../utils/match";
import Players, { status } from "./Players";
import Pitch from "./Pitch";

export default function Builder() {
  const { game: g, update, run, close, scroll, refresh, go, c, busy } = useUI();
  const { options } = useUI();
  const [discard, setDiscard] = useState(false),
    [preview, setPreview] = useState(null);
  const quick = g.kind === "quick",
    count = g.count || g.teams.length || 2,
    valid = quick ? complete(g) : !!g.positions.length;
  function board() {
    const patch = { stage: "board", pendingSlot: null };
    if (quick && !g.teams.length)
      patch.teams = generate(g.players, count, g.mode);
    if (!quick && !g.positions.length)
      patch.positions = arrange(
        g.players,
        getFormation(g.sport, g.formationName).slots,
      );
    if (!quick && g.pendingSlot) {
      const incoming = g.players.find(
        (p) => !g.positions.some((pos) => pos.playerId === p.id),
      );
      if (incoming)
        patch.positions = [
          ...g.positions,
          { ...g.pendingSlot, playerId: incoming.id },
        ];
    }
    update(patch);
    scroll.current.scrollTo({ y: 0 });
  }
  if (preview)
    return (
      <ExportPreview
        game={g}
        settings={preview}
        change={setPreview}
        onClose={() => setPreview(null)}
      />
    );
  const heading = quick ? "Quick Teams" : "Lineup Manager";
  return (
    <>
      <Row style={{ justifyContent: "space-between" }}>
        <View style={{ flex: 1 }}>
          <Title
            hint={
              g.players.length +
              (g.players.length === 1 ? " player · " : " players · ") +
              g.sport
            }
          >
            {heading}
          </Title>
        </View>
        <Btn label="Exit" onPress={() => setDiscard(true)} />
      </Row>
      {discard && (
        <Card>
          <T bold>Discard unsaved changes?</T>
          <Row>
            <Btn label="Keep editing" onPress={() => setDiscard(false)} />
            <Btn danger label="Discard" onPress={close} />
          </Row>
        </Card>
      )}
      {g.stage === "pick" ? (
        <>
          {g.pendingSlot && (
            <T color={c.green}>Select or add a player for the open position.</T>
          )}
          <Players picker />
          {quick && (
            <Card>
              <T bold size={18}>
                Number of teams
              </T>
              <Choices
                items={[2, 3, 4, 5, 6]}
                value={count}
                change={(n) => update({ count: n, teams: [] })}
              />
              <T bold size={18}>
                How to split
              </T>
              <Choices
                items={["Random", "Balanced", "Manual"]}
                value={g.mode}
                change={(mode) => update({ mode, teams: [] })}
              />
              {g.mode === "Balanced" && <Ratings />}
              {g.mode === "Manual" && (
                <T color={c.muted}>Assign each player to a team yourself.</T>
              )}
              {count > g.players.length && (
                <T color={c.muted}>
                  Select at least {count} players for {count} teams.
                </T>
              )}
            </Card>
          )}
          <Btn
            primary
            disabled={g.players.length < (quick ? count : 1)}
            label={
              quick
                ? g.teams.length
                  ? "Review teams"
                  : g.mode === "Manual"
                    ? "Assign players"
                    : "Generate teams"
                : "Open field"
            }
            onPress={board}
          />
        </>
      ) : (
        <>
          <Btn
            icon="account-edit-outline"
            label="Change players"
            onPress={() => {
              update({ stage: "pick" });
              scroll.current.scrollTo({ y: 0 });
            }}
          />
          {quick ? <Teams /> : <Pitch />}
          <Card>
            <T bold size={18}>
              Match details
            </T>
            {Object.entries({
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
          </Card>
          {!valid && (
            <T color={c.red}>
              {quick
                ? "Assign everyone and give each team at least one player."
                : "Put a player on the field."}
            </T>
          )}
          <Row wrap>
            <Btn
              style={{ flex: 1 }}
              primary
              icon="bookmark-outline"
              disabled={!valid || busy}
              label={g.id ? "Save changes" : "Save game"}
              onPress={() =>
                run(async () => {
                  await saveLineup(g.sport, {
                    ...g,
                    name: g.name?.trim() || g.sport + " " + heading,
                  });
                  await refresh();
                  close();
                  go("Saved");
                })
              }
            />
            <Btn
              label="Share"
              icon="share-variant-outline"
              disabled={!valid || busy}
              onPress={() => {
                setPreview(options.sharing);
                scroll.current.scrollTo({ y: 0 });
              }}
            />
          </Row>
        </>
      )}
    </>
  );
}
function Ratings() {
  const { game: g, update, c } = useUI(),
    [show, setShow] = useState(false);
  return (
    <>
      <T color={c.muted}>
        Unrated players start at 3/5. Changes apply to this game only.
      </T>
      {g.players.length > 1 &&
        new Set(g.players.map((p) => p.skill)).size === 1 && (
          <T>All ratings match. Random works just as well.</T>
        )}
      {!!g.players.length && (
        <Btn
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
function Teams() {
  const { game: g, update, c, roster, wide, config } = useUI(),
    [chosen, pick] = useState(null);
  const unassigned = g.players.filter(
    (p) => !g.teams.some((t) => t.players.some((x) => x.id === p.id)),
  );
  function move(i, swap) {
    update({ teams: transfer(g.teams, chosen, i, swap) });
    pick(null);
  }
  return (
    <>
      {g.mode !== "Manual" && (
        <Btn
          icon="shuffle-variant"
          label="Reshuffle"
          onPress={() => {
            pick(null);
            update({ teams: generate(g.players, g.teams.length, g.mode) });
          }}
        />
      )}
      {!!unassigned.length && (
        <Card>
          <T bold>Unassigned · {unassigned.length}</T>
          {unassigned.map((p) => (
            <View key={p.id} style={{ gap: 6 }}>
              <T>
                {p.name} · {status(p, roster)}
              </T>
              <Row wrap>
                {g.teams.map((t, i) => (
                  <Btn
                    key={t.id}
                    label={t.name}
                    onPress={() => update({ teams: transfer(g.teams, p, i) })}
                  />
                ))}
              </Row>
            </View>
          ))}
        </Card>
      )}
      <T color={c.muted}>
        {chosen
          ? "Tap another player to swap, or choose a destination."
          : "Select a player to move or swap."}
      </T>
      <Row
        wrap
        style={{ alignItems: "flex-start", justifyContent: "space-between" }}
      >
        {g.teams.map((t, i) => (
          <Card
            key={t.id}
            style={{
              width: wide ? "49%" : "100%",
              borderTopWidth: 4,
              borderTopColor: teamColor(config, i),
            }}
          >
            <T size={19} bold>
              {t.name} · {t.players.length}
            </T>
            {chosen && !t.players.some((p) => p.id === chosen.id) && (
              <Btn
                primary
                label={"Move " + chosen.name + " here"}
                onPress={() => move(i)}
              />
            )}
            {t.players.map((p) => (
              <Btn
                key={p.id}
                active={chosen?.id === p.id}
                label={
                  (config.numbers && p.jersey ? "#" + p.jersey + " " : "") +
                  p.name +
                  (status(p, roster) === "Former player"
                    ? " · Former player"
                    : p.guest
                      ? " · Guest"
                      : "")
                }
                onPress={() =>
                  !chosen
                    ? pick(p)
                    : chosen.id === p.id
                      ? pick(null)
                      : move(i, p)
                }
              />
            ))}
          </Card>
        ))}
      </Row>
    </>
  );
}
