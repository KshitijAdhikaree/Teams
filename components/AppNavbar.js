import React from "react";
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, layout, pressedStyle, radii, shadows, spacing, typography } from "../utils/theme";

const navItems = [
  {
    key: "home",
    label: "Home",
    icon: "home-outline",
    activeIcon: "home",
    routeName: "SelectGame",
    isActive: (routeName) => ["SelectGame", "ShowPlayer", "RemovePlayer"].includes(routeName),
    getParams: () => undefined,
  },
  {
    key: "discover",
    label: "Discover",
    icon: "compass-outline",
    activeIcon: "compass",
    routeName: "Discover",
    isActive: (routeName) => routeName === "Discover",
    getParams: (selectedSport) => ({ selectedSport }),
  },
  {
    key: "add",
    label: "Add Player",
    icon: "person-add-outline",
    activeIcon: "person-add",
    routeName: "AddPlayer",
    isActive: (routeName) => routeName === "AddPlayer",
    getParams: (selectedSport) => ({ selectedSport }),
    prominent: true,
  },
  {
    key: "builder",
    label: "Build",
    icon: "git-merge-outline",
    activeIcon: "git-merge",
    routeName: "CreateTeam",
    isActive: (routeName, params) => routeName === "CreateTeam" && params?.initialTab !== "saved",
    getParams: (selectedSport) => ({ selectedSport, initialTab: "builder" }),
  },
  {
    key: "saved",
    label: "Saved",
    icon: "albums-outline",
    activeIcon: "albums",
    routeName: "CreateTeam",
    isActive: (routeName, params) =>
      routeName === "CreateTeam" && params?.initialTab === "saved",
    getParams: (selectedSport) => ({ selectedSport, initialTab: "saved" }),
  },
];

const AppNavbar = ({
  activeSport,
  currentParams,
  currentRouteName,
  hidden,
  onNavigate,
}) => {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const compact = width < 380;

  if (hidden) return null;

  return (
    <View
      pointerEvents="box-none"
      style={[styles.shell, { paddingBottom: Math.max(insets.bottom, spacing.sm) }]}
    >
      <View style={styles.bar}>
        {navItems.map((item) => {
          const active = item.isActive(currentRouteName, currentParams);
          const iconColor = item.prominent || active ? colors.ink : colors.mutedStrong;
          const showLabel = !item.prominent && (!compact || active);

          return (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={`${item.label} tab`}
              hitSlop={spacing.xxs}
              key={item.key}
              onPress={() => onNavigate(item.routeName, item.getParams(activeSport))}
              style={({ pressed }) => [
                styles.item,
                item.prominent && styles.prominentItem,
                active && !item.prominent && styles.itemActive,
                active && item.prominent && styles.prominentActive,
                pressed && pressedStyle,
              ]}
            >
              <Ionicons
                name={active ? item.activeIcon : item.icon}
                size={item.prominent ? 26 : 21}
                color={iconColor}
              />
              {showLabel && (
                <Text
                  numberOfLines={1}
                  style={[styles.label, active && styles.labelActive]}
                >
                  {item.label}
                </Text>
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};

export default AppNavbar;

const styles = StyleSheet.create({
  shell: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 50,
    elevation: 50,
    backgroundColor: "transparent",
    paddingHorizontal: spacing.md,
    alignItems: "center",
  },
  bar: {
    width: "100%",
    maxWidth: layout.maxWidth,
    minHeight: 68,
    borderRadius: radii.md,
    backgroundColor: colors.overlay,
    borderWidth: 1,
    borderColor: colors.overlayBorder,
    flexDirection: "row",
    alignItems: "center",
    padding: spacing.xs,
    gap: spacing.xxs,
    ...shadows.card,
  },
  item: {
    flex: 1,
    minWidth: 0,
    minHeight: 54,
    borderRadius: radii.sm,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xxs,
    paddingHorizontal: spacing.xxs,
  },
  itemActive: {
    backgroundColor: colors.primary,
  },
  prominentItem: {
    maxWidth: 58,
    height: 58,
    minHeight: 58,
    borderRadius: radii.pill,
    backgroundColor: colors.warning,
    marginTop: -22,
    borderWidth: 4,
    borderColor: colors.background,
    shadowColor: colors.warning,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.26,
    shadowRadius: 14,
    elevation: 8,
  },
  prominentActive: {
    backgroundColor: colors.warning,
    shadowOpacity: 0.32,
  },
  label: {
    color: colors.mutedStrong,
    fontSize: typography.tiny,
    fontWeight: "800",
    letterSpacing: 0,
  },
  labelActive: {
    color: colors.ink,
  },
});
