import React from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, layout, pressedStyle, radii, spacing, typography } from "../utils/theme";

const ActionButton = ({
  title,
  icon,
  onPress,
  variant = "primary",
  disabled = false,
  loading = false,
  style,
  size = "md",
  accessibilityLabel,
}) => {
  const tone = toneByVariant[variant] || toneByVariant.primary;
  const inactive = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || title}
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      hitSlop={spacing.xxs}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        size === "sm" && styles.small,
        tone.button,
        inactive && styles.disabled,
        pressed && !inactive && pressedStyle,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={tone.loader} size="small" />
      ) : (
        <>
          {!!icon && <Ionicons name={icon} size={size === "sm" ? 16 : 18} color={tone.icon} />}
          <Text style={[styles.label, tone.label, inactive && styles.disabledLabel]} numberOfLines={1}>
            {title}
          </Text>
        </>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  button: {
    minHeight: 50,
    minWidth: layout.touchTarget,
    borderRadius: radii.sm,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
  },
  small: {
    minHeight: 40,
    paddingHorizontal: spacing.sm,
  },
  primary: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  secondary: {
    backgroundColor: colors.surfaceSoft,
    borderColor: colors.border,
  },
  ghost: {
    backgroundColor: "transparent",
    borderColor: colors.border,
  },
  danger: {
    backgroundColor: colors.danger,
    borderColor: colors.danger,
  },
  disabled: {
    opacity: 0.45,
  },
  label: {
    fontSize: typography.body,
    fontWeight: "800",
    letterSpacing: 0,
  },
  defaultLabel: {
    color: colors.text,
  },
  primaryLabel: {
    color: colors.ink,
  },
  dangerLabel: {
    color: colors.ink,
  },
  disabledLabel: {
    color: colors.muted,
  },
});

const toneByVariant = {
  primary: {
    button: styles.primary,
    label: styles.primaryLabel,
    icon: colors.ink,
    loader: colors.ink,
  },
  secondary: {
    button: styles.secondary,
    label: styles.defaultLabel,
    icon: colors.text,
    loader: colors.text,
  },
  ghost: {
    button: styles.ghost,
    label: styles.defaultLabel,
    icon: colors.text,
    loader: colors.text,
  },
  danger: {
    button: styles.danger,
    label: styles.dangerLabel,
    icon: colors.ink,
    loader: colors.ink,
  },
};

export default ActionButton;
