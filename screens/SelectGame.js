import React, { useCallback, useMemo, useState } from "react";
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import ActionButton from "../components/ActionButton";
import EmptyState from "../components/EmptyState";
import { SPORTS } from "../utils/sports";
import { getSportStats } from "../utils/storage";
import { colors, layout, pressedStyle, radii, shadows, spacing, typography } from "../utils/theme";

const SelectGame = ({ navigation, preferredSports = [] }) => {
  const [statsBySport, setStatsBySport] = useState({});
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const columns = width >= 760 ? 3 : width < 360 ? 1 : 2;
  const gridGap = spacing.sm;
  const listWidth = Math.min(width - spacing.md * 2, layout.maxWidth);
  const sportCardWidth = columns === 1 ? listWidth : (listWidth - gridGap * (columns - 1)) / columns;
  const preferredKey = preferredSports.join("|");

  const visibleSports = useMemo(() => {
    const selected = new Set(preferredSports);
    return SPORTS.filter((sport) => selected.has(sport.name));
  }, [preferredKey]);

  const totalStats = useMemo(
    () =>
      Object.values(statsBySport).reduce(
        (acc, item) => ({
          players: acc.players + (item.playerCount || 0),
          lineups: acc.lineups + (item.lineupCount || 0),
        }),
        { players: 0, lineups: 0 },
      ),
    [statsBySport],
  );

  useFocusEffect(
    useCallback(() => {
      let mounted = true;

      const loadStats = async () => {
        if (!visibleSports.length) {
          setStatsBySport({});
          return;
        }

        const stats = await Promise.all(visibleSports.map((sport) => getSportStats(sport.name)));
        if (!mounted) return;

        setStatsBySport(
          stats.reduce((acc, item) => {
            acc[item.sport] = item;
            return acc;
          }, {}),
        );
      };

      loadStats();
      return () => {
        mounted = false;
      };
    }, [visibleSports]),
  );

  const openPreferenceEditor = () => {
    navigation.navigate("OnboardingSports", { mode: "edit" });
  };

  const renderSport = ({ item }) => {
    const stats = statsBySport[item.name] || { playerCount: 0, lineupCount: 0 };

    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Open ${item.name}`}
        hitSlop={spacing.xxs}
        onPress={() => navigation.navigate("ShowPlayer", { selectedSport: item.name })}
        style={({ pressed }) => [
          styles.card,
          { width: sportCardWidth },
          columns === 1 && styles.cardSingle,
          pressed && pressedStyle,
        ]}
      >
        <View style={styles.cardHeader}>
          <View style={[styles.iconWrap, { backgroundColor: `${item.accent}22` }]}>
            <MaterialCommunityIcons name={item.icon} size={columns === 1 ? 28 : 24} color={item.accent} />
          </View>
          <View style={styles.cardBody}>
            <Text style={styles.cardTitle} numberOfLines={1}>{item.name}</Text>
            <Text style={styles.cardMeta} numberOfLines={1}>{item.rosterSize} on field</Text>
          </View>
        </View>
        <View style={styles.statsRow}>
          <View style={styles.statPill}>
            <Text style={styles.statValue}>{stats.playerCount}</Text>
            <Text style={styles.statLabel}>Players</Text>
          </View>
          <View style={styles.statPill}>
            <Text style={styles.statValue}>{stats.lineupCount}</Text>
            <Text style={styles.statLabel}>Lineups</Text>
          </View>
        </View>
      </Pressable>
    );
  };

  return (
    <View style={styles.container}>
      <View style={[styles.hero, { paddingTop: Math.max(insets.top + spacing.xl, 64) }]}>
        <View style={styles.brandRow}>
          <View style={styles.brandMark}>
            <MaterialCommunityIcons name="trophy-variant" size={32} color={colors.ink} />
          </View>
          <View style={styles.heroCopy}>
            <Text style={styles.kicker}>TeamUp</Text>
            <Text style={styles.title}>Home</Text>
            <Text style={styles.subtitle}>Your selected sports, rosters, and saved lineups in one place.</Text>
          </View>
        </View>

        <View style={styles.heroFooter}>
          <View style={styles.heroStatsRow}>
            <View style={styles.heroStat}>
              <Text style={styles.heroNumber}>{totalStats.players}</Text>
              <Text style={styles.heroLabel}>Players</Text>
            </View>
            <View style={styles.heroStat}>
              <Text style={styles.heroNumber}>{totalStats.lineups}</Text>
              <Text style={styles.heroLabel}>Lineups</Text>
            </View>
          </View>
          <ActionButton
            title="Add Sport"
            icon="add-circle-outline"
            onPress={openPreferenceEditor}
            style={styles.addButton}
          />
        </View>
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Your Sports</Text>
        <Text style={styles.sectionMeta}>{visibleSports.length} selected</Text>
      </View>

      {visibleSports.length ? (
        <FlatList
          key={`sports-${columns}`}
          data={visibleSports}
          keyExtractor={(item) => item.name}
          renderItem={renderSport}
          numColumns={columns}
          columnWrapperStyle={columns > 1 ? [styles.column, { gap: gridGap }] : undefined}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      ) : (
        <View style={styles.emptyWrap}>
          <EmptyState
            icon="trophy-outline"
            title="No sports selected"
            body="Choose your favorite sports to personalize Home and recommendations."
            actionTitle="Add Sport"
            onAction={openPreferenceEditor}
          />
        </View>
      )}
    </View>
  );
};

export default SelectGame;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.md,
  },
  hero: {
    width: "100%",
    maxWidth: layout.maxWidth,
    alignSelf: "center",
    paddingBottom: spacing.lg,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  brandMark: {
    width: 62,
    height: 62,
    borderRadius: radii.md,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    ...shadows.subtle,
  },
  heroCopy: {
    flex: 1,
    minWidth: 0,
  },
  kicker: {
    color: colors.primary,
    fontSize: typography.small,
    fontWeight: "900",
    textTransform: "uppercase",
    letterSpacing: 0,
  },
  title: {
    color: colors.text,
    fontSize: typography.title,
    fontWeight: "900",
    letterSpacing: 0,
  },
  subtitle: {
    color: colors.muted,
    fontSize: typography.small,
    marginTop: 3,
    lineHeight: 18,
  },
  heroFooter: {
    marginTop: spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  heroStatsRow: {
    flex: 1,
    flexDirection: "row",
    gap: spacing.sm,
  },
  heroStat: {
    flex: 1,
    minHeight: 58,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    alignItems: "center",
  },
  heroNumber: {
    color: colors.text,
    fontSize: typography.heading,
    fontWeight: "900",
  },
  heroLabel: {
    color: colors.muted,
    fontSize: typography.tiny,
    fontWeight: "800",
  },
  addButton: {
    minWidth: 136,
  },
  sectionHeader: {
    width: "100%",
    maxWidth: layout.maxWidth,
    alignSelf: "center",
    marginBottom: spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: "900",
  },
  sectionMeta: {
    color: colors.muted,
    fontSize: typography.small,
    fontWeight: "800",
  },
  list: {
    width: "100%",
    maxWidth: layout.maxWidth,
    alignSelf: "center",
    paddingBottom: 132,
  },
  column: {
    justifyContent: "flex-start",
  },
  card: {
    minHeight: 118,
    flexGrow: 0,
    flexShrink: 0,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.sm,
    marginBottom: spacing.sm,
    ...shadows.subtle,
  },
  cardSingle: {
    minHeight: 108,
  },
  cardHeader: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  iconWrap: {
    width: 42,
    height: 42,
    borderRadius: radii.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  cardBody: {
    flex: 1,
    minWidth: 0,
  },
  cardTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "900",
  },
  cardMeta: {
    color: colors.muted,
    fontSize: typography.tiny,
    marginTop: 2,
    fontWeight: "800",
  },
  statsRow: {
    flexDirection: "row",
    gap: spacing.xs,
  },
  statPill: {
    flex: 1,
    minHeight: 34,
    backgroundColor: colors.surfaceSoft,
    borderRadius: radii.sm,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.xs,
    alignItems: "center",
    justifyContent: "center",
  },
  statValue: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "900",
  },
  statLabel: {
    color: colors.muted,
    fontSize: 9,
    marginTop: 1,
    fontWeight: "800",
  },
  emptyWrap: {
    flex: 1,
    justifyContent: "center",
    paddingBottom: 132,
  },
});
