import { matchupHeight } from "../utils/lineup";
import React, { useRef, useState } from "react";
import { Platform, View, Share } from "react-native";
import * as Print from "expo-print";
import { captureRef } from "react-native-view-shot";
import * as Sharing from "expo-sharing";
import { T, Row, Card, Btn, Choices, useUI } from "../components/Kit";
import { DeckChoices } from "../components/DeckUI";
import { Badge, Toggle, SettingsCard } from "../components/SettingsControls";
import { markerSpan, getFormation } from "../utils/sports";
import { teamColor } from "../utils/preferences";
import TacticalSurface from "../components/TacticalSurface";
import { exportDetails } from "../utils/exportDetails";

async function send(ref, settings, message) {
  const web = Platform.OS === "web";
  if (settings.format === "Text") {
    if (!web) return Share.share({ message });
    if (navigator.share) return navigator.share({ text: message });
    await navigator.clipboard.writeText(message);
    return "Text copied.";
  }
  const ratio = settings.quality === "High" ? 3 : 1.5;
  if (settings.format === "PDF") {
    const src = web
      ? await require("html-to-image").toPng(ref.current, {
          pixelRatio: ratio,
          skipFonts: true,
        })
      : await captureRef(ref, { format: "png", result: "data-uri" });
    const html =
      '<html><body style="margin:0;text-align:center"><img style="max-width:100%;max-height:96vh;object-fit:contain" src="' +
      src +
      '"/></body></html>';
    if (web) {
      const frame = document.createElement("iframe");
      frame.style.cssText =
        "position:fixed;top:0;left:0;width:1px;height:1px;border:0;";
      frame.onload = () => {
        frame.contentWindow.focus();
        frame.contentWindow.print();
        setTimeout(() => frame.remove(), 60000);
      };
      frame.srcdoc = html;
      document.body.appendChild(frame);
      return "Choose Save as PDF in the print dialog.";
    }
    const { uri } = await Print.printToFileAsync({ html });
    await Sharing.shareAsync(uri, { mimeType: "application/pdf" });
    return;
  }
  if (web) {
    const { toBlob } = require("html-to-image");
    const image = await toBlob(ref.current, {
      pixelRatio: ratio,
      skipFonts: true,
    });
    if (!image?.size) throw Error("Image export failed");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(image);
    a.download = "TeamUp.png";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    return "Image download started.";
  }
  if (!(await Sharing.isAvailableAsync()))
    throw Error("Image sharing unavailable");
  const width = await new Promise((resolve) =>
    ref.current.measure((x, y, w) => resolve(w)),
  );
  const uri = await captureRef(ref, {
    format: "png",
    width: Math.round(width * ratio),
    result: "tmpfile",
  });
  await Sharing.shareAsync(uri, { mimeType: "image/png" });
}
export default function ExportPreview({ game, settings, change, onClose }) {
  const combined = game.kind === "field" && game.teams?.length === 2;
  const { config, c } = useUI();
  const ref = useRef(null),
    [notice, setNotice] = useState(""),
    [working, setWorking] = useState(false);
  const { heading, groups, message, positions } = exportDetails(game, settings);
  const image = settings.format !== "Text";
  const [width, resize] = useState(0);
  const colors = { Stadium: "#0B3028", Midnight: "#111E38", Plum: "#372044" };
  const Panel = onClose ? Card : SettingsCard;
  const Options = onClose ? Choices : DeckChoices;
  const story = settings.layout === "Story" && image;

  function patch(values) {
    setNotice("");
    change({ ...settings, ...values });
  }
  return (
    <>
      <Panel title="Live preview" icon="eye-outline">
        {onClose && (
          <T bold size={18}>
            Share preview
          </T>
        )}
        <Options
          items={["Image", "PDF", "Text"]}
          value={settings.format}
          change={(format) => patch({ format })}
        />
        {image && (
          <>
            <Options
              items={Object.keys(colors)}
              value={settings.poster || "Stadium"}
              change={(poster) => patch({ poster })}
            />
            <Options
              items={["Compact", "Story"]}
              value={settings.layout || "Compact"}
              change={(layout) => patch({ layout })}
            />
          </>
        )}
        {image ? (
          <View
            ref={ref}
            onLayout={(e) => resize(e.nativeEvent.layout.width)}
            collapsable={false}
            style={{
              backgroundColor: colors[settings.poster] || colors.Stadium,
              minHeight: story ? (width * 16) / 9 : undefined,
              justifyContent: story ? "center" : "flex-start",
              padding: 16,
              gap: 14,
              borderRadius: 14,
            }}
          >
            <Row style={{ justifyContent: "space-between" }}>
              <T color="#A9F6D6" bold size={12} style={{ letterSpacing: 2 }}>
                {game.sport.toUpperCase()}
              </T>
              <T color="#A9F6D6" size={12} bold>
                {game.event
                  ? "RESULTS"
                  : game.kind === "field" &&
                      getFormation(game.sport, game.formationName).practice
                    ? "PRACTICE"
                    : "MATCHDAY"}
              </T>
            </Row>
            <T color="#F5FFF9" bold size={22}>
              {heading}
            </T>
            {positions.length > 0 && (
              <View
                style={{
                  aspectRatio: story ? 0.92 : 0.8,
                  minHeight: combined
                    ? matchupHeight(
                        game.teams.map((t) => ({ ...t, sport: game.sport })),
                        300,
                        790,
                      )
                    : positions.length >= 12
                      ? 360
                      : 300,
                  overflow: "hidden",
                  borderRadius: 12,
                }}
              >
                <TacticalSurface sportName={game.sport} accent="#D2F8E580" />
                {positions.map(({ x, y, label, number, kit }, i) => (
                  <View
                    key={i}
                    style={{
                      position: "absolute",
                      width: markerSpan(positions, i) * 100 + "%",
                      left:
                        (Math.min(0.9, Math.max(0.1, x)) -
                          markerSpan(positions, i) / 2) *
                          100 +
                        "%",
                      top:
                        (combined ? y : Math.min(0.89, Math.max(0.11, y))) *
                          100 +
                        "%",
                      marginTop: -26,
                      alignItems: "center",
                    }}
                  >
                    <Badge
                      style={{
                        ...config,
                        home: kit || game.kit || config.home,
                        numbers: settings.numbers,
                      }}
                      number={number}
                      name={label}
                    />
                    <T
                      size={11}
                      color="white"
                      style={{
                        backgroundColor: "#0B3028",
                        maxWidth: "100%",
                        paddingHorizontal: 2,
                        borderRadius: 4,
                      }}
                      numberOfLines={1}
                    >
                      {label.replace(/\s*\(Demo\)$/, "")}
                    </T>
                  </View>
                ))}
              </View>
            )}
            {groups.map(([label, names], i) =>
              story &&
              positions.length &&
              label === "Starting lineup" ? null : (
                <View
                  key={i}
                  style={{
                    borderLeftWidth: 4,
                    borderLeftColor:
                      game.teams?.[i - (game.event ? 1 : 0)]?.color ||
                      teamColor(config, i),
                    paddingLeft: 10,
                    gap: 4,
                  }}
                >
                  <T color="#A9F6D6" bold>
                    {label}
                  </T>
                  <T color="white" style={{ lineHeight: 21 }}>
                    {names}
                  </T>
                </View>
              ),
            )}
            {settings.watermark && (
              <T color="#A9F6D6" size={12} bold>
                TeamUp
              </T>
            )}
          </View>
        ) : (
          <T selectable style={{ lineHeight: 23 }}>
            {message}
          </T>
        )}
        {onClose && (
          <>
            <Btn
              primary
              disabled={working}
              label={
                working
                  ? "Preparing…"
                  : settings.format === "PDF"
                    ? Platform.OS === "web"
                      ? "Print / Save PDF"
                      : "Share PDF"
                    : image
                      ? Platform.OS === "web"
                        ? "Download image"
                        : "Share image"
                      : Platform.OS === "web" && !navigator.share
                        ? "Copy text"
                        : "Share text"
              }
              onPress={async () => {
                setWorking(true);
                setNotice("");
                try {
                  const status = await send(ref, settings, message);
                  if (typeof status === "string") setNotice(status);
                } catch (e) {
                  if (e.name !== "AbortError")
                    setNotice(
                      image
                        ? "Image unavailable. Choose Text to share instead."
                        : "Select the preview text to copy it.",
                    );
                } finally {
                  setWorking(false);
                }
              }}
            />
            {!!notice && <T accessibilityLiveRegion="polite">{notice}</T>}
            <Btn label="Back to game" onPress={onClose} />
          </>
        )}
      </Panel>
      <Panel title="Include in export" icon="format-list-checks">
        {onClose && (
          <T bold size={18}>
            Include in export
          </T>
        )}
        <T color={c.muted}>
          {onClose
            ? "Changes apply to this share only."
            : "Defaults for Quick Teams and Lineup Manager."}
        </T>
        {Object.entries({
          names: "Player names",
          numbers: "Jersey numbers",
          formation: "Formation",
          date: "Match date and time",
          venue: "Venue",
          opponent: "Opponent",
          watermark: "TeamUp watermark",
        }).map(([key, label]) => (
          <Toggle
            key={key}
            label={label}
            value={settings[key]}
            onChange={(v) => patch({ [key]: v })}
          />
        ))}
        {image && (
          <>
            <T bold>Image quality</T>
            <Options
              items={["Standard", "High"]}
              value={settings.quality}
              change={(quality) => patch({ quality })}
            />
          </>
        )}
      </Panel>
    </>
  );
}
