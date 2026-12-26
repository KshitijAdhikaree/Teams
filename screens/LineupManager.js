import React, { useRef, useState } from "react";
import { View, ScrollView } from "react-native";
import {
  UI,
  useUI,
  useBackAction,
  T,
  Tap,
  Row,
  Btn,
  Icon,
  Card,
  Input,
} from "../components/Kit";
import { DeckAction, DeckChoices } from "../components/DeckUI";
import {
  applySquad,
  sideFormation,
  lineupCopies,
  lineupSnapshot,
} from "../utils/lineup";
import { arrange, generate } from "../utils/match";
import { saveLineup } from "../utils/storage";
import BuilderHeader from "../components/BuilderHeader";
import Pitch from "./Pitch";
import Players from "./Players";
import Matchup from "./Matchup";
import ExportPreview from "./ExportPreview";
import Matchday, { Setup, MatchdayHeader } from "./Matchday";

function initial(source, config, fixture) {
  const teams = lineupCopies(source, config, fixture);
  const first = Math.max(
    0,
    teams.findIndex((t) => t.teamIndex === fixture?.a),
  );
  const second = teams.findIndex((t) => t.teamIndex === fixture?.b);
  return {
    teams,
    pair: [
      first,
      second >= 0 && second !== first ? second : first === 0 ? 1 : 0,
    ],
    active: first,
    combined: teams.length > 1,
  };
}

