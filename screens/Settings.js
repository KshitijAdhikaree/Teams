import React from "react";
import { View } from "react-native";
import {
  T,
  Row,
  Tap,
  Icon,
  Card,
  Btn,
  Choices,
  useUI,
  palette,
} from "../components/Kit";
import { DeckBanner, DeckChoices, SectionHeading } from "../components/DeckUI";
import {
  Toggle,
  Badge,
  LinkRow,
  SettingsCard,
} from "../components/SettingsControls";
import { glassFinish, sportFinishes } from "../utils/sportTheme";
import { CardColor, CardRim } from "../components/CardFinish";
import { SPORTS } from "../utils/sports";
import { colors, defaults, sharing, gamePrefs } from "../utils/preferences";
import Backup from "./Backup";
import SettingsExtras from "./SettingsExtras";
import ExportPreview from "./ExportPreview";

const sports = "My sports",
  game = "Game preferences",
  kit = "Customization",
  share = "Sharing & export",
  backup = "Data & backup";
const sections = {
  [sports]: "star",
  [game]: "tune-variant",
  [kit]: "tshirt-crew",
  [share]: "share-variant",
  [backup]: "database",
};

function Appearance() {
  const { options, appearance, changeTheme, changeOptions, c, sport } = useUI();
  const matchGame = options.matchGameAccent !== false;
  const setAccent = (matchGameAccent) => changeOptions({ matchGameAccent });
  return (
    <Card style={{ padding: 12 }}>
      <Row>
        {["System", "Light", "Dark"].map((name) => {
          const selected = name === appearance,
            p = name === "System" ? c : palette(name === "Dark");
          return (
            <Tap
              key={name}
              onPress={() => changeTheme(name)}
              accessibilityLabel={name}
              accessibilityState={{ selected }}
              style={{ flex: 1, alignItems: "center", gap: 8 }}
            >
              <View
                style={{
                  width: "100%",
                  height: 69,
                  backgroundColor: p.bg,
                  padding: 8,
                  borderRadius: 13,
                  borderWidth: 2,
                  borderColor: selected ? c.green : c.line,
                  gap: 6,
                  overflow: "hidden",
                }}
              >
                {name === "System" && (
                  <View
                    style={{
                      position: "absolute",
                      right: 0,
                      width: "50%",
                      height: 69,
                      backgroundColor: c.dark ? "#F7F9F8" : "#101815",
                    }}
                  />
                )}
                <View
                  style={{
                    height: 6,
                    width: "43%",
                    backgroundColor: p.ink,
                    borderRadius: 5,
                  }}
                />
                <View
                  style={{
                    height: 16,
                    width: "100%",
                    backgroundColor: c.primary,
                    borderRadius: 4,
                  }}
                />
                <View
                  style={{
                    height: 8,
                    width: "60%",
                    backgroundColor: "#91A79D",
                    borderRadius: 4,
                  }}
                />
              </View>
              <T size={13} bold color={selected ? c.green : c.muted}>
                {selected ? "✓ " : ""}
                {name}
              </T>
            </Tap>
          );
        })}
      </Row>
      <View
        style={{
          borderTopWidth: 1,
          borderColor: c.line,
          paddingTop: 10,
          gap: 10,
        }}
      >
        <Row>
          {[true, false].map((follow) => {
            const label = follow ? "Game accent" : "Clear Glass";
            const colors = follow ? sportFinishes[sport] : glassFinish;
            const active = matchGame === follow;
            return (
              <Tap
                key={label}
                accessibilityLabel={label}
                accessibilityState={{ selected: active }}
                onPress={() => setAccent(follow)}
                style={{
                  flex: 1,
                  borderRadius: 18,
                  overflow: "hidden",
                  backgroundColor: colors[2],
                  padding: 12,
                  gap: 9,
                }}
              >
                <View
                  pointerEvents="none"
                  aria-hidden
                  style={{ position: "absolute", inset: 0 }}
                >
                  <CardColor
                    colors={colors}
                    gradient={follow ? "gameSample" : "glassSample"}
                  />
                  <CardRim accent={colors[0]} />
                </View>
                <Row style={{ justifyContent: "space-between" }}>
                  <Icon
                    name={follow ? "palette-outline" : "layers-outline"}
                    color="white"
                    size={21}
                  />
                  <Icon
                    name={active ? "check-circle" : "circle-outline"}
                    size={18}
                    color="white"
                  />
                </Row>
                <T bold size={13} color="white">
                  {label}
                </T>
              </Tap>
            );
          })}
        </Row>
      </View>
    </Card>
  );
}
function Swatches({ label, value, change }) {
  return (
    <>
      <T bold>{label}</T>
      <Row wrap>
        {colors.map((color, i) => (
          <Tap
            key={color}
            accessibilityLabel={
              label +
              " " +
              [
                "Green",
                "Blue",
                "Red",
                "Purple",
                "Orange",
                "Teal",
                "Charcoal",
                "White",
              ][i]
            }
            accessibilityState={{ selected: value === color }}
            onPress={() => change(color)}
            style={{
              backgroundColor: color,
              width: 44,
              borderRadius: 22,
              alignItems: "center",
              borderWidth: 1,
              borderColor: "#80958D",
            }}
          >
            {value === color && (
              <Icon name="check" color={i === 7 ? "black" : "white"} />
            )}
          </Tap>
        ))}
      </Row>
    </>
  );
}
function ShareDefaults() {
  const { options, changeOptions, sport, config } = useUI();
  const players = ["Ari", "Jo", "Sam", "Kai", "Lee"].map((name, i) => ({
    name,
    id: i,
    jersey: String(i + 4),
  }));
  const sample = {
    name: "Saturday match",
    sport,
    kind: "field",
    players,
    formationName: config.formation,
    matchDate: "Sat 10:00",
    venue: "Central Park",
    opponent: "United",
    positions: [
      [0.5, 0.18],
      [0.25, 0.49],
      [0.75, 0.49],
      [0.5, 0.8],
    ].map(([x, y], playerId) => ({ x, y, playerId })),
  };
  return (
    <ExportPreview
      game={sample}
      settings={options.sharing}
      change={(v) => changeOptions({ sharing: v })}
    />
  );
}
export default function Settings({ reset, error }) {
  const {
    appearance,
    section,
    openSection,
    c,
    sport,
    meta,
    options,
    changeOptions,
    config,
  } = useUI();
  const favorites = options.favorites;
  const save = (patch) =>
    changeOptions({
      bySport: { ...options.bySport, [sport]: { ...config, ...patch } },
    });
  const initial = gamePrefs(defaults, meta);
  const resetSection = () => {
    if (section === game)
      save({
        mode: initial.mode,
        count: initial.count,
        formation: initial.formation,
      });
    if (section === kit)
      save({
        home: initial.home,
        away: initial.away,
        numbers: true,
        marker: initial.marker,
      });
    if (section === share) changeOptions({ sharing });
    if (section === sports) changeOptions({ favorites: [] });
  };
  if (!section)
    return (
      <>
        <DeckBanner
          hero
          title="Settings"
          icon="cog"
          detail={
            appearance + " theme · " +
            (options.matchGameAccent === false ? "Clear Glass" : "Game accent")
          }
        />
        <SectionHeading>Appearance</SectionHeading>
        <Appearance />
        <SectionHeading>Play & personalize</SectionHeading>
        <Card style={{ padding: 12, gap: 0 }}>
          {[
            [
              sports,
              favorites.length + (favorites.length === 1 ? " favorite" : " favorites"),
            ],
            [
              game,
              config.count +
                " teams · " +
                config.mode +
                " · " +
                config.formation,
            ],
            [kit, config.marker + " markers"],
            [
              share,
              options.sharing.format +
                " · " +
                (options.sharing.watermark ? "Watermark on" : "Watermark off"),
            ],
            [backup, "Storage, export and restore"],
          ].map(([label, detail], i) => (
            <View
              key={label}
              style={{ borderTopWidth: i ? 1 : 0, borderColor: c.line }}
            >
              <LinkRow
                label={label}
                icon={sections[label]}
                detail={detail}
                action={() => openSection(label)}
              />
            </View>
          ))}
        </Card>
        <SettingsExtras reset={reset} error={error} />
      </>
    );
  return (
    <>
      {section === sports && (
        <>
          <SettingsCard
            title="Favorite sports"
            icon="star-outline"
            detail={favorites.length + " selected"}
          >
            <T color={c.muted}>Only favorites appear in the Home deck.</T>
            {SPORTS.map((s) => (
              <Toggle
                key={s.name}
                label={s.name}
                icon={s.icon}
                value={favorites.includes(s.name)}
                onChange={(on) =>
                  changeOptions({
                    favorites: on
                      ? [...favorites, s.name]
                      : favorites.filter((n) => n !== s.name),
                  })
                }
              />
            ))}
          </SettingsCard>
        </>
      )}
      {section === game && (
        <>
          <SettingsCard icon="account-group-outline" title="Teams">
            <DeckChoices
              items={[2, 3, 4, 5, 6]}
              value={config.count}
              change={(count) => save({ count })}
            />
            <T bold>Generation mode</T>
            <DeckChoices
              items={["Random", "Balanced", "Manual"]}
              value={config.mode}
              change={(mode) => save({ mode })}
            />
            <T size={13} color={c.muted}>
              Applies to new games. Drafts and replays keep their setup.
            </T>
          </SettingsCard>
          <SettingsCard title="Starting formation" icon="strategy">
            <Choices
              items={meta.formations.map((f) => f.name)}
              value={config.formation}
              change={(formation) => save({ formation })}
            />
          </SettingsCard>
        </>
      )}
      {section === kit && (
        <>
          <SettingsCard title="Player markers" icon="tshirt-crew-outline">
            <Row
              style={{
                justifyContent: "space-around",
                backgroundColor: c.accent[2],
                padding: 20,
                borderRadius: 14,
              }}
            >
              <Badge style={config} number="9" name="Ari" />
              <Badge
                style={{ ...config, home: config.away }}
                number="7"
                name="Jo"
              />
            </Row>
            <DeckChoices
              items={["Circle", "Square", "Diamond"]}
              value={config.marker}
              change={(marker) => save({ marker })}
            />
            <Toggle
              label="Show jersey numbers"
              hint="Use initials when numbers are hidden or missing."
              value={config.numbers}
              onChange={(numbers) => save({ numbers })}
            />
          </SettingsCard>
          <SettingsCard title="Team colors" icon="palette-outline">
            <Swatches
              label="Home color"
              value={config.home}
              change={(home) => save({ home })}
            />
            <Swatches
              label="Away color"
              value={config.away}
              change={(away) => save({ away })}
            />
            {config.home === config.away && (
              <T color={c.muted}>
                Different colors make teams easier to tell apart.
              </T>
            )}
          </SettingsCard>
        </>
      )}
      {section === share && <ShareDefaults />}
      {section === backup ? (
        <Backup />
      ) : (
        <Btn
          icon="backup-restore"
          label={"Reset " + section.toLowerCase()}
          onPress={resetSection}
        />
      )}
    </>
  );
}
