import React, { useCallback, useMemo, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import ActionButton from "../components/ActionButton";
import EmptyState from "../components/EmptyState";
import ScreenHeader from "../components/ScreenHeader";
import { SPORTS, getSportMeta } from "../utils/sports";
import { getLineups, getPlayers } from "../utils/storage";
import { colors, layout, pressedStyle, radii, shadows, spacing, typography } from "../utils/theme";

const ShowPlayer = ({ navigation, route, preferredSports = [] }) => {
  const selectedSport = route.params?.selectedSport || preferredSports[0] || "Football";
  const sport = getSportMeta(selectedSport);
  const preferredKey = preferredSports.join("|");
  const [players, setPlayers] = useState([]);
  const [lineups, setLineups] = useState([]);
  const { width } = useWindowDimensions();
  const actionColumns = width >= 700 ? 4 : width < 380 ? 1 : 2;
  const actionCardBasis = actionColumns === 4 ? "22%" : actionColumns === 2 ? "46%" : "100%";

  const favoriteSports = useMemo(() => {
    const selected = new Set(preferredSports);
    return SPORTS.filter((item) => selected.has(item.name));
  }, [preferredKey]);

  const loadData = useCallback(async () => {
    const [nextPlayers, nextLineups] = await Promise.all([
      getPlayers(selectedSport),
      getLineups(selectedSport),
    ]);
    setPlayers(nextPlayers);
    setLineups(nextLineups);
  }, [selectedSport]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData]),
  );

  const actions = useMemo(
    () => [
      {
        title: "Roster",
        body: `${players.length} player${players.length === 1 ? "" : "s"}`,
        icon: "people-outline",
        onPress: () => navigation.navigate("RemovePlayer", { selectedSport }),
      },
      {
        title: "Add Player",
        body: "Name, jersey, role, skill",
        icon: "person-add-outline",
        onPress: () => navigation.navigate("AddPlayer", { selectedSport }),
      },
      {
        title: "Create Lineup",
        body: "Formations and team split",
        icon: "git-merge-outline",
        onPress: () => navigation.navigate("CreateTeam", { selectedSport }),
      },
      {
        title: "Saved",
        body: `${lineups.length} board${lineups.length === 1 ? "" : "s"}`,
        icon: "albums-outline",
        onPress: () => navigation.navigate("CreateTeam", { selectedSport, initialTab: "saved" }),
      },
    ],
    [lineups.length, navigation, players.length, selectedSport],
  );

  const renderSportShortcut = (item) => {
    const selected = item.name === selectedSport;

    return (
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected }}
        accessibilityLabel={`Switch to ${item.name}`}
        hitSlop={spacing.xxs}
        key={item.name}
        onPress={() => navigation.navigate("ShowPlayer", { selectedSport: item.name })}
        style={({ pressed }) => [styles.sportChip, selected && styles.sportChipActive, pressed && pressedStyle]}
      >
        <View style={[styles.sportIcon, { backgroundColor: `${item.accent}22` }]}>
          <MaterialCommunityIcons name={item.icon} size={21} color={item.accent} />
        </View>
        <Text style={[styles.sportName, selected && styles.sportNameActive]} numberOfLines={1}>
          {item.name}
        </Text>
      </Pressable>
    );
  };

  const renderLineup = (item) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Open ${item.name}`}
      hitSlop={spacing.xxs}
      key={item.id}
      onPress={() => navigation.navigate("Field", { selectedSport, lineup: item })}
      style={({ pressed }) => [styles.lineupCard, pressed && pressedStyle]}
    >
      <View style={styles.lineupIcon}>
        <Ionicons name="map-outline" size={20} color={sport.accent} />
      </View>
      <View style={styles.lineupBody}>
        <Text style={styles.lineupTitle}>{item.name}</Text>
        <Text style={styles.lineupMeta}>
          {item.formationName || "Custom"} - {item.players.length} players
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={colors.muted} />
    </Pressable>
  );

  return (
    <View style={styles.container}>
      <ScreenHeader title={selectedSport} subtitle="Team dashboard" navigation={navigation} />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.summaryCard}>
          <View style={[styles.summaryIcon, { backgroundColor: `${sport.accent}22` }]}>
            <MaterialCommunityIcons name={sport.icon} size={36} color={sport.accent} />
          </View>
          <View style={styles.summaryCopy}>
            <Text style={styles.summaryTitle}>{selectedSport}</Text>
            <Text style={styles.summaryMeta}>{sport.rosterSize} active players on field</Text>
          </View>
          <View style={styles.summaryStats}>
            <Text style={styles.bigNumber}>{players.length}</Text>
            <Text style={styles.smallLabel}>Roster</Text>
          </View>
        </View>

        <View style={styles.sectionHeaderCompact}>
          <Text style={styles.sectionTitle}>Your Sports</Text>
          <Pressable
            accessibilityRole="button"
            hitSlop={spacing.xs}
            onPress={() => navigation.navigate("OnboardingSports", { mode: "edit" })}
          >
            {({ pressed }) => <Text style={[styles.linkText, pressed && styles.linkPressed]}>Add Sport</Text>}
          </Pressable>
        </View>
        <View style={styles.railWrap}>
          {favoriteSports.length ? (
            <ScrollView
              horizontal
              contentContainerStyle={styles.sportsRail}
              showsHorizontalScrollIndicator={false}
            >
              {favoriteSports.map(renderSportShortcut)}
            </ScrollView>
          ) : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Choose sports"
              onPress={() => navigation.navigate("OnboardingSports", { mode: "edit" })}
              style={({ pressed }) => [styles.addSportPrompt, pressed && pressedStyle]}
            >
              <Ionicons name="add-circle-outline" size={22} color={colors.primary} />
              <Text style={styles.addSportPromptText}>Choose sports</Text>
            </Pressable>
          )}
        </View>

        <View style={styles.actionGrid}>
          {actions.map((action) => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={action.title}
              hitSlop={spacing.xxs}
              key={action.title}
              onPress={action.onPress}
              style={({ pressed }) => [
                styles.actionCard,
                { flexBasis: actionCardBasis },
                pressed && pressedStyle,
              ]}
            >
              <Ionicons name={action.icon} size={24} color={colors.primary} />
              <Text style={styles.actionTitle}>{action.title}</Text>
              <Text style={styles.actionBody}>{action.body}</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Lineups</Text>
          <ActionButton
            title="New"
            icon="add"
            size="sm"
            onPress={() => navigation.navigate("CreateTeam", { selectedSport })}
            style={styles.smallButton}
          />
        </View>

        {lineups.length ? (
          <View style={styles.lineups}>{lineups.slice(0, 4).map(renderLineup)}</View>
        ) : (
          <EmptyState
            icon="map-outline"
            title="No saved lineups"
            body="Create a board, place players, then save it here."
            actionTitle="Create Lineup"
            onAction={() => navigation.navigate("CreateTeam", { selectedSport })}
          />
        )}
      </ScrollView>
    </View>
  );
};

export default ShowPlayer;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: spacing.md,
    paddingBottom: 132,
  },
  summaryCard: {
    width: "100%",
    maxWidth: layout.maxWidth,
    alignSelf: "center",
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    ...shadows.card,
  },
  summaryIcon: {
    width: 64,
    height: 64,
    borderRadius: radii.md,
    alignItems: "center",
    justifyContent: "center",
  },
  summaryCopy: {
    flex: 1,
    minWidth: 0,
  },
  summaryTitle: {
    color: colors.text,
    fontSize: typography.heading,
    fontWeight: "900",
  },
  summaryMeta: {
    color: colors.muted,
    fontSize: typography.small,
    marginTop: 3,
  },
  summaryStats: {
    alignItems: "center",
    backgroundColor: colors.surfaceSoft,
    borderRadius: radii.sm,
    minWidth: 72,
    paddingVertical: spacing.sm,
  },
  bigNumber: {
    color: colors.text,
    fontSize: 26,
    fontWeight: "900",
  },
  smallLabel: {
    color: colors.muted,
    fontSize: typography.tiny,
    fontWeight: "800",
  },
  sectionHeaderCompact: {
    width: "100%",
    maxWidth: layout.maxWidth,
    alignSelf: "center",
    marginTop: spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  railWrap: {
    width: "100%",
    maxWidth: layout.maxWidth,
    alignSelf: "center",
  },
  sportsRail: {
    paddingTop: spacing.sm,
    gap: spacing.sm,
  },
  sportChip: {
    width: 112,
    minHeight: 76,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    padding: spacing.sm,
    justifyContent: "space-between",
  },
  sportChipActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  sportIcon: {
    width: 34,
    height: 34,
    borderRadius: radii.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  sportName: {
    color: colors.text,
    fontSize: typography.small,
    fontWeight: "900",
  },
  sportNameActive: {
    color: colors.primary,
  },
  addSportPrompt: {
    minHeight: 56,
    marginTop: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
  addSportPromptText: {
    color: colors.text,
    fontSize: typography.body,
    fontWeight: "900",
  },
  linkText: {
    color: colors.primary,
    fontSize: typography.small,
    fontWeight: "900",
  },
  linkPressed: {
    opacity: 0.7,
  },
  actionGrid: {
    width: "100%",
    maxWidth: layout.maxWidth,
    alignSelf: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
    marginTop: spacing.md,
  },
  actionCard: {
    flexGrow: 1,
    minHeight: 126,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  actionTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "900",
    marginTop: spacing.md,
  },
  actionBody: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 4,
    lineHeight: 17,
  },
  sectionHeader: {
    width: "100%",
    maxWidth: layout.maxWidth,
    alignSelf: "center",
    marginTop: spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: "900",
  },
  smallButton: {
    minWidth: 86,
  },
  lineups: {
    width: "100%",
    maxWidth: layout.maxWidth,
    alignSelf: "center",
    paddingTop: spacing.sm,
  },
  lineupCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  lineupIcon: {
    width: 42,
    height: 42,
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  lineupBody: {
    flex: 1,
    minWidth: 0,
  },
  lineupTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "800",
  },
  lineupMeta: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 3,
  },
});