export default function LineupManager({
  source,
  fixture,
  modal = false,
  dismiss,
  onBack,
}) {
  const ui = useUI();
  const { c, config, busy, options, run, refresh, wide } = ui;
  const local = useRef(null);
  const scroll = modal ? local : ui.scroll;
  const [state, set] = useState(
    () => (!modal && source.workspace) || initial(source, config, fixture),
  );
  const { teams, pair, active, combined } = state;
  const team = teams[active],
    paired = teams.length > 1;
  const [focus, focusOn] = useState({});
  const [past, undo] = useState([]),
    [future, redo] = useState([]);
  const [panel, show] = useState("");
  const [picker, pick] = useState(null);
  const [editing, edit] = useState(false);
  const [notice, say] = useState("");
  const [details, setDetails] = useState(() =>
    modal ? {} : source.lineupDetails || {},
  );
  function detailsFor(next) {
    setDetails(next);
    if (!modal) ui.update({ lineupDetails: next });
  }
  const [preview, settings] = useState(options.sharing);
  const [live, liveGame] = useState(null);
  const [chooser, choose] = useState(null);
  const key = !paired
    ? "original"
    : combined
      ? "both-" + [...pair].sort().join("-")
      : String(active);
  const visible = combined ? pair : [active];
  const snapshot = {
    ...lineupSnapshot(
      state.original ? { ...source, kind: "quick", opponent: "" } : source,
      visible.map((i) => teams[i]),
    ),
    ...details[key],
  };
  if (modal && !details[key]?.id) {
    delete snapshot.id;
    delete snapshot.createdAt;
  }
  const valid = visible.every((i) => teams[i].positions.length > 0);
  const taken = new Set(
    teams.flatMap((t, i) => (i === active ? [] : t.players.map((p) => p.id))),
  );
  const availableRoster = ui.roster.filter((p) => !taken.has(p.id));
  function top() {
    scroll.current?.scrollTo({ y: 0, animated: false });
  }
  function open(name) {
    show(name);
    choose(null);
    say("");
    top();
  }
  function leave() {
    if (chooser !== null) choose(null);
    else if (picker) {
      pick(null);
      edit(false);
      top();
    } else if (panel) open("");
    else if (modal) dismiss();
    else ui.back();
  }
  useBackAction(!!picker || !!panel || chooser !== null, leave, modal ? 2 : 1);
  function commit(next, record = true) {
    if (record) {
      undo([...past.slice(-39), state]);
      redo([]);
    }
    set(next);
    say("");
    if (!modal) ui.update({ workspace: next });
  }
  function change(patch, index = active) {
    commit({
      ...state,
      teams: teams.map((t, i) => (i === index ? { ...t, ...patch } : t)),
    });
  }
  function travel(back) {
    const from = back ? past : future;
    if (!from.length) return;
    (back ? undo : redo)(from.slice(0, -1));
    (back ? redo : undo)([...(back ? future : past), state]);
    commit(from.at(-1), false);
    focusOn({});
    choose(null);
  }
  function switchMode(both) {
    if (both === combined) return;
    if (both && !paired) {
      const available = team.players.filter(
        (p) => p.availability !== "Unavailable",
      );
      if (available.length < 2) {
        say("Add at least two available players to create two teams.");
        return;
      }
      const sides = generate(available, 2, "Balanced");
      team.players
        .filter((p) => p.availability === "Unavailable")
        .forEach((p, i) => sides[i % 2].players.push(p));
      const split = lineupCopies(
        { ...team, kind: "quick", teams: sides },
        config,
      ).map((t) => ({ ...t, sample: team.sample }));
      detailsFor(details.original ? { original: details.original } : {});
      commit({
        original: team,
        teams: split,
        pair: [0, 1],
        active: 0,
        combined: true,
      });
    } else commit({ ...state, combined: both }, false);
    focusOn({});
    choose(null);
    top();
  }
  function activate(i, player = null, positions = null) {
    const next = { ...state, active: i };
    if (positions)
      next.teams = teams.map((t, j) => (i === j ? { ...t, positions } : t));
    commit(next, !!positions);
    focusOn({ player });
    choose(null);
  }
  function startPicker(slot = null) {
    pick({
      ...team,
      pendingSlot: slot,
      ...(team.sample ? { players: [], positions: [], sample: false } : {}),
    });
    edit(false);
    top();
  }
  function applyPlayers() {
    const previous = team.sample ? null : team;
    const squad = applySquad(picker, previous);
    let next = { ...picker, ...squad, pendingSlot: null };
    if (
      paired &&
      !team.formationChosen &&
      !picker.pendingSlot &&
      (team.sample || team.players.length !== picker.players.length)
    ) {
      const formation = sideFormation(
        team.sport,
        picker.players.length,
        config,
      );
      next = {
        ...next,
        formationName: formation.name,
        positions: arrange(
          picker.players.filter((p) => p.availability !== "Unavailable"),
          formation.slots,
        ),
      };
    }
    change({ ...next, name: next.name?.trim() || team.name });
    pick(null);
    focusOn({});
    top();
  }
  function save(event) {
    run(async () => {
      const saved = await saveLineup(source.sport, {
        ...snapshot,
        name: snapshot.name?.trim() || source.sport + " lineup",
        event,
      });
      await refresh();
      if (event) {
        if (modal) {
          liveGame(saved);
          open("");
        } else ui.update({ ...saved, stage: "board", workspace: undefined });
      } else {
        if (!modal) ui.update({ workspace: state });
        detailsFor({
          ...details,
          [key]: { ...details[key], id: saved.id, createdAt: saved.createdAt },
        });
        say("");
      }
    });
  }
  const bar = paired && (
    <>
      <Row style={{ gap: 6 }}>
        {pair.map((id, i) => {
          const t = teams[id],
            selected = active === id;
          return (
            <Tap
              key={id}
              accessibilityLabel={t.name}
              accessibilityState={{ selected }}
              onPress={() => activate(id)}
              style={{
                flex: 1,
                borderWidth: 1,
                borderColor: selected ? c.green : c.line,
                backgroundColor: selected ? c.tint : c.card,
                padding: 6,
                borderRadius: 15,
              }}
            >
              <Row style={{ gap: 6 }}>
                <Icon name="tshirt-crew" color={t.kit} size={19} />
                <View style={{ flex: 1, gap: 3 }}>
                  <T bold size={14} numberOfLines={1}>
                    {t.name}
                  </T>
                  <T size={12} color={c.muted}>
                    {t.formationName} · {t.positions.length} on ·{" "}
                    {t.players.length - t.positions.length} sub
                  </T>
                </View>
              </Row>
            </Tap>
          );
        })}
        <Tap
          accessibilityLabel={teams.length > 2 ? "Choose teams" : "Switch ends"}
          onPress={() => {
            if (teams.length > 2) choose(chooser === null ? 0 : null);
            else commit({ ...state, pair: [pair[1], pair[0]] });
          }}
          style={{
            width: 44,
            alignItems: "center",
            backgroundColor: c.tint,
            borderRadius: 14,
          }}
        >
          <Icon
            name={teams.length > 2 ? "account-switch-outline" : "swap-vertical"}
          />
        </Tap>
      </Row>
      {chooser !== null && (
        <Card>
          <DeckChoices
            items={["Top", "Bottom"]}
            value={chooser ? "Bottom" : "Top"}
            change={(v) => choose(v === "Top" ? 0 : 1)}
          />
          <Row wrap>
            {teams.map((t, i) => (
              <Btn
                key={i}
                label={t.name}
                active={pair[chooser] === i}
                onPress={() => {
                  const next =
                    pair[1 - chooser] === i
                      ? [pair[1], pair[0]]
                      : pair.map((p, j) => (j === chooser ? i : p));
                  commit({ ...state, pair: next, active: i });
                  focusOn({});
                  choose(null);
                }}
              />
            ))}
          </Row>
        </Card>
      )}
    </>
  );
  const rosterContext = {
    ...ui,
    scroll,
    roster: availableRoster,
    game: picker || team,
    update: picker ? (patch) => pick((g) => ({ ...g, ...patch })) : change,
  };
  const duplicateName =
    paired &&
    picker &&
    teams.some(
      (t, i) =>
        i !== active &&
        t.name.trim().toLowerCase() === picker.name.trim().toLowerCase(),
    );
  const footer = picker && !editing && (
    <DeckAction
      style={{ flex: 1 }}
      label={"Apply squad · " + picker.players.length}
      icon="check"
      disabled={
        busy ||
        !picker.players.length ||
        (paired && (!picker.name?.trim() || duplicateName))
      }
      onPress={applyPlayers}
    />
  );
  const pad = modal ? 14 : wide ? 24 : 16;
  const subpage = !!picker || !!panel;
  const liveContext = live && {
    ...ui,
    scroll,
    game: live,
    update: (patch) => liveGame((g) => ({ ...g, ...patch })),
  };
  const shareMatch = () => {
    settings(options.sharing);
    open("formats");
  };
  return (
    <>
      {live && !subpage ? (
        <UI.Provider value={liveContext}>
          <MatchdayHeader pad={pad} onBack={onBack} onShare={shareMatch} />
        </UI.Provider>
      ) : (
        <BuilderHeader
          title={editing || (live ? "Scoreboard" : "Lineup Manager")}
          pad={pad}
          onBack={onBack}
          snapshot={!subpage && !live ? snapshot : null}
          valid={valid}
          onSave={() => save(null)}
          onShare={() => open("image")}
          onUnsaved={() =>
            detailsFor({
              ...details,
              [key]: { ...details[key], id: undefined, createdAt: undefined },
            })
          }
        />
      )}
      <ScrollView
        ref={scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: pad,
          paddingTop: 4,
          paddingBottom: 20,
          gap: 8,
        }}
      >
        {subpage && !editing && (
          <Tap accessibilityLabel="Back to lineup" onPress={leave}>
            <Row>
              <Icon name="chevron-left" />
              <T bold>{live ? "Back to match" : "Back to lineup"}</T>
            </Row>
          </Tap>
        )}
        {modal && !!ui.error && <T color={c.red}>{ui.error}</T>}
        {!!notice && (
          <T bold color={c.green} accessibilityLiveRegion="polite">
            {notice}
          </T>
        )}
        {picker ? (
          <UI.Provider value={rosterContext}>
            {!editing && duplicateName && (
              <T color={c.red}>Choose a different name for each team.</T>
            )}
            {paired && !editing && (
              <Input
                label="Team name"
                value={picker.name}
                onChangeText={(name) => pick({ ...picker, name })}
              />
            )}
            <Players picker onEditingChange={edit} />
          </UI.Provider>
        ) : panel === "image" ? (
          <>
            <Matchup
              copies={
                combined
                  ? teams
                  : teams.map((t) => ({
                      ...t,
                      name: snapshot.name || t.name || source.sport,
                    }))
              }
              pair={visible}
              solo={!paired}
              bottom={active === pair[1]}
            />
            <Btn
              icon="file-document-outline"
              label="More formats & options"
              onPress={() => {
                settings(options.sharing);
                open("formats");
              }}
            />
          </>
        ) : panel === "formats" ? (
          <ExportPreview
            game={live || snapshot}
            settings={preview}
            change={settings}
            onClose={leave}
          />
        ) : live ? (
          <UI.Provider value={liveContext}>
            <Matchday />
          </UI.Provider>
        ) : panel === "setup" ? (
          <Setup count={2} cancel={leave} onCreate={save} />
        ) : panel === "details" ? (
          <Card>
            {Object.entries({
              name: "Game name",
              matchDate: "Date",
              venue: "Venue",
              ...(!combined && { opponent: "Opponent" }),
            }).map(([k, label]) => (
              <Input
                key={k}
                label={label}
                value={snapshot[k] || ""}
                onChangeText={(v) =>
                  detailsFor({ ...details, [key]: { ...details[key], [k]: v } })
                }
              />
            ))}
            <DeckAction label="Done" icon="check" onPress={leave} />
          </Card>
        ) : panel === "discard" ? (
          <Card>
            <T bold>Discard this draft?</T>
            <Btn label="Keep editing" onPress={leave} />
            <Btn label="Discard" danger onPress={() => ui.close()} />
          </Card>
        ) : (
          <>
            <Row
              style={{
                gap: 4,
                backgroundColor: c.card,
                borderRadius: 19,
                borderColor: c.line,
                borderWidth: 1,
                padding: 4,
              }}
            >
              {[false, true].map((both) => {
                const label = both ? "Combined Teams" : "Single Team",
                  selected = combined === both;
                return (
                  <Tap
                    key={label}
                    accessibilityLabel={label}
                    accessibilityState={{ selected }}
                    onPress={() => switchMode(both)}
                    style={{
                      flex: both ? 1.25 : 1,
                      backgroundColor: selected ? c.primary : c.card,
                      borderRadius: 15,
                      flexDirection: "row",
                      justifyContent: "center",
                      alignItems: "center",
                      gap: 5,
                      minHeight: 42,
                    }}
                  >
                    <Icon
                      name={
                        both ? "account-group-outline" : "tshirt-crew-outline"
                      }
                      color={selected ? "white" : c.muted}
                      size={20}
                    />
                    <T bold size={12} color={selected ? "white" : c.muted}>
                      {label}
                    </T>
                  </Tap>
                );
              })}
            </Row>
            <UI.Provider value={rosterContext}>
              <Pitch
                teamBar={bar}
                focus={focus}
                history={{ past, future, travel }}
                matchup={
                  paired
                    ? {
                        teams: pair.map((i) => teams[i]),
                        bottom: active === pair[1],
                        combined,
                      }
                    : null
                }
                switchTeam={(player, positions) =>
                  activate(
                    pair.find((i) => i !== active),
                    player,
                    positions,
                  )
                }
                changePlayers={startPicker}
              />
            </UI.Provider>
            {!valid && (
              <T color={c.red}>
                Place at least one player on each side before saving.
              </T>
            )}
            <Row>
              <Btn
                style={{ flex: 1, paddingHorizontal: 4 }}
                icon="calendar-edit"
                label="Match details"
                onPress={() => open("details")}
              />
              <Btn
                style={{ flex: 1, paddingHorizontal: 4 }}
                icon="scoreboard-outline"
                label="Start match"
                disabled={!valid}
                onPress={() => open("setup")}
              />
            </Row>
            {state.original && (
              <Btn
                label="Restore original squad"
                icon="backup-restore"
                onPress={() => {
                  commit({
                    ...state,
                    teams: [state.original],
                    original: null,
                    combined: false,
                    active: 0,
                    pair: [0, 1],
                  });
                  focusOn({});
                  top();
                }}
              />
            )}
            {!modal && (
              <Btn
                icon="delete-outline"
                label="Discard draft"
                onPress={() => open("discard")}
              />
            )}
          </>
        )}
      </ScrollView>
      {!!footer && (
        <Row
          style={{
            paddingHorizontal: pad,
            paddingVertical: 8,
            borderTopWidth: 1,
            borderColor: c.line,
          }}
        >
          {footer}
        </Row>
      )}
    </>
  );
}
