import React, { createContext, useContext } from "react";
import { View, Text, Pressable, TextInput, Platform } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";

export const UI = createContext({});
export const useUI = () => useContext(UI);
export const palette = (dark) =>
  dark
    ? {
        bg: "#101815",
        card: "#192521",
        ink: "#F4FAF7",
        muted: "#ADC1B9",
        line: "#33463F",
        tint: "#163D31",
        green: "#54E4AE",
        red: "#FF9F96",
        dark,
      }
    : {
        bg: "#F4F7F5",
        card: "#FFFFFF",
        ink: "#10261E",
        muted: "#516860",
        line: "#DCE6E0",
        tint: "#DDF7EB",
        green: "#00764F",
        red: "#B62E31",
        dark,
      };
export function T({ children, size = 15, bold, color, style, ...props }) {
  const { c } = useUI();
  return (
    <Text
      {...props}
      style={[
        {
          color: color || c.ink,
          fontSize: size,
          fontWeight: bold ? "800" : "500",
          letterSpacing: size >= 24 ? -0.9 : 0,
          flexShrink: 1,
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}
export function Icon({ name, size = 22, color }) {
  const { c } = useUI();
  return (
    <MaterialCommunityIcons name={name} size={size} color={color || c.green} />
  );
}
export const Row = ({ children, style, wrap = false }) => (
  <View
    style={[
      {
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        flexWrap: wrap ? "wrap" : "nowrap",
      },
      style,
    ]}
  >
    {children}
  </View>
);
export function Card({ children, style }) {
  const { c } = useUI();
  return (
    <View
      style={[
        {
          borderWidth: 1,
          borderColor: c.line,
          backgroundColor: c.card,
          padding: 16,
          borderRadius: 20,
          gap: 12,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}
export function Tap({ onPress, children, style, disabled, ...props }) {
  const { c } = useUI();
  const [focus, setFocus] = React.useState(false);
  return (
    <Pressable
      accessibilityRole="button"
      {...props}
      onFocus={() => setFocus(true)}
      onBlur={() => setFocus(false)}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed, hovered }) => [
        { minHeight: 44, justifyContent: "center" },
        style,
        { opacity: disabled ? 0.45 : pressed ? 0.64 : hovered ? 0.84 : 1 },
        focus &&
          Platform.OS === "web" && {
            outlineColor: c.green,
            outlineWidth: 2,
            outlineStyle: "solid",
          },
      ]}
    >
      {children}
    </Pressable>
  );
}
export function Btn({
  label,
  icon,
  onPress,
  primary,
  active,
  danger,
  style,
  disabled,
}) {
  const { c } = useUI(),
    color = danger ? c.red : primary ? "white" : active ? c.green : c.ink;
  return (
    <Tap
      onPress={onPress}
      disabled={disabled}
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled, selected: !!active }}
      style={[
        {
          flexDirection: "row",
          alignItems: "center",
          gap: 7,
          borderRadius: 14,
          borderWidth: 1,
          borderColor: primary ? "#007953" : active ? c.green : c.line,
          backgroundColor: primary ? "#007953" : active ? c.tint : c.card,
          paddingHorizontal: 13,
          paddingVertical: 10,
          minHeight: primary ? 50 : 44,
        },
        style,
      ]}
    >
      {icon && <Icon name={icon} color={color} size={20} />}
      <T bold size={14} color={color}>
        {label}
      </T>
    </Tap>
  );
}
export function Input({ label, style, ...props }) {
  const { c } = useUI();
  return (
    <View style={{ gap: 6 }}>
      {label && (
        <T bold size={13}>
          {label}
        </T>
      )}
      <TextInput
        accessibilityLabel={label || props.placeholder}
        placeholderTextColor={c.muted}
        {...props}
        style={[
          Platform.OS === "web" && props.multiline && { scrollbarWidth: "none" },
          {
            color: c.ink,
            fontSize: 16,
            borderColor: c.line,
            backgroundColor: c.bg,
            borderWidth: 1,
            borderRadius: 13,
            minHeight: 48,
            padding: 12,
          },
          style,
        ]}
      />
    </View>
  );
}
export function Choices({ items, value, change }) {
  return (
    <Row wrap>
      {items.map((x) => (
        <Btn
          key={x}
          active={value === x}
          label={String(x)}
          onPress={() => change(x)}
        />
      ))}
    </Row>
  );
}
export function Title({ children, hint }) {
  const { c } = useUI();
  return (
    <View style={{ gap: 5 }}>
      <T bold size={28}>
        {children}
      </T>
      {hint && (
        <T color={c.muted} style={{ lineHeight: 21 }}>
          {hint}
        </T>
      )}
    </View>
  );
}
export function Avatar({ p, index = 0 }) {
  return (
    <View
      style={{
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: ["#D1F5E6", "#E4E7FF", "#FFE8CC", "#DAEFFC"][
          index % 4
        ],
      }}
    >
      <T bold color="#173A2D">
        {p.jersey ||
          p.name
            .split(/\s+/)
            .slice(0, 2)
            .map((s) => s[0])
            .join("")
            .toUpperCase()}
      </T>
    </View>
  );
}
