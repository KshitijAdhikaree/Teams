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
  Title,
  palette,
} from "../components/Kit";
import { Toggle, LinkRow, Badge } from "../components/SettingsControls";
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
function Appearance() {
  const { options, appearance, changeTheme, changeOptions, c } = useUI();
  return (
    <Card>
      <T bold size={18}>
        Appearance
      </T>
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
                    backgroundColor: "#00845D",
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
      <Toggle
        label="Reduce motion"
        hint="Also follows device accessibility settings."
        value={options.reduce}
        onChange={(reduce) => changeOptions({ reduce })}
      />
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
    section,
    openSection,
    c,
    sport,
    meta,
    options,
    changeOptions,
    config,
    switchSport,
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
    if (section === sports)
      changeOptions({ favorites: [], startup: "Last used" });
  };
  if (!section)
    return (
      <>
        <Title>Settings</Title>
        <Appearance />
        <Card style={{ gap: 2 }}>
          <T bold size={12} color={c.green} style={{ letterSpacing: 1.5 }}>
            PLAY & PERSONALIZE
          </T>
          {[
            [
              sports,
              "star-outline",
              favorites.length + " favorites · Start: " + options.startup,
            ],
            [
              game,
              "tune-variant",
              sport +
                " · " +
                config.count +
                " teams · " +
                config.mode +
                " · " +
                config.formation,
            ],
            [
              kit,
              "tshirt-crew-outline",
              sport + " · " + config.marker + " markers",
            ],
            [
              share,
              "share-variant-outline",
              options.sharing.format +
                " · " +
                (options.sharing.watermark ? "Watermark on" : "Watermark off"),
            ],
            [backup, "database-outline", "Storage, export and restore"],
          ].map(([label, icon, detail]) => (
            <LinkRow
              key={label}
              {...{ label, icon, detail }}
              action={() => openSection(label)}
            />
          ))}
        </Card>
        <SettingsExtras reset={reset} error={error} />
      </>
    );
  return (
    <>
      <Tap
        accessibilityLabel="Back to settings"
        onPress={() => openSection("")}
      >
        <Row>
          <Icon name="chevron-left" />
          <T color={c.green} bold>
            Settings
          </T>
        </Row>
      </Tap>
      <Title>{section}</Title>
      {section === sports && (
        <>
          <Card>
            <T bold>Open TeamUp with</T>
            <Choices
              items={["Last used", ...SPORTS.map((s) => s.name)]}
              value={options.startup}
              change={(startup) => changeOptions({ startup })}
            />
          </Card>
          <Card>
            <T bold>Favorite sports</T>
            <T color={c.muted}>Favorites appear first in the sport picker.</T>
            {SPORTS.map((s) => (
              <Toggle
                key={s.name}
                label={s.name}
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
          </Card>
        </>
      )}
      {[game, kit].includes(section) && (
        <Btn
          icon={meta.icon}
          label={"Editing " + sport + " · Change sport"}
          onPress={switchSport}
        />
      )}
      {section === game && (
        <Card>
          <T color={c.muted}>
            New games only. Drafts and replays keep their setup.
          </T>
          <T bold>Teams</T>
          <Choices
            items={[2, 3, 4, 5, 6]}
            value={config.count}
            change={(count) => save({ count })}
          />
          <T bold>Generation mode</T>
          <Choices
            items={["Random", "Balanced", "Manual"]}
            value={config.mode}
            change={(mode) => save({ mode })}
          />
          <T bold>Starting formation</T>
          <Choices
            items={meta.formations.map((f) => f.name)}
            value={config.formation}
            change={(formation) => save({ formation })}
          />
        </Card>
      )}
      {section === kit && (
        <Card>
          <Row
            style={{
              justifyContent: "space-around",
              backgroundColor: "#164E3E",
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
          <T bold>Player markers</T>
          <Choices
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
        </Card>
      )}
      {section === share && <ShareDefaults />}
      {section === backup ? (
        <Backup />
      ) : (
        <Btn label={"Reset " + section.toLowerCase()} onPress={resetSection} />
      )}
    </>
  );
}
