import React from "react";
import { Animated, StyleSheet, View, useWindowDimensions } from "react-native";
import { Icon, Row, T, Tap, useUI } from "./Kit";
import { CardColor, CardRim, PanelFinish } from "./CardFinish";

const tabs = [
  ["Home", "home-variant"],
  ["Saved", "bookmark"],
  ["Settings", "cog"],
];

export default function BottomNav({ page }) {
  const { c, busy, go, accentFade } = useUI();
  const { width, fontScale } = useWindowDimensions();
  const compact = width / fontScale < 360;
  const selected = page === "Settings" || page === "Saved" ? page : "Home";
  const colors = c.accent;

  return (
    <View style={{
      width: "100%", maxWidth: 1024, alignSelf: "center",
      paddingHorizontal: width >= 680 ? 24 : 16, paddingBottom: 8,
    }}>
      <Row style={{
        borderRadius: 21, backgroundColor: c.card, borderColor: c.line,
        borderWidth: 1, padding: 5, gap: 3,
      }}>
        <PanelFinish dark={c.dark} tint={colors[1]} />
        {tabs.map(([label, icon]) => {
          const active = selected === label;
          const color = active ? "#FFFFFF" : c.muted;
          return (
            <Tap
              key={label}
              accessibilityLabel={label}
              accessibilityState={{ selected: active }}
              disabled={busy}
              onPress={() => go(label)}
              style={{
                flex: 1, flexDirection: "row", alignItems: "center",
                gap: compact ? 3 : 7, borderRadius: 16, overflow: "hidden",
                backgroundColor: active ? colors[2] : "transparent",
              }}
            >
              {active && (
                <View pointerEvents="none" aria-hidden style={{
                  position: "absolute", width: "100%", height: "100%",
                }}>
                  <CardColor colors={colors} gradient="navActive" />
                  <CardRim accent={colors[0]} />
                  {accentFade && (
                    <Animated.View style={[StyleSheet.absoluteFill, {
                      opacity: accentFade.opacity, backgroundColor: accentFade.colors[2],
                    }]}>
                      <CardColor colors={accentFade.colors} gradient="navPrevious" />
                      <CardRim accent={accentFade.colors[0]} />
                    </Animated.View>
                  )}
                </View>
              )}
              <Icon name={active ? icon : icon + "-outline"} color={color} size={compact ? 18 : 21} />
              <T bold color={color} size={compact ? 12 : 14}>{label}</T>
            </Tap>
          );
        })}
      </Row>
    </View>
  );
}
