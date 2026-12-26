import React from "react";
import { ActivityIndicator } from "react-native";
import { Icon, Row, T, Tap, useUI } from "./Kit";
import { equalData } from "../utils/backup";
import { deleteLineup, lineupContent } from "../utils/storage";

export default function BuilderHeader({
  title,
  snapshot,
  valid,
  onBack,
  onSave,
  onUnsaved,
  onShare,
  pad,
}) {
  const { c, busy, games, back, run, refresh, wide } = useUI();
  const stored = snapshot?.id && games.find((game) => game.id === snapshot.id);
  const saved =
    !!stored &&
    equalData(
      lineupContent(snapshot.sport, snapshot),
      lineupContent(snapshot.sport, {
        ...stored,
        kit: stored.kit || snapshot.kit,
      }),
    );
  const item =
    snapshot?.event && snapshot.event.type !== "Match"
      ? "tournament"
      : snapshot?.event || snapshot?.kind === "quick"
        ? "game"
        : "lineup";
  function toggleSave() {
    if (!saved) return onSave();
    run(async () => {
      await deleteLineup(snapshot.sport, stored.id);
      onUnsaved();
      await refresh();
    });
  }
  const action = (label, icon, onPress, highlighted = false) => (
    <Tap
      accessibilityLabel={label}
      disabled={!valid || busy}
      onPress={onPress}
      style={{
        width: 44,
        alignItems: "center",
        borderRadius: 14,
        backgroundColor: highlighted ? c.primary : c.tint,
      }}
    >
      <Icon name={icon} color={highlighted ? "white" : c.green} size={23} />
    </Tap>
  );
  return (
    <Row
      style={{
        paddingHorizontal: pad ?? (wide ? 24 : 16),
        paddingVertical: 8,
        gap: 6,
      }}
    >
      <Tap
        accessibilityLabel="Back"
        onPress={onBack || back}
        style={{ width: 44 }}
      >
        <Icon name="arrow-left" color={c.ink} />
      </Tap>
      <T
        bold
        size={20}
        style={{ flex: 1 }}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {title}
      </T>
      {busy && !snapshot?.event ? (
        <ActivityIndicator color={c.green} style={{ width: 44 }} />
      ) : (
        snapshot && (
          <>
            {action(
              saved
                ? "Unsave " + item
                : stored
                  ? "Save changes"
                  : "Save " + item,
              saved ? "content-save-check" : "content-save-outline",
              toggleSave,
              saved,
            )}
            {action("Share", "share-variant-outline", onShare)}
          </>
        )
      )}
    </Row>
  );
}
