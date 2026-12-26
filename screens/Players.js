import React, { useState } from "react";
import * as ImagePicker from "expo-image-picker";
import * as Manipulator from "expo-image-manipulator";
import * as Picker from "expo-document-picker";
import * as FS from "expo-file-system/legacy";
import Papa from "papaparse";
import QRCode from "react-native-qrcode-svg";
import { PanResponder, Platform, View } from "react-native";
import {
  useUI,
  useBackAction,
  T,
  Row,
  Icon,
  Tap,
  Btn,
  Card,
  FormCard,
  Input,
  Avatar,
} from "../components/Kit";
import { Medallion } from "../components/CardFinish";
import { DeckAction, DeckChoices, SectionHeading } from "../components/DeckUI";
import { normalizePlayer, savePlayer, deletePlayers } from "../utils/storage";

const canon = (s) => s.trim().toLowerCase();
export function status(p, roster) {
  return p.guest
    ? "Guest"
    : !roster.some((r) => r.id === p.id)
      ? "Former player"
      : p.availability;
}
function SwipeRow({ children, edit, remove }) {
  const pan = PanResponder.create({
    onMoveShouldSetPanResponder: (_, s) =>
      Math.abs(s.dx) > 20 && Math.abs(s.dx) > Math.abs(s.dy) * 2,
    onPanResponderRelease: (_, s) => {
      if (s.dx > 65) edit();
      if (s.dx < -65) remove();
    },
  });
  return (
    <View
      {...pan.panHandlers}
      style={Platform.OS === "web" ? { touchAction: "pan-y" } : undefined}
    >
      {children}
    </View>
  );
}
const availability = ["Available", "Maybe", "Unavailable"];
export default function Players({ picker = false, onEditingChange }) {
  const {
    roster,
    c,
    busy,
    game,
    update,
    run,
    refresh,
    sport,
    meta,
    start,
    scroll,
  } = useUI();
  const [local, setLocal] = useState([]),
    [search, setSearch] = useState(""),
    [filter, setFilter] = useState("All");
  const [editor, edit] = useState(null),
    [paste, setPaste] = useState(false),
    [raw, setRaw] = useState(""),
    [saveNew, setSave] = useState(!picker),
    [confirm, setConfirm] = useState(false);
  const quick = picker && game.kind === "quick";
  const [filters, showFilters] = useState(false);
  const [qr, showQR] = useState(false);
  const [details, showDetails] = useState(false);
  const [ratings, showRatings] = useState(false);
  useBackAction(
    !!editor || paste || filters,
    () => {
      if (editor) {
        edit(null);
        onEditingChange?.("");
      } else if (paste) setPaste(false);
      else {
        showFilters(false);
        setSearch("");
        setFilter("All");
      }
      scroll.current?.scrollTo({ y: 0, animated: false });
    },
    4,
  );
  async function photo() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
    });
    if (result.canceled) return;
    const image = await Manipulator.manipulateAsync(
      result.assets[0].uri,
      [{ resize: { width: 96, height: 96 } }],
      { base64: true, compress: 0.65, format: Manipulator.SaveFormat.JPEG },
    );
    edit({ ...editor, photo: "data:image/jpeg;base64," + image.base64 });
  }
  async function csv() {
    const pick = await Picker.getDocumentAsync({
      type: Platform.OS === "web" ? "text/csv" : "*/*",
      base64: false,
    });
    if (pick.canceled) return;
    const file = pick.assets[0];
    if (file.size > 1000000 || !file.name.toLowerCase().endsWith(".csv"))
      throw Error("Choose a CSV under 1 MB.");
    const body =
      Platform.OS === "web"
        ? await file.file.text()
        : await FS.readAsStringAsync(file.uri);
    const { data, errors } = Papa.parse(body, {
      skipEmptyLines: "greedy",
      delimitersToGuess: [",", ";", "\t"],
    });
    if (!data.length || errors.some((e) => e.type === "Quotes"))
      throw Error("Check the CSV format.");
    const index = data[0].findIndex((x) =>
      /^(player( name)?|name)$/i.test(x.trim()),
    );
    const names = data
      .slice(index < 0 ? 0 : 1)
      .map((row) => row[Math.max(0, index)]?.trim())
      .filter(Boolean);
    if (names.some((n) => /[,;\n]/.test(n)))
      throw Error("Use names without commas or semicolons.");
    setRaw(names.join("\n"));
  }
  const PlayerAction = picker && !quick ? DeckAction : Btn;
  // Guests have no roster entry to return to when their checkbox is cleared.
  const [pool, setPool] = useState(() => (quick ? game.players : []));
  const selected = picker ? game.players : local;
  function select(players) {
    setConfirm(false);
    if (quick)
      setPool((old) => [
        ...new Map([...old, ...players].map((p) => [p.id, p])).values(),
      ]);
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
    onEditingChange?.(p.id ? "Edit player" : "Add player");
    showDetails(!!(p.contact || p.notes));
    showRatings(!!(p.attack || p.defense));
    setConfirm(false);
    setPaste(false);
    scroll.current.scrollTo({ y: 0 });
  }
  const all = quick
    ? [
        ...new Map(
          [...roster, ...pool, ...selected].map((p) => [p.id, p]),
        ).values(),
      ]
    : [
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
    if (quick) scroll.current?.scrollTo({ y: 0, animated: false });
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
    const closeEditor = () => {
      edit(null);
      onEditingChange?.("");
      scroll.current?.scrollTo({ y: 0, animated: false });
    };
    return (
      <>
        <FormCard
          icon="account-outline"
          title="Player details"
          detail="All sports"
        >
          <Row>
            {editor.photo || editor.name?.trim() || editor.jersey ? (
              <Avatar p={editor} />
            ) : (
              <Medallion small colors={c.accent}>
                <Icon name="account" size={21} color={c.accent[2]} />
              </Medallion>
            )}
            <View style={{ flex: 1 }}>{field("Name", "name")}</View>
          </Row>
          <Row wrap style={{ gap: 6 }}>
            <Btn
              icon="camera-outline"
              label={editor.photo ? "Change photo" : "Add photo"}
              disabled={busy}
              onPress={() => run(photo)}
            />
            {!!editor.photo && (
              <Btn
                danger
                label="Remove photo"
                disabled={busy}
                onPress={() => edit({ ...editor, photo: "" })}
              />
            )}
          </Row>
          {field("Jersey number", "jersey")}
        </FormCard>
        <FormCard
          icon="tshirt-crew-outline"
          title="Playing profile"
          detail={sport}
        >
          <T bold>Availability</T>
          <DeckChoices
            proportional
            items={availability}
            value={editor.availability}
            change={(availability) => edit({ ...editor, availability })}
          />
          <T bold>Position</T>
          <Row wrap style={{ gap: 6 }}>
            {meta.positions.map((position) => {
              const active = editor.position === position;
              return (
                <Tap
                  key={position}
                  accessibilityLabel={position}
                  accessibilityState={{ selected: active }}
                  onPress={() =>
                    edit({ ...editor, position: active ? "" : position })
                  }
                  style={{
                    flexGrow: 1,
                    paddingHorizontal: 10,
                    borderRadius: 14,
                    alignItems: "center",
                    borderWidth: 1,
                    borderColor: active ? c.accent[1] : c.line,
                    backgroundColor: active ? c.accent[2] : c.bg,
                  }}
                >
                  <T bold size={13} color={active ? "white" : c.ink}>
                    {position}
                  </T>
                </Tap>
              );
            })}
          </Row>
          <T bold>Skill · {editor.skill}/5</T>
          <DeckChoices
            items={[1, 2, 3, 4, 5]}
            value={editor.skill}
            labelPrefix="Skill "
            change={(skill) => edit({ ...editor, skill })}
          />
          <Tap
            accessibilityLabel="Attack & defense"
            onPress={() => showRatings(!ratings)}
            accessibilityState={{ expanded: ratings }}
          >
            <Row>
              <Icon name="tune-variant" />
              <T bold style={{ flex: 1 }}>
                Attack & defense
              </T>
              <Icon name={ratings ? "chevron-up" : "chevron-down"} />
            </Row>
          </Tap>
          {ratings &&
            ["attack", "defense"].map((key) => (
              <View key={key} style={{ gap: 6 }}>
                <T bold>{key === "attack" ? "Attack" : "Defense"} · optional</T>
                <DeckChoices
                  items={["Auto", 1, 2, 3, 4, 5]}
                  labelPrefix={key + " "}
                  value={editor[key] || "Auto"}
                  change={(v) =>
                    edit({ ...editor, [key]: v === "Auto" ? undefined : v })
                  }
                />
              </View>
            ))}
        </FormCard>
        <Card style={{ padding: 12, gap: 10 }}>
          <Tap
            accessibilityLabel="Contact & notes"
            onPress={() => showDetails(!details)}
            accessibilityState={{ expanded: details }}
          >
            <Row>
              <Icon name="card-account-details-outline" size={20} />
              <T bold style={{ flex: 1 }}>
                Contact & notes
              </T>
              <Icon
                name={details ? "chevron-up" : "chevron-down"}
                color={c.muted}
              />
            </Row>
          </Tap>
          {details && (
            <>
              {field("Contact", "contact")}
              {field("Notes", "notes")}
            </>
          )}
        </Card>
        <Row>
          <Btn label="Cancel" disabled={busy} onPress={closeEditor} />
          <DeckAction
            icon="check"
            style={{ flex: 1 }}
            label="Save player"
            disabled={busy || !editor.name?.trim()}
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
                closeEditor();
              })
            }
          />
        </Row>
      </>
    );
  }
  const filterControls = (
    <>
      <Input
        placeholder="Search players"
        value={search}
        onChangeText={setSearch}
      />
      <DeckChoices
        proportional
        items={["All", ...availability]}
        value={filter}
        change={setFilter}
      />
    </>
  );
  const actions = (
    <>
      {quick ? (
        <Row>
          <Icon name="account-group-outline" />
          <T bold size={18} style={{ flex: 1 }}>
            Players
          </T>
          {!!all.length && (
            <Tap
              accessibilityLabel="Search and filter"
              accessibilityState={{ expanded: filters }}
              onPress={() => {
                if (filters) {
                  setSearch("");
                  setFilter("All");
                }
                showFilters(!filters);
              }}
              style={{
                alignItems: "center",
                width: 44,
                borderRadius: 14,
                backgroundColor: c.tint,
              }}
            >
              <Icon name={filters ? "close" : "magnify"} />
            </Tap>
          )}
        </Row>
      ) : (
        picker && <SectionHeading>Players</SectionHeading>
      )}
      <Row wrap>
        <PlayerAction
          style={{ flex: 1, paddingHorizontal: 4 }}
          icon="account-plus-outline"
          label="Add player"
          onPress={() => open({ skill: 3, availability: "Available" })}
        />
        <PlayerAction
          style={{ flex: 1, paddingHorizontal: 4 }}
          icon={paste ? "close" : "clipboard-text-outline"}
          label={paste ? "Close paste" : "Paste names"}
          onPress={() => setPaste(!paste)}
        />
      </Row>
      {!picker && !!roster.length && filterControls}
    </>
  );
  return (
    <>
      {picker ? (
        actions
      ) : (
        <FormCard
          icon="account-group-outline"
          title="Shared roster"
          detail={
            roster.length
              ? roster.filter((p) => p.availability === "Available").length +
                " of " + roster.length + " available"
              : "All sports"
          }
        >
          {actions}
        </FormCard>
      )}
      {paste && (
        <FormCard title="Import players" icon="file-delimited-outline">
          <Btn
            label="Import CSV"
            icon="file-delimited-outline"
            onPress={() => run(csv)}
          />
          <T size={13} color={c.muted}>
            Export Excel as CSV with a Name column, or paste a column of names.
          </T>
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
              label="Save newcomers to shared roster"
              onPress={() => setSave(!saveNew)}
            />
          )}
          <DeckAction
            icon="account-multiple-plus"
            label={
              unique.length === 1
                ? "Add 1 player"
                : "Add " + unique.length + " players"
            }
            disabled={!unique.length}
            onPress={() => run(add)}
          />
        </FormCard>
      )}
      {all.length > 0 ? (
        <>
          {picker && (!quick || filters) && filterControls}
          <Row wrap style={{ gap: 6 }}>
            <T bold color={c.green} size={13} style={{ flex: 1 }}>
              {quick ? shown.length + " shown" : selected.length + " selected"}
            </T>
            <Btn
              icon={quick ? "check-all" : undefined}
              label={
                quick
                  ? filters
                    ? "Select shown"
                    : "Select all"
                  : "Select all shown"
              }
              disabled={
                !shown.length ||
                shown.every((p) => selected.some((s) => s.id === p.id))
              }
              style={{ paddingHorizontal: 8 }}
              onPress={() =>
                select([
                  ...new Map(
                    [...selected, ...shown].map((p) => [p.id, p]),
                  ).values(),
                ])
              }
            />
            {!!selected.length && (
              <Btn
                label="Clear"
                style={{ paddingHorizontal: 8 }}
                onPress={() => select([])}
              />
            )}
          </Row>
          {!picker && selected.length > 0 && (
            <Card style={{ padding: 10 }}>
              <Row style={{ gap: 6 }}>
                <DeckAction
                  icon="shuffle-variant"
                  style={{ flex: 1 }}
                  label="Quick Teams"
                  onPress={() => start("quick", null, false, selected)}
                />
                <DeckAction
                  icon="strategy"
                  style={{ flex: 1 }}
                  label="Lineup Manager"
                  onPress={() => start("field", null, false, selected)}
                />
              </Row>
              <Btn
                label={qr ? "Hide QR" : "Share names by QR"}
                onPress={() => showQR(!qr)}
              />
              {qr && (
                <View style={{ alignItems: "center", gap: 8 }}>
                  <T color={c.muted}>
                    Scan and copy these names into Paste names on another
                    device.
                  </T>
                  {encodeURIComponent(selected.map((p) => p.name).join("\n"))
                    .length <= 800 ? (
                    <View style={{ padding: 12, backgroundColor: "white" }}>
                      <QRCode
                        size={192}
                        value={selected.map((p) => p.name).join("\n")}
                      />
                    </View>
                  ) : (
                    <T>Select fewer players to fit a QR code.</T>
                  )}
                </View>
              )}
              {confirm ? (
                <>
                  <T>
                    Remove {selected.length} from the roster for all sports?
                    Saved games keep their names and positions.
                  </T>
                  <Row wrap>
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
          <Card style={{ padding: 10, gap: 8 }}>
            {!picker && !!shown.length && (
              <T size={12} color={c.muted}>
                Swipe right to edit or left to review removal.
              </T>
            )}
            {!shown.length && <T>No matching players</T>}
            {shown.map((p, i) => {
              const checked = selected.some((x) => x.id === p.id);
              const row = (
                <Row key={p.id} style={{ gap: 5 }}>
                  <Tap
                    accessibilityLabel={p.name}
                    accessibilityState={{ selected: checked }}
                    onLongPress={!picker ? () => open(p) : undefined}
                    onPress={() => toggle(p)}
                    style={{
                      flex: 1,
                      padding: 8,
                      borderRadius: 14,
                      backgroundColor: checked ? c.tint : c.card,
                      borderWidth: 1,
                      borderColor: checked ? c.green : c.line,
                    }}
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
                      <Medallion small colors={c.accent}>
                        <Icon
                          name="pencil-outline"
                          size={17}
                          color={c.accent[2]}
                        />
                      </Medallion>
                    </Tap>
                  )}
                </Row>
              );
              return picker ? (
                row
              ) : (
                <SwipeRow
                  key={p.id}
                  edit={() => open(p)}
                  remove={() => {
                    select([p]);
                    setConfirm(true);
                    scroll.current?.scrollTo({ y: 0 });
                  }}
                >
                  {row}
                </SwipeRow>
              );
            })}
          </Card>
        </>
      ) : paste ? null : (
        <FormCard title="Start your squad" icon="account-multiple-plus-outline">
          {(!picker || quick) && (
            <DeckAction
              icon="account-multiple-plus"
              label={quick ? "Try demo players" : "Try demo roster"}
              onPress={() => {
                setRaw(
                  "Alex, Maya, Sam, Leo, Priya, Noah, Zara, Kai, Amir, Eva, Finn, Riya"
                    .split(", ")
                    .map((n) => n + " (Demo)")
                    .join("\n"),
                );
                setPaste(true);
                scroll.current?.scrollTo({ y: 0 });
              }}
            />
          )}
          <T color={c.muted}>Add one player or paste a list of names.</T>
        </FormCard>
      )}
    </>
  );
}
