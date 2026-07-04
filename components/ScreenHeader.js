import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, layout, pressedStyle, radii, spacing, typography } from "../utils/theme";

const ScreenHeader = ({ title, subtitle, navigation, rightAction }) => {
  const insets = useSafeAreaInsets();
  const canGoBack = navigation?.canGoBack?.() ?? true;

  return (
    <View style={[styles.outer, { paddingTop: Math.max(insets.top + spacing.sm, spacing.xl) }]}>
      <View style={styles.container}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          accessibilityState={{ disabled: !canGoBack }}
          disabled={!canGoBack}
          hitSlop={spacing.xs}
          onPress={() => navigation?.goBack()}
          style={({ pressed }) => [
            styles.iconButton,
            !canGoBack && styles.iconButtonDisabled,
            pressed && canGoBack && pressedStyle,
          ]}
        >
          <Ionicons name="chevron-back" size={22} color={colors.text} />
        </Pressable>

        <View style={styles.copy}>
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          {!!subtitle && (
            <Text style={styles.subtitle} numberOfLines={1}>
              {subtitle}
            </Text>
          )}
        </View>

        {rightAction ? rightAction : <View style={[styles.iconButton, styles.placeholder]} />}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  outer: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
  },
  container: {
    width: "100%",
    maxWidth: layout.maxWidth,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  iconButton: {
    width: layout.touchTarget,
    height: layout.touchTarget,
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceSoft,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border,
  },
  iconButtonDisabled: {
    opacity: 0,
  },
  placeholder: {
    opacity: 0,
  },
  copy: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    color: colors.text,
    fontSize: typography.heading,
    fontWeight: "900",
    letterSpacing: 0,
  },
  subtitle: {
    color: colors.muted,
    fontSize: typography.small,
    marginTop: 2,
  },
});

export default ScreenHeader;
