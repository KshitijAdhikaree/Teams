import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import ActionButton from "../components/ActionButton";
import { SPORTS } from "../utils/sports";
import { savePreferredSports } from "../utils/storage";
import { colors, layout, pressedStyle, radii, shadows, spacing, typography } from "../utils/theme";

const OnboardingSports = ({ navigation, route, onComplete, preferredSports = [] }) => {
  const editing = route.params?.mode === "edit";
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const columns = width >= 760 ? 3 : width < 430 ? 1 : 2;
  const cardBasis = columns === 3 ? "31%" : columns === 2 ? "47%" : "100%";
  const preferredKey = preferredSports.join("|");
  const intro = useRef(new Animated.Value(0)).current;
  const [selectedSports, setSelectedSports] = useState(preferredSports);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setSelectedSports(preferredSports);
  }, [preferredKey]);

  useEffect(() => {
    Animated.timing(intro, {
      toValue: 1,
      duration: 460,
      useNativeDriver: true,
    }).start();
  }, [intro]);

  const selectedSet = useMemo(() => new Set(selectedSports), [selectedSports]);

  const toggleSport = (sportName) => {
    setSelectedSports((current) =>
      current.includes(sportName)
        ? current.filter((item) => item !== sportName)
        : [...current, sportName],
    );
  };

  const handleContinue = async () => {
    if (!selectedSports.length || saving) return;
    setSaving(true);
    const savedSports = await savePreferredSports(selectedSports);
    onComplete?.(savedSports);
    navigation.reset({ index: 0, routes: [{ name: "SelectGame" }] });
    setSaving(false);
  };

  return (
    <View style={styles.container}>
      <Animated.View
        style={[
          styles.content,
          {
            paddingTop: Math.max(insets.top + spacing.xl, 58),
            opacity: intro,
            transform: [
              {
                translateY: intro.interpolate({
                  inputRange: [0, 1],
                  outputRange: [18, 0],
                }),
              },
            ],
          },
        ]}
      >
        <View style={styles.headerRow}>
          <View style={styles.brandMark}>
            <MaterialCommunityIcons name="trophy-variant" size={30} color={colors.ink} />
          </View>
          {editing && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close sport preferences"
              hitSlop={spacing.xs}
              onPress={() => navigation.goBack()}
              style={({ pressed }) => [styles.closeButton, pressed && pressedStyle]}
            >
              <Ionicons name="close" size={22} color={colors.text} />
            </Pressable>
          )}
        </View>

        <View style={styles.heroCopy}>
          <Text style={styles.kicker}>{editing ? "Preferences" : "TeamUp"}</Text>
          <Text style={styles.title}>{editing ? "Choose your sports" : "What do you want to play today?"}</Text>
          <Text style={styles.subtitle}>
            Pick one or more favorites. Your Home screen and recommendations will stay focused on them.
          </Text>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.grid}>
            {SPORTS.map((sport) => {
              const selected = selectedSet.has(sport.name);

              return (
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: selected }}
                  accessibilityLabel={`Select ${sport.name}`}
                  hitSlop={spacing.xxs}
                  key={sport.name}
                  onPress={() => toggleSport(sport.name)}
                  style={({ pressed }) => [
                    styles.sportCard,
                    { flexBasis: cardBasis },
                    selected && styles.sportCardSelected,
                    pressed && pressedStyle,
                  ]}
                >
                  <View style={styles.cardTopRow}>
                    <View style={[styles.sportIcon, { backgroundColor: `${sport.accent}22` }]}>
                      <MaterialCommunityIcons name={sport.icon} size={28} color={sport.accent} />
                    </View>
                    <View style={[styles.checkCircle, selected && styles.checkCircleSelected]}>
                      {selected && <Ionicons name="checkmark" size={17} color={colors.ink} />}
                    </View>
                  </View>
                  <Text style={styles.sportTitle}>{sport.name}</Text>
                  <Text style={styles.sportMeta}>{sport.rosterSize} players on field</Text>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom + spacing.md, spacing.lg) }]}>
          <View style={styles.selectionPill}>
            <Ionicons name="checkmark-circle-outline" size={18} color={colors.primary} />
            <Text style={styles.selectionText}>
              {selectedSports.length ? `${selectedSports.length} selected` : "Select at least one sport"}
            </Text>
          </View>
          <ActionButton
            title={editing ? "Save Sports" : "Continue"}
            icon={editing ? "save-outline" : "arrow-forward"}
            loading={saving}
            disabled={!selectedSports.length}
            onPress={handleContinue}
            style={styles.cta}
          />
        </View>
      </Animated.View>
    </View>
  );
};

export default OnboardingSports;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
    width: "100%",
    maxWidth: layout.maxWidth,
    alignSelf: "center",
    paddingHorizontal: spacing.md,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.xl,
  },
  brandMark: {
    width: 60,
    height: 60,
    borderRadius: radii.md,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    ...shadows.subtle,
  },
  closeButton: {
    width: 46,
    height: 46,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  heroCopy: {
    marginBottom: spacing.lg,
  },
  kicker: {
    color: colors.primary,
    fontSize: typography.small,
    fontWeight: "900",
    textTransform: "uppercase",
    letterSpacing: 0,
    marginBottom: spacing.xs,
  },
  title: {
    color: colors.text,
    fontSize: 32,
    fontWeight: "900",
    letterSpacing: 0,
    lineHeight: 40,
  },
  subtitle: {
    color: colors.muted,
    fontSize: typography.body,
    lineHeight: 22,
    marginTop: spacing.sm,
    maxWidth: 560,
  },
  scrollContent: {
    paddingBottom: spacing.md,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
  },
  sportCard: {
    flexGrow: 1,
    minHeight: 146,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    padding: spacing.md,
    ...shadows.subtle,
  },
  sportCardSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  cardTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.lg,
  },
  sportIcon: {
    width: 52,
    height: 52,
    borderRadius: radii.md,
    alignItems: "center",
    justifyContent: "center",
  },
  checkCircle: {
    width: 28,
    height: 28,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surfaceSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  checkCircleSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  sportTitle: {
    color: colors.text,
    fontSize: typography.subheading,
    fontWeight: "900",
  },
  sportMeta: {
    color: colors.muted,
    fontSize: typography.small,
    marginTop: spacing.xs,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  selectionPill: {
    flex: 1,
    minHeight: 46,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  selectionText: {
    color: colors.text,
    fontSize: typography.small,
    fontWeight: "800",
  },
  cta: {
    minWidth: 148,
  },
});



