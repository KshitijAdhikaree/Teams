import React, { useRef, useState } from "react";
import { Platform, View, Share } from "react-native";
import { captureRef } from "react-native-view-shot";
import * as Sharing from "expo-sharing";
import { T, Row, Card, Btn, Choices, useUI } from "../components/Kit";
import { Badge, Toggle } from "../components/SettingsControls";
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
  if (web) {
    const { toBlob } = require("html-to-image");
    const image = await toBlob(ref.current, { pixelRatio: ratio, skipFonts: true });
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
  const { config, c } = useUI();
  const ref = useRef(null),
    [notice, setNotice] = useState(""),
    [working, setWorking] = useState(false);
  const { heading, groups, message, positions } = exportDetails(game, settings);
  const image = settings.format === "Image";
  function patch(values) {
    setNotice("");
    change({ ...settings, ...values });
  }
  return (
    <>
      <Card>
        <T bold size={18}>
          {onClose ? "Share preview" : "Live preview"}
        </T>
        <Choices
          items={["Image", "Text"]}
          value={settings.format}
          change={(format) => patch({ format })}
        />
        {image ? (
          <View
            ref={ref}
            collapsable={false}
            style={{
              backgroundColor: "#0B3028",
              padding: 16,
              gap: 14,
              borderRadius: 14,
            }}
          >
            <T color="#F5FFF9" bold size={19}>
              {heading}
            </T>
            {positions.length > 0 && (
              <View
                style={{
                  aspectRatio: 0.8,
                  overflow: "hidden",
                  borderRadius: 12,
                }}
              >
                <TacticalSurface sportName={game.sport} accent="#D2F8E580" />
                {positions.map(({ x, y, label, number }, i) => (
                  <View
                    key={i}
                    style={{
                      position: "absolute",
                      width: "22%",
                      left: Math.min(0.89, Math.max(0.11, x)) * 100 - 11 + "%",
                      top: Math.min(0.89, Math.max(0.11, y)) * 100 - 9 + "%",
                      alignItems: "center",
                    }}
                  >
                    <Badge
                      style={{ ...config, numbers: settings.numbers }}
                      number={number}
                      name={label}
                    />
                    <T
                      size={11}
                      color="white"
                      style={{
                        backgroundColor: "#0B3028",
                        paddingHorizontal: 3,
                        borderRadius: 4,
                      }}
                      numberOfLines={1}
                    >
                      {label}
                    </T>
                  </View>
                ))}
              </View>
            )}
            {groups.map(([label, names], i) => (
              <View
                key={i}
                style={{
                  borderLeftWidth: 4,
                  borderLeftColor: teamColor(config, i),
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
            ))}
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
      </Card>
      <Card>
        <T bold size={18}>
          Include in export
        </T>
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
            <Choices
              items={["Standard", "High"]}
              value={settings.quality}
              change={(quality) => patch({ quality })}
            />
          </>
        )}
      </Card>
    </>
  );
}
