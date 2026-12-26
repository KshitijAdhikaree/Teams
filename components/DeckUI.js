import React from "react";
import { View, useWindowDimensions } from "react-native";
import { T, Tap, Row, Icon, useUI } from "./Kit";
import { CardColor, Medallion, Gloss } from "./CardFinish";

export function SectionHeading({ children }) {
  const { c, wide } = useUI();
  return (
    <Row style={{ gap: 12 }}>
      <T accessibilityRole="header" bold size={wide ? 24 : 20}>
        {children}
      </T>
      <View style={{ flex: 1, height: 1, backgroundColor: c.line }} />
    </Row>
  );
}

export function DeckBanner({
  title,
  detail,
  icon,
  onPress,
  hero = false,
  action,
  jersey,
  actionLabel,
}) {
  const { wide, c } = useUI();
  const { width } = useWindowDimensions();
  const colors = c.accent;
  const id = "banner" + React.useId().replace(/[^a-zA-Z0-9]/g, "");
  const Wrapper = onPress ? Tap : View;
  const shadow = {
    textShadowColor: "#00182799",
    textShadowRadius: 3,
    textShadowOffset: { width: 0, height: 1 },
  };
  return (
    <Wrapper
      {...(onPress
        ? {
            onPress,
            accessibilityLabel: actionLabel || title,
            accessibilityHint: actionLabel ? title : detail,
          }
        : {})}
      style={{
        borderRadius: 21,
        overflow: "hidden",
        backgroundColor: colors[2],
        minHeight: hero ? (wide ? 116 : 94) : 78,
        justifyContent: "center",
        padding: hero && wide ? 22 : 14,
      }}
    >
      <View
        pointerEvents="none"
        aria-hidden
        style={{ position: "absolute", inset: 0 }}
      >
        <CardColor colors={colors} gradient={id} />
        {hero && (
          <View
            style={{
              position: "absolute",
              right: -8,
              top: -14,
              transform: [{ rotate: "14deg" }],
              opacity: 0.16,
            }}
          >
            <Icon name={icon} size={wide ? 140 : 112} color="white" />
          </View>
        )}
        <Gloss accent={colors[0]} />
      </View>
      <Row style={{ gap: hero ? 14 : 10 }}>
        <Medallion
          small={!hero || !wide}
          colors={jersey ? ["#F1F8FF", jersey] : colors}
        >
          <Icon
            name={icon}
            color={jersey && jersey !== "#F6F9F8" ? jersey : colors[2]}
            size={hero ? (wide ? 36 : 27) : 21}
          />
        </Medallion>
        <View style={{ flex: 1, gap: 3 }}>
          <T
            accessibilityRole={hero ? "header" : undefined}
            bold
            color="white"
            size={hero ? (wide ? 32 : action && width < 370 ? 18 : 23) : 17}
            style={shadow}
          >
            {title}
          </T>
          {!!detail && (
            <T size={hero && wide ? 15 : 13} color="#F4FAFF" style={shadow}>
              {detail}
            </T>
          )}
        </View>
        {action}
        {!!onPress && <Icon name="chevron-right" color="white" />}
      </Row>
    </Wrapper>
  );
}

export function DeckAction({ label, icon, onPress, disabled, style }) {
  const { c } = useUI();
  const colors = c.accent;
  const id = "button" + React.useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <Tap
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={[
        {
          flexDirection: "row",
          gap: 6,
          alignItems: "center",
          minHeight: 50,
          paddingHorizontal: 6,
          borderRadius: 17,
          overflow: "hidden",
          backgroundColor: colors[2],
        },
        style,
      ]}
    >
      <View
        pointerEvents="none"
        aria-hidden
        style={{ position: "absolute", inset: 0 }}
      >
        <CardColor colors={colors} gradient={id} />
        <Gloss accent={colors[0]} />
      </View>
      <Icon name={icon} color="white" size={20} />
      <T
        bold
        size={14}
        color="white"
        style={{ flexShrink: 1, textAlign: "center" }}
      >
        {label}
      </T>
    </Tap>
  );
}

export function DeckChoices({
  items,
  value,
  change,
  proportional = false,
  disabled,
  labelPrefix = "",
}) {
  const { c } = useUI();
  const { width } = useWindowDimensions();
  const id = "choice" + React.useId().replace(/[^a-zA-Z0-9]/g, "");
  const compact = width < 370;
  return (
    <Row
      style={{
        backgroundColor: c.card,
        padding: 4,
        gap: 2,
        borderRadius: 19,
        borderWidth: 1,
        borderColor: c.line,
      }}
    >
      {items.map((name) => {
        const selected = name === value;
        const colors = c.accent;
        return (
          <Tap
            key={name}
            accessibilityLabel={labelPrefix + name}
            disabled={disabled}
            accessibilityState={{ selected }}
            onPress={() => change(name)}
            style={{
              flex: proportional ? String(name).length + 3 : 1,
              borderRadius: 15,
              overflow: "hidden",
              alignItems: "center",
              flexDirection: "row",
              gap: 4,
              backgroundColor: selected ? colors[2] : "transparent",
            }}
          >
            {selected && (
              <View
                pointerEvents="none"
                aria-hidden
                style={{ position: "absolute", inset: 0 }}
              >
                <CardColor colors={colors} gradient={id} />
              </View>
            )}
            <T
              bold
              color={selected ? "white" : c.muted}
              size={proportional ? (compact ? 11 : 12) : compact ? 12 : 14}
            >
              {name}
            </T>
          </Tap>
        );
      })}
    </Row>
  );
}
