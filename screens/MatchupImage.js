import React, { useEffect, useRef, useState } from "react";
import { View, Image, Platform } from "react-native";
import { captureRef, releaseCapture } from "react-native-view-shot";
import * as FS from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import { T, Row, useUI, Btn } from "../components/Kit";
import { DeckAction } from "../components/DeckUI";

const filename = "TeamUp-lineup.png";

async function renderPng(ref, ratio) {
  if (Platform.OS === "web") {
    const blob = await require("html-to-image").toBlob(ref.current, {
      pixelRatio: ratio,
      skipFonts: true,
    });
    if (!blob?.size) throw Error("Image export failed.");
    return { uri: URL.createObjectURL(blob), blob };
  }
  const width = await new Promise((resolve) =>
    ref.current.measure((x, y, w) => resolve(w)),
  );
  const uri = await captureRef(ref, {
    format: "png",
    width: Math.round(width * ratio),
    result: "tmpfile",
  });
  return { uri };
}
function release(image) {
  if (image.blob) URL.revokeObjectURL(image.uri);
  else releaseCapture(image.uri);
}
async function output(image, share) {
  if (Platform.OS === "web") {
    if (share) {
      const file = new File([image.blob], filename, { type: "image/png" });
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: "TeamUp lineup" });
        return "";
      }
      if (navigator.clipboard?.write && typeof ClipboardItem !== "undefined") {
        try {
          await navigator.clipboard.write([
            new ClipboardItem({ "image/png": image.blob }),
          ]);
          return "Image copied. Paste it into a message to share.";
        } catch {
          /* A download still works when clipboard access is denied. */
        }
      }
    }
    const link = document.createElement("a");
    link.href = image.uri;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    return share
      ? "File sharing unavailable. Attach the downloaded PNG to your message."
      : "PNG download started.";
  }
  if (!share && Platform.OS === "android") {
    const saf = FS.StorageAccessFramework;
    const permission = await saf.requestDirectoryPermissionsAsync();
    if (!permission.granted) return "";
    const data = await FS.readAsStringAsync(image.uri, {
      encoding: FS.EncodingType.Base64,
    });
    const file = await saf.createFileAsync(
      permission.directoryUri,
      "TeamUp-lineup",
      "image/png",
    );
    await FS.writeAsStringAsync(file, data, {
      encoding: FS.EncodingType.Base64,
    });
    return "Image saved.";
  }
  if (!(await Sharing.isAvailableAsync()))
    throw Error("Sharing is unavailable on this device.");
  await Sharing.shareAsync(image.uri, {
    mimeType: "image/png",
    UTI: "public.png",
    dialogTitle: share ? "Share lineup" : "Save image",
  });
  return "";
}

export default function MatchupImage({
  sides,
  width,
  height,
  children,
  label,
}) {
  const {
    c,
    options: { sharing },
  } = useUI();
  const ref = useRef(null);
  const [image, setImage] = useState(null),
    [notice, say] = useState(""),
    [working, work] = useState(false);
  const [size, measure] = useState(null);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    if (!size || Math.abs(size.width - width) > 1) return;
    let disposed = false,
      result;
    setImage(null);
    say("");
    const frame = requestAnimationFrame(() => {
      renderPng(ref, sharing.quality === "High" ? 3 : 1.5)
        .then((value) => {
          if (disposed) return release(value);
          result = value;
          setImage(value);
        })
        .catch(() => {
          if (!disposed) say("Could not create the image. Try again.");
        });
    });
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      if (result) release(result);
    };
  }, [width, height, size, attempt, sharing.quality]);
  async function send(share) {
    work(true);
    say("");
    try {
      say(await output(image, share));
    } catch (e) {
      if (e.name !== "AbortError") say(e.message || "Could not export image.");
    } finally {
      work(false);
    }
  }
  return (
    <>
      <Row>
        <DeckAction
          label="Save image"
          icon="download-outline"
          style={{ flex: 1 }}
          disabled={!image || working}
          onPress={() => send(false)}
        />
        <DeckAction
          label="Share image"
          icon="share-variant-outline"
          style={{ flex: 1 }}
          disabled={!image || working}
          onPress={() => send(true)}
        />
      </Row>
      {!!notice && (
        <T accessibilityLiveRegion="polite" color={c.green}>
          {notice}
        </T>
      )}
      {notice && !image ? (
        <Btn label="Retry" onPress={() => retry(attempt + 1)} />
      ) : null}
      {Platform.OS === "ios" && (
        <T color={c.muted} size={13}>
          Choose Save Image or Save to Files in the share sheet.
        </T>
      )}
      <View style={{ alignSelf: "center", width: "100%", maxWidth: 550 }}>
        <View
          ref={ref}
          collapsable={false}
          pointerEvents="none"
          onLayout={(e) => {
            const { width: w, height: h } = e.nativeEvent.layout;
            measure((old) =>
              old?.width === w && old?.height === h
                ? old
                : { width: w, height: h },
            );
          }}
          style={{
            backgroundColor:
              { Midnight: "#111E38", Plum: "#372044" }[sharing.poster] ||
              "#0B3028",
          }}
        >
          {sides.map(({ team, positions, bench }, i) => (
            <React.Fragment key={team.teamIndex}>
              {i === 1 && children}
              <View style={{ padding: 13, gap: 4 }}>
                <Row>
                  <View
                    style={{
                      width: 16,
                      height: 16,
                      backgroundColor: team.kit,
                      borderRadius: 8,
                      borderWidth: 1,
                      borderColor: "white",
                    }}
                  />
                  <T bold size={18} color="white" style={{ flex: 1 }}>
                    {team.name}
                  </T>
                  <T bold size={13} color="white">
                    {sharing.formation ? team.formationName + " · " : ""}
                    {positions.length} on field
                  </T>
                </Row>
                {bench.length > 0 && (
                  <T size={12} color="#E9F8F5">
                    Bench · {bench.map((p) => label(team, p)).join(", ")}
                  </T>
                )}
              </View>
            </React.Fragment>
          ))}
          {sides.length === 1 && children}
          {sharing.watermark && (
            <T
              color="white"
              bold
              size={12}
              style={{ textAlign: "center", paddingBottom: 10 }}
            >
              TeamUp
            </T>
          )}
        </View>
        {image && size && (
          <Image
            accessibilityLabel={
              sides.length === 1 ? "Single lineup PNG" : "Combined lineup PNG"
            }
            source={{ uri: image.uri }}
            resizeMode="contain"
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: size.width,
              height: size.height,
              backgroundColor: c.card,
            }}
          />
        )}
      </View>
    </>
  );
}
