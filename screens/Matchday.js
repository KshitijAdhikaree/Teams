import BuilderHeader from "../components/BuilderHeader";
import LineupButton from "./LineupButton";
import React, { useState, useEffect } from "react";
import { View, Platform, Vibration } from "react-native";
import {
  Btn,
  T,
  Row,
  Card,
  Choices,
  Input,
  useUI,
  Icon,
  useBackAction,
  Tap,
  Avatar,
} from "../components/Kit";
import {
  sides,
  elapsed,
  finish,
  schedule,
  table,
  leaders,
  minutesPlayed,
} from "../utils/matchday";
import { DeckAction, DeckChoices, SectionHeading } from "../components/DeckUI";
import { CardColor, Gloss } from "../components/CardFinish";
import { saveLineup } from "../utils/storage";
import { teamColor } from "../utils/preferences";
const clock = (n) =>
  String(Math.floor(n / 60)).padStart(2, "0") +
  ":" +
  String(n % 60).padStart(2, "0");
function useSave() {
  const { game, run, refresh, update } = useUI();
  return (event, manual = false) => {
    // An explicitly unsaved event stays local until Save is tapped again.
    if (game?.event && !game.id && !manual) {
      update({ event });
      return;
    }
    return run(async () => {
      const saved = await saveLineup(game.sport, {
        ...game,
        name:
          game.name?.trim() ||
          game.sport + (game.kind === "field" ? " lineup" : " teams"),
        event,
      });
      update({ ...saved, stage: "board" });
      await refresh();
    });
  };
}
export function MatchdayHeader({ onBack, onShare, pad }) {
  const { game, update } = useUI();
  const save = useSave();
  return (
    <BuilderHeader
      title={game.event.type === "Match" ? "Scoreboard" : "Tournament"}
      pad={pad}
      onBack={onBack}
      snapshot={onShare ? game : null}
      valid
      onShare={onShare}
      onSave={() => save(game.event, true)}
      onUnsaved={() => update({ id: undefined, createdAt: undefined })}
    />
  );
}
export function Setup({ cancel, count: teamCount, onCreate, disabled }) {
  const { game: g, c, busy } = useUI(),
    save = useSave();
  const count = teamCount ?? sides(g).length;
  const [type, set] = useState(count > 2 ? "Round robin" : "Match"),
    [minutes, setMin] = useState("10"),
    [periods, setPeriods] = useState(2);
  const event = schedule(count, type, Number(minutes), periods);
  return (
    <>
      <SectionHeading>
        {count > 2 ? "Tournament format" : "Match settings"}
      </SectionHeading>
      <Card style={{ padding: 12 }}>
        {count > 2 && (
          <DeckChoices
            items={["Round robin", "Knockout"]}
            value={type}
            change={set}
          />
        )}
        <T color={c.muted}>
          {type === "Knockout" ? count - 1 : event.fixtures.length} match
          {count > 2 ? "es" : ""} · {count} teams
        </T>
        <Input
          label="Minutes per period"
          keyboardType="number-pad"
          maxLength={3}
          value={minutes}
          onChangeText={(v) => setMin(v.replace(/\D/g, ""))}
        />
        <T bold>Periods</T>
        <DeckChoices items={[1, 2, 3, 4]} value={periods} change={setPeriods} />
        <T color={c.muted}>
          {onCreate
            ? "Teams lock when you start. Scores save automatically."
            : "Starting saves the current lineup and locks the teams. Scores save automatically. Replay to edit a fresh copy."}
        </T>
        <DeckAction
          icon={count > 2 ? "trophy" : "scoreboard-outline"}
          label={count > 2 ? "Create tournament" : "Open scoreboard"}
          disabled={disabled || busy || Number(minutes) < 1}
          onPress={() => (onCreate ? onCreate(event) : save(event))}
        />
        <Btn label="Cancel" onPress={cancel} />
      </Card>
    </>
  );
}
export default function Matchday() {
  const { game: g, c, update, scroll, busy, config } = useUI(),
    save = useSave();
  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, []);
  const e = g.event,
    teams = sides(g),
    fixtures = e.fixtures;
  const alerted = React.useRef(null);
  const [view, setView] = useState(false);
  const [defaultIndex] = useState(() => {
      const live = fixtures.findIndex((x) => x.start);
      return live >= 0
        ? live
        : Math.max(
            0,
            fixtures.findIndex((x) => !x.done),
          );
    }),
    [now, tick] = useState(Date.now),
    [end, confirm] = useState(false),
    [side, select] = useState(null),
    [player, pick] = useState(null),
    [out, sub] = useState(null),
    [more, show] = useState(false);
  useBackAction(
    end || side != null || out != null || view,
    () => {
      if (end) confirm(false);
      else if (player != null) pick(null);
      else if (side != null) select(null);
      else if (out != null) sub(null);
      else setView(false);
    },
    2,
  );
  // Retain the selected fixture when returning from Share without saving UI state.
  const index = g.fixtureIndex ?? defaultIndex;
  const choose = (fixtureIndex) => update({ fixtureIndex });
  const f = fixtures[index],
    time = elapsed(f, now),
    left = Math.max(0, (f.periodStart || 0) + e.minutes * 60 - time);
  const ids = [f.a, f.b],
    participants = ids.flatMap((i) => teams[i].players),
    { seconds, active } = minutesPlayed(g, f, time);
  const lineup = g.kind === "field";
  const change = (patch) =>
    save({
      ...e,
      fixtures: fixtures.map((v, i) => (i === index ? { ...v, ...patch } : v)),
    });
  const pause = () => ({ elapsed: elapsed(f), start: null });
  useEffect(() => {
    if (!f.start) return;
    tick(Date.now());
    const id = setInterval(() => tick(Date.now()), 500);
    return () => clearInterval(id);
  }, [f.start]);
  useEffect(() => {
    if (f.start && !left && !busy && alerted.current !== f.start) {
      alerted.current = f.start;
      if (Platform.OS !== "web") Vibration.vibrate(300);
      change({ elapsed: (f.periodStart || 0) + e.minutes * 60, start: null });
    }
  }, [left, f.start, busy]);
  function point(i, who = null, assist = null) {
    const score = f.score.slice();
    score[i]++;
    change({
      score,
      actions: [...f.actions, { side: i, player: who, assist }],
    });
    select(null);
    pick(null);
  }
  function undo(i) {
    const actions = f.actions.slice(),
      score = f.score.slice();
    score[i]--;
    actions.splice(actions.map((a) => a.side).lastIndexOf(i), 1);
    change({ score, actions });
    select(null);
  }
  const name = (id) => participants.find((p) => p.id === id)?.name;
  const tournament = e.type !== "Match";
  const colors = c.accent;
  const ended = fixtures.every((m) => m.done);
  const other = fixtures.some((m, i) => i !== index && m.start);
  return (
    <>
      <Row style={{ justifyContent: "space-between" }}>
        <View style={{ flex: 1, gap: 3 }}>
          {tournament && (
            <T bold size={13} color={c.green}>
              {e.type} · {teams.length} teams
            </T>
          )}
          <T bold size={18}>
            {tournament
              ? "Round " + f.round + " · Match " + (index + 1)
              : f.done
                ? "Result"
                : "Match clock"}
          </T>
        </View>
        <T
          style={{ maxWidth: "44%", textAlign: "right" }}
          size={13}
          color={g.id ? c.muted : c.green}
          accessibilityLiveRegion="polite"
        >
          {g.id
            ? ended
              ? "Saved"
              : "Auto-save on"
            : "Unsaved · Save before leaving"}
        </T>
      </Row>
      <Card
        style={{
          backgroundColor: "#101A22",
          borderColor: colors[1],
          padding: 10,
          gap: 12,
        }}
      >
        <Row style={{ justifyContent: "space-between", paddingHorizontal: 8 }}>
          <T color={colors[0]} bold>
            {f.done ? "FINAL" : "PERIOD " + f.period + " / " + e.periods}
          </T>
          <T
            color="white"
            bold
            size={32}
            style={{ fontVariant: ["tabular-nums"] }}
          >
            {clock(f.done ? time : left)}
          </T>
        </Row>
        <Row style={{ alignItems: "stretch" }}>
          {ids.map((id, i) => {
            const jersey = teams[id].color || teamColor(config, id);
            return (
              <View
                key={id}
                style={{
                  flex: 1,
                  alignItems: "center",
                  gap: 6,
                  overflow: "hidden",
                  borderRadius: 17,
                  backgroundColor: "#101A22",
                  borderTopColor: jersey,
                  borderTopWidth: 4,
                  paddingVertical: 10,
                  paddingHorizontal: 4,
                }}
              >
                <View
                  pointerEvents="none"
                  aria-hidden
                  style={{ position: "absolute", inset: 0 }}
                >
                  <CardColor colors={colors} gradient={"scoreSide" + i} />
                  <Gloss accent={colors[0]} />
                </View>
                <T
                  bold
                  color="white"
                  style={{ textAlign: "center", flexGrow: 1 }}
                >
                  {teams[id].name}
                </T>
                <T color="white" bold size={54}>
                  {f.score[i]}
                </T>
                {!f.done && (
                  <Row wrap style={{ justifyContent: "center", gap: 6 }}>
                    <Btn
                      style={{ minWidth: 44, paddingHorizontal: 9 }}
                      label="−"
                      disabled={busy || !f.score[i]}
                      onPress={() => undo(i)}
                    />
                    <Btn
                      style={{ minWidth: 48, paddingHorizontal: 10 }}
                      label="+1"
                      primary
                      disabled={busy}
                      onPress={() => point(i)}
                    />
                  </Row>
                )}
              </View>
            );
          })}
        </Row>
        {!f.done && (
          <>
            {other ? (
              <Btn
                label="Return to running match"
                onPress={() => {
                  choose(fixtures.findIndex((m) => m.start));
                  select(null);
                  pick(null);
                  confirm(false);
                }}
              />
            ) : left ? (
              <DeckAction
                label={f.start ? "Pause" : time ? "Resume" : "Start timer"}
                icon={f.start ? "pause" : "play"}
                disabled={busy}
                onPress={() =>
                  change(f.start ? pause() : { start: Date.now() })
                }
              />
            ) : (
              <T bold color="#95f6cd" accessibilityLiveRegion="polite">
                Time’s up · Period {f.period} complete
              </T>
            )}
            {f.period < e.periods &&
              !f.start &&
              time > (f.periodStart || 0) && (
                <Btn
                  label="Next period"
                  disabled={busy}
                  onPress={() =>
                    change({ period: f.period + 1, periodStart: f.elapsed })
                  }
                />
              )}
          </>
        )}
      </Card>
      {!!participants.length && <LineupButton game={g} fixture={f} />}
      {!f.done && (
        <Card>
          {!!participants.length && (
            <Row wrap>
              <Btn
                label="Record scorer"
                icon="account-plus-outline"
                active={side !== null}
                onPress={() => {
                  select(side === null ? 0 : null);
                  pick(null);
                }}
              />
              {lineup && (
                <Btn
                  label="Substitutions"
                  active={more}
                  onPress={() => show(!more)}
                />
              )}
            </Row>
          )}
          {side !== null && (
            <>
              {(!lineup || g.teams.length === 2) && (
                <Row wrap>
                  {ids.map((id, i) => (
                    <Btn
                      key={id}
                      label={teams[id].name}
                      active={i === side}
                      onPress={() => {
                        select(i);
                        pick(null);
                      }}
                    />
                  ))}
                </Row>
              )}
              <T bold>
                {player ? "Assist for " + name(player) : "Who scored?"}
              </T>
              <Row wrap>
                {teams[ids[side]].players
                  .filter(
                    (p) => p.id !== player && (!lineup || active.has(p.id)),
                  )
                  .map((p) => (
                    <Btn
                      key={p.id}
                      label={p.name}
                      disabled={busy}
                      onPress={() =>
                        player ? point(side, player, p.id) : pick(p.id)
                      }
                    />
                  ))}
                {player && (
                  <Btn
                    label="No assist"
                    disabled={busy}
                    onPress={() => point(side, player)}
                  />
                )}
              </Row>
              <T color={c.muted}>Recording a scorer adds one point.</T>
            </>
          )}
          {lineup && more && (
            <>
              <T bold>
                {out
                  ? "Replace " + name(out) + " with"
                  : "Tap a starter to take off"}
              </T>
              {participants.map((p) => (
                <Btn
                  key={p.id}
                  label={
                    p.name +
                    " · " +
                    clock(seconds.get(p.id) || 0) +
                    (active.has(p.id) ? "" : " · Bench")
                  }
                  active={out === p.id}
                  disabled={
                    busy ||
                    (!out && !active.has(p.id)) ||
                    (!!out &&
                      !active.has(p.id) &&
                      !teams.some(
                        (t) =>
                          t.players.some((x) => x.id === out) &&
                          t.players.some((x) => x.id === p.id),
                      ))
                  }
                  onPress={() => {
                    if (active.has(p.id))
                      return sub(out === p.id ? null : p.id);
                    change({
                      changes: [
                        ...f.changes,
                        { in: p.id, out, at: elapsed(f) },
                      ],
                    });
                    sub(null);
                  }}
                />
              ))}
            </>
          )}
          {end ? (
            <>
              <T bold>Confirm final score?</T>
              {!!participants.length && (
                <T color={c.muted}>Player of the match · optional</T>
              )}
              <Row wrap>
                {participants
                  .filter((p) => !lineup || seconds.has(p.id))
                  .map((p) => (
                    <Btn
                      key={p.id}
                      label={p.name}
                      disabled={busy}
                      active={f.mvp === p.id}
                      onPress={() =>
                        change({ mvp: f.mvp === p.id ? null : p.id })
                      }
                    />
                  ))}
              </Row>
              {e.type === "Knockout" && f.score[0] === f.score[1] ? (
                <T color={c.red}>Break the tie before finishing.</T>
              ) : (
                <Btn
                  primary
                  label={!g.id ? "Finish without saving" : "Save result"}
                  disabled={busy}
                  onPress={() => {
                    save(finish(e, index));
                    confirm(false);
                    show(false);
                    select(null);
                  }}
                />
              )}
              <Btn label="Keep playing" onPress={() => confirm(false)} />
            </>
          ) : (
            <DeckAction
              icon="flag-checkered"
              label="Finish match"
              disabled={busy}
              onPress={() => {
                if (f.start) change(pause());
                confirm(true);
              }}
            />
          )}
        </Card>
      )}
      {f.done && (
        <Card>
          <T bold>
            {f.score[0] === f.score[1]
              ? "Draw"
              : teams[f.score[0] > f.score[1] ? f.a : f.b].name + " win"}
          </T>
          {!!f.mvp && <T>Player of the match · {name(f.mvp)}</T>}
          {f.actions
            .filter((x) => x.player)
            .map((x, i) => (
              <T key={i}>
                {name(x.player)}
                {x.assist ? " · assisted by " + name(x.assist) : ""}
              </T>
            ))}
          {f.changes.map((x, i) => (
            <T key={i}>
              {clock(x.at)} · {name(x.in)} for {name(x.out)}
            </T>
          ))}
        </Card>
      )}
      {e.type !== "Match" && (
        <>
          <SectionHeading>Fixtures</SectionHeading>
          <Card style={{ padding: 10 }}>
            {e.champion != null && (
              <T color={c.green} bold>
                Champion · {teams[e.champion].name}
              </T>
            )}
            {!!e.byes.length && (
              <T>
                First round bye ·{" "}
                {e.byes.map((id) => teams[id].name).join(", ")}
              </T>
            )}
            {fixtures.map((m, i) => (
              <Tap
                key={i}
                disabled={busy}
                accessibilityState={{ selected: i === index }}
                style={{
                  padding: 12,
                  borderRadius: 16,
                  overflow: "hidden",
                  borderWidth: 1,
                  borderColor: i === index ? colors[1] : c.line,
                  backgroundColor: i === index ? colors[2] : c.bg,
                }}
                onPress={() => {
                  choose(i);
                  confirm(false);
                  select(null);
                  pick(null);
                  tick(Date.now());
                  scroll.current?.scrollTo({ y: 0 });
                }}
              >
                {i === index && (
                  <View
                    pointerEvents="none"
                    aria-hidden
                    style={{ position: "absolute", inset: 0 }}
                  >
                    <CardColor colors={colors} gradient="currentFixture" />
                    <Gloss accent={colors[0]} />
                  </View>
                )}
                <T color={i === index ? colors[0] : c.muted} bold size={12}>
                  ROUND {m.round} ·{" "}
                  {m.done
                    ? "FINAL"
                    : m.start
                      ? "LIVE"
                      : i === index
                        ? "SELECTED"
                        : "OPEN"}
                </T>
                <Row style={{ marginTop: 5 }}>
                  <T
                    bold
                    style={{ flex: 1 }}
                    color={i === index ? "white" : c.ink}
                  >
                    {teams[m.a].name}
                  </T>
                  <T bold size={18} color={i === index ? "white" : c.ink}>
                    {m.score.join(" – ")}
                  </T>
                  <T
                    bold
                    style={{ flex: 1, textAlign: "right" }}
                    color={i === index ? "white" : c.ink}
                  >
                    {teams[m.b].name}
                  </T>
                </Row>
              </Tap>
            ))}
            {e.type === "Round robin" && (
              <>
                <SectionHeading>Standings</SectionHeading>
                <T color={c.muted}>
                  Win 3 · Draw 1 · Ranked by points, then difference
                </T>
                {table(g).map((r, i) => (
                  <Row key={i}>
                    <T style={{ flex: 1 }}>
                      {i + 1}. {r.name}
                    </T>
                    <T>
                      {r.played} played · {r.diff > 0 ? "+" : ""}
                      {r.diff} GD
                    </T>
                    <T bold>{r.points} pts</T>
                  </Row>
                ))}
              </>
            )}
          </Card>
        </>
      )}
      {!!g.players.length && (
        <Btn
          label={view ? "Hide teams" : "View teams"}
          icon="account-group"
          onPress={() => setView(!view)}
        />
      )}
      {view &&
        teams.map((team, i) => (
          <Card key={i}>
            <T bold>{team.name}</T>
            {team.players.map((p) => (
              <T key={p.id}>
                {p.name}
                {team.captain === p.id ? " · Captain" : ""}
                {lineup
                  ? " · " +
                    clock(seconds.get(p.id) || 0) +
                    (active.has(p.id) ? "" : " · Bench")
                  : ""}
              </T>
            ))}
          </Card>
        ))}
    </>
  );
}
export function Stats() {
  const { games, c } = useUI(),
    [sort, set] = useState("Wins"),
    [detail, open] = useState(null);
  useBackAction(!!detail, () => open(null));
  const metrics = {
    Wins: "wins",
    Played: "played",
    Scores: "goals",
    Assists: "assists",
    "Win %": "rate",
    MVP: "mvp",
  };
  const key = metrics[sort];
  const total = games.reduce(
    (n, g) => n + (g.event?.fixtures.filter((f) => f.done).length || 0),
    0,
  );
  const rows = leaders(games).sort(
    (a, b) => b[key] - a[key] || b.played - a.played,
  );
  return (
    <Card style={{ padding: 12 }}>
      <Row>
        <Icon name="podium" size={30} />
        <View style={{ flex: 1, gap: 3 }}>
          <T bold size={19}>
            Leaderboard
          </T>
          <T color={c.muted} size={13}>
            {total} completed {total === 1 ? "match" : "matches"} ·{" "}
            {rows.length} players
          </T>
        </View>
      </Row>
      {!rows.length ? (
        <View
          style={{
            padding: 18,
            alignItems: "center",
            gap: 10,
            backgroundColor: c.tint,
            borderRadius: 14,
          }}
        >
          <Icon name="chart-bar" size={32} />
          <T bold>Waiting for results</T>
          <T color={c.muted} style={{ textAlign: "center" }}>
            Finish a match with players to see their rankings here.
          </T>
        </View>
      ) : (
        <Row wrap style={{ gap: 6 }}>
          {Object.keys(metrics).map((label) => (
            <Btn
              key={label}
              style={{ flexBasis: "30%", flexGrow: 1, paddingHorizontal: 2 }}
              label={label}
              active={sort === label}
              onPress={() => set(label)}
            />
          ))}
        </Row>
      )}
      {rows.map((p, i) => (
        <View key={p.id}>
          <Tap
            accessibilityState={{ expanded: detail === p.id }}
            style={{
              borderTopWidth: 1,
              borderColor: c.line,
              paddingVertical: 8,
            }}
            onPress={() => open(detail === p.id ? null : p.id)}
          >
            <Row>
              <T bold color={i < 3 ? c.green : c.muted}>
                {i + 1}
              </T>
              <Avatar p={p} index={i} />
              <T style={{ flex: 1 }} bold>
                {p.name}
              </T>
              <T color={c.green} bold>
                {p[key]}
                {key === "rate" ? "%" : ""}
              </T>
              <Icon
                name={detail === p.id ? "chevron-up" : "chevron-down"}
                size={18}
              />
            </Row>
          </Tap>
          {detail === p.id && (
            <View
              style={{
                backgroundColor: c.tint,
                borderRadius: 12,
                padding: 12,
                gap: 6,
              }}
            >
              <T>
                {p.played} played · {p.wins}W {p.draws}D{" "}
                {p.played - p.wins - p.draws}L · {p.rate}% wins
              </T>
              <T>
                {p.goals} scores · {p.assists} assists · {p.mvp} MVP
              </T>
              <T>Playing time · {clock(p.seconds)}</T>
              <T>Latest first · {p.form.map((x) => x.result).join("  ")}</T>
              {!!p.partner && (
                <T>
                  Most frequent teammate · {p.partner[0]} ({p.partner[1]})
                </T>
              )}
              {p.form.map((x, j) => (
                <T key={j} size={13}>
                  {new Date(x.date).toLocaleDateString()} · {x.result}
                </T>
              ))}
            </View>
          )}
        </View>
      ))}
    </Card>
  );
}
