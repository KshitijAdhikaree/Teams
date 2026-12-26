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
  Input,
  Avatar,
} from "../components/Kit";
import { normalizePlayer, savePlayer, deletePlayers } from "../utils/storage";

const canon = (s) => s.trim().toLowerCase();
export function status(p, roster) {
  return p.guest
    ? "Guest"
    : !roster.some((r) => r.id === p.id)
      ? "Former player"
      : p.availability;
}
const availability = ["Available", "Maybe", "Unavailable"];
export default function Players({ picker = false }) {
  const { roster, c, game, update, run, refresh, sport, meta, start, scroll } =
    useUI();
  const [local, setLocal] = useState([]),
    [search, setSearch] = useState(""),
    [filter, setFilter] = useState("All");
  const [editor, edit] = useState(null),
    [paste, setPaste] = useState(false),
    [raw, setRaw] = useState(""),
    [saveNew, setSave] = useState(!picker),
    [confirm, setConfirm] = useState(false);
  const selected = picker ? game.players : local;
  function select(players) {
    if (picker)
      update({
        players,
        teams: [],
        positions: game.positions.filter((x) =>
          players.some((p) => p.id === x.playerId),
        ),
      });
    else setLocal(players);
  }
  function toggle(p) {
    select(
      selected.some((x) => x.id === p.id)
        ? selected.filter((x) => x.id !== p.id)
        : [...selected, p],
    );
  }
  function open(p) {
    edit(p);
    setConfirm(false);
    setPaste(false);
    scroll.current.scrollTo({ y: 0 });
  }
  const all = [
    ...selected,
    ...roster.filter((p) => !selected.some((x) => x.id === p.id)),
  ];
  const shown = all.filter(
    (p) =>
      canon(p.name).includes(canon(search)) &&
      (filter === "All" || p.availability === filter),
  );
  const names = raw
    .split(/[\n,;]+/)
    .map((n) => n.trim().replace(/^\d+[.)]\s+/, ""))
    .filter(Boolean);
  const unique = names.filter(
    (n, i) => names.findIndex((x) => canon(x) === canon(n)) === i,
  );
  const matches = unique.map((n) =>
    all.find((p) => canon(p.name) === canon(n)),
  );
  async function add() {
    const next = [...selected];
    for (const [i, name] of unique.entries()) {
      let p = matches[i];
      if (!p)
        p = saveNew
          ? await savePlayer(sport, { name })
          : normalizePlayer({ name, guest: true });
      if (!next.some((x) => x.id === p.id)) next.push(p);
    }
    await refresh();
    select(next);
    setRaw("");
    setPaste(false);
  }
  if (editor) {
    const field = (label, k) => (
      <Input
        key={k}
        label={label}
        value={String(editor[k] || "")}
        onChangeText={(v) => edit({ ...editor, [k]: v })}
      />
    );
    return (
      <Card>
        <Title>{editor.id ? "Edit player" : "Add player"}</Title>
        {field("Name", "name")}
        {field("Jersey number", "jersey")}
        <T bold>Position</T>
        <Choices
          items={meta.positions}
          value={editor.position}
          change={(position) => edit({ ...editor, position })}
        />
        <T bold>Skill · {editor.skill}/5</T>
        <Choices
          items={[1, 2, 3, 4, 5]}
          value={editor.skill}
          change={(skill) => edit({ ...editor, skill })}
        />
        <T bold>Availability</T>
        <Choices
          items={availability}
          value={editor.availability}
          change={(a) => edit({ ...editor, availability: a })}
        />
        {field("Contact", "contact")}
        {field("Notes", "notes")}
        <Btn
          primary
          label="Save player"
          disabled={!editor.name?.trim()}
          onPress={() =>
            run(async () => {
              const p = await savePlayer(sport, {
                ...editor,
                name: editor.name.trim(),
              });
              await refresh();
              select(
                selected.some((x) => x.id === p.id)
                  ? selected.map((x) => (x.id === p.id ? p : x))
                  : picker
                    ? [...selected, p]
                    : selected,
              );
              edit(null);
            })
          }
        />
        <Btn label="Cancel" onPress={() => edit(null)} />
      </Card>
    );
  }
  return (
    <>
      {!picker && (
        <Title hint={sport + " · " + roster.length + (roster.length === 1 ? " player" : " players")}>Roster</Title>
      )}
      <Row wrap>
        <Btn
          icon="account-plus-outline"
          label="Add player"
          onPress={() => open({ skill: 3, availability: "Available" })}
        />
        <Btn
          icon="clipboard-text-outline"
          label={paste ? "Close paste" : "Paste names"}
          active={paste}
          onPress={() => setPaste(!paste)}
        />
      </Row>
      {paste && (
        <Card>
          <Input
            multiline
            style={{ minHeight: 110, textAlignVertical: "top" }}
            placeholder="One name per line or separated by commas"
            value={raw}
            onChangeText={setRaw}
          />
          <T bold>
            {unique.length - matches.filter(Boolean).length} new ·{" "}
            {matches.filter(Boolean).length} existing ·{" "}
            {names.length - unique.length} repeated
          </T>
          {unique.map((name, i) => (
            <T key={name} color={c.muted}>
              {name} ·{" "}
              {matches[i]
                ? "Use existing player"
                : saveNew
                  ? "Add to roster"
                  : "Guest"}
            </T>
          ))}
          {names.length !== unique.length || matches.some(Boolean) ? (
            <T>
              For different people with the same name, add a surname or initial
              above.
            </T>
          ) : null}
          {picker && (
            <Btn
              active={saveNew}
              icon={saveNew ? "checkbox-marked" : "checkbox-blank-outline"}
              label="Save newcomers to roster"
              onPress={() => setSave(!saveNew)}
            />
          )}
          <Btn
            primary
            label={unique.length === 1 ? "Add 1 player" : "Add " + unique.length + " players"}
            disabled={!unique.length}
            onPress={() => run(add)}
          />
        </Card>
      )}
      {all.length > 0 ? (
        <>
          <Input
            placeholder="Search players"
            value={search}
            onChangeText={setSearch}
          />
          <Choices
            items={["All", ...availability]}
            value={filter}
            change={setFilter}
          />
          <Row wrap>
            <T bold>{selected.length} selected</T>
            <Btn
              label="Select all shown"
              onPress={() =>
                select([
                  ...new Map(
                    [...selected, ...shown].map((p) => [p.id, p]),
                  ).values(),
                ])
              }
            />
            {!!selected.length && (
              <Btn label="Clear" onPress={() => select([])} />
            )}
          </Row>
          {!picker && selected.length > 0 && (
            <Card>
              <Row wrap>
                <Btn
                  label="Quick Teams"
                  onPress={() => start("quick", null, false, selected)}
                />
                <Btn
                  label="Lineup Manager"
                  onPress={() => start("field", null, false, selected)}
                />
              </Row>
              {confirm ? (
                <>
                  <T>
                    Remove {selected.length} from the roster? Saved games keep
                    their names and positions.
                  </T>
                  <Row>
                    <Btn label="Cancel" onPress={() => setConfirm(false)} />
                    <Btn
                      danger
                      label="Confirm removal"
                      onPress={() =>
                        run(async () => {
                          await deletePlayers(
                            sport,
                            selected.map((p) => p.id),
                          );
                          await refresh();
                          select([]);
                          setConfirm(false);
                        })
                      }
                    />
                  </Row>
                </>
              ) : (
                <Btn
                  danger
                  label="Remove selected"
                  onPress={() => setConfirm(true)}
                />
              )}
            </Card>
          )}
          <Card>
            {!shown.length && <T>No matching players</T>}
            {shown.map((p, i) => {
              const checked = selected.some((x) => x.id === p.id);
              return (
                <Row key={p.id}>
                  <Tap
                    accessibilityLabel={p.name}
                    accessibilityState={{ selected: checked }}
                    onPress={() => toggle(p)}
                    style={{ flex: 1 }}
                  >
                    <Row>
                      <Icon
                        name={
                          checked ? "checkbox-marked" : "checkbox-blank-outline"
                        }
                        color={checked ? c.green : c.muted}
                      />
                      <Avatar p={p} index={i} />
                      <View style={{ flex: 1 }}>
                        <T bold>{p.name}</T>
                        <T color={c.muted} size={13}>
                          {[p.position, status(p, roster), p.skill + "/5"]
                            .filter(Boolean)
                            .join(" · ")}
                        </T>
                      </View>
                    </Row>
                  </Tap>
                  {!picker && (
                    <Tap
                      style={{ width: 44, alignItems: "center" }}
                      accessibilityLabel={"Edit " + p.name}
                      onPress={() => open(p)}
                    >
                      <Icon name="pencil-outline" />
                    </Tap>
                  )}
                </Row>
              );
            })}
          </Card>
        </>
      ) : (
        <Card>
          <T bold>Start your squad</T>
          <T color={c.muted}>
            Paste a list of names or add your first player above.
          </T>
        </Card>
      )}
    </>
  );
}
