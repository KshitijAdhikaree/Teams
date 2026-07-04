import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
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
import { SPORTS } from "../utils/sports";
import { getSportStats } from "../utils/storage";
import { colors, layout, pressedStyle, radii, shadows, spacing, typography } from "../utils/theme";

const Discover = ({ navigation, preferredSports = [] }) => {
  const { width } = useWindowDimensions();
  const cardBasis = width >= 700 ? "31%" : width < 420 ? "100%" : "47%";
  const sportKey = preferredSports.join("|");
  const intro = useRef(new Animated.Value(0)).current;
  const [statsBySport, setStatsBySport] = useState({});

  const visibleSports = useMemo(() => {
    const selected = new Set(preferredSports);
    return SPORTS.filter((sport) => selected.has(sport.name));
  }, [sportKey]);

  useEffect(() => {
    Animated.timing(intro, {
      toValue: 1,
      duration: 340,
      useNativeDriver: true,
    }).start();
  }, [intro]);

  useFocusEffect(
    useCallback(() => {
      let mounted = true;

      const loadStats = async () => {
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

  const recommendations = useMemo(
    () =>
      visibleSports.map((sport) => {
        const stats = statsBySport[sport.name] || { playerCount: 0, lineupCount: 0 };

        if (!stats.playerCount) {
          return {
            sport,
            icon: "person-add-outline",
            title: `Start a ${sport.name} roster`,
            body: "Add your first players so lineup building is ready when practice starts.",
            actionLabel: "Add Players",
            onPress: () => navigation.navigate("AddPlayer", { selectedSport: sport.name }),
          };
        }

        if (stats.playerCount < sport.rosterSize) {
          return {
            sport,
            icon: "people-outline",
            title: `Complete your ${sport.name} squad`,
            body: `${sport.rosterSize - stats.playerCount} more player${sport.rosterSize - stats.playerCount === 1 ? "" : "s"} gets you to a full side.`,
            actionLabel: "Add More",
            onPress: () => navigation.navigate("AddPlayer", { selectedSport: sport.name }),
          };
        }

        if (!stats.lineupCount) {
          return {
            sport,
            icon: "git-merge-outline",
            title: `Build a ${sport.name} lineup`,
            body: "Your roster is ready. Create a balanced board and save it for game day.",
            actionLabel: "Build",
            onPress: () => navigation.navigate("CreateTeam", { selectedSport: sport.name, initialTab: "builder" }),
          };
        }

        return {
          sport,
          icon: "albums-outline",
          title: `Review ${sport.name} boards`,
          body: `${stats.lineupCount} saved lineup${stats.lineupCount === 1 ? "" : "s"} ready to revisit or duplicate.`,
          actionLabel: "Open Saved",
          onPress: () => navigation.navigate("CreateTeam", { selectedSport: sport.name, initialTab: "saved" }),
        };
      }),
    [navigation, statsBySport, visibleSports],
  );

  const formationIdeas = useMemo(
    () =>
      visibleSports
        .flatMap((sport) =>
          sport.formations.slice(0, 2).map((formation) => ({ sport, formation })),
        )
        .slice(0, 6),
    [visibleSports],
  );

  if (!visibleSports.length) {
    return (
      <View style={styles.container}>
        <ScreenHeader title="Discover" subtitle="Recommendations" navigation={navigation} />
        <View style={styles.emptyWrap}>
          <EmptyState
            icon="compass-outline"
            title="Choose sports first"
            body="Pick your favorite sports to get useful roster and lineup suggestions."
            actionTitle="Choose Sports"
            onAction={() => navigation.navigate("OnboardingSports", { mode: "edit" })}
          />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScreenHeader title="Discover" subtitle="Recommended for you" navigation={navigation} />
      <Animated.View style={[styles.animatedHost, { opacity: intro }]}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.heroCard}>
            <View style={styles.heroIcon}>
              <Ionicons name="sparkles-outline" size={26} color={colors.ink} />
            </View>
            <View style={styles.heroCopy}>
              <Text style={styles.heroTitle}>Recommended for You</Text>
              <Text style={styles.heroText}>
                Smart next steps based on your selected sports, roster depth, and saved lineups.
              </Text>
            </View>
            <ActionButton
              title="Add Sport"
              icon="add-circle-outline"
              size="sm"
              variant="secondary"
              onPress={() => navigation.navigate("OnboardingSports", { mode: "edit" })}
              style={styles.heroButton}
            />
          </View>

          <View style={styles.grid}>
            {recommendations.map((item) => (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={item.title}
                hitSlop={spacing.xxs}
                key={item.title}
                onPress={item.onPress}
                style={({ pressed }) => [
                  styles.recommendationCard,
                  { flexBasis: cardBasis },
                  pressed && pressedStyle,
                ]}
              >
                <View style={styles.cardHeader}>
                  <View style={[styles.sportIcon, { backgroundColor: `${item.sport.accent}22` }]}>
                    <MaterialCommunityIcons name={item.sport.icon} size={24} color={item.sport.accent} />
                  </View>
                  <Ionicons name={item.icon} size={22} color={colors.primary} />
                </View>
                <Text style={styles.cardTitle}>{item.title}</Text>
                <Text style={styles.cardBody}>{item.body}</Text>
                <Text style={styles.cardLink}>{item.actionLabel}</Text>
              </Pressable>
            ))}
          </View>

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Formation Ideas</Text>
            <Text style={styles.sectionMeta}>{formationIdeas.length} options</Text>
          </View>

          <View style={styles.ideasList}>
            {formationIdeas.map(({ sport, formation }) => (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Build ${sport.name} ${formation.name}`}
                hitSlop={spacing.xxs}
                key={`${sport.name}-${formation.name}`}
                onPress={() =>
                  navigation.navigate("CreateTeam", {
                    selectedSport: sport.name,
                    initialTab: "builder",
                    suggestedFormation: formation.name,
                  })
                }
                style={({ pressed }) => [styles.ideaRow, pressed && pressedStyle]}
              >
                <View style={[styles.ideaIcon, { backgroundColor: `${sport.accent}22` }]}>
                  <MaterialCommunityIcons name={sport.icon} size={22} color={sport.accent} />
                </View>
                <View style={styles.ideaCopy}>
                  <Text style={styles.ideaTitle}>{formation.name}</Text>
                  <Text style={styles.ideaMeta}>{sport.name} setup</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color={colors.muted} />
              </Pressable>
            ))}
          </View>
        </ScrollView>
      </Animated.View>
    </View>
  );
};

export default Discover;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  animatedHost: {
    flex: 1,
  },
  content: {
    paddingHorizontal: spacing.md,
    paddingBottom: 132,
  },
  emptyWrap: {
    flex: 1,
    paddingHorizontal: spacing.md,
    justifyContent: "center",
  },
  heroCard: {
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
  heroIcon: {
    width: 52,
    height: 52,
    borderRadius: radii.md,
    backgroundColor: colors.warning,
    alignItems: "center",
    justifyContent: "center",
  },
  heroCopy: {
    flex: 1,
    minWidth: 0,
  },
  heroTitle: {
    color: colors.text,
    fontSize: typography.subheading,
    fontWeight: "900",
  },
  heroText: {
    color: colors.muted,
    fontSize: typography.small,
    lineHeight: 18,
    marginTop: 3,
  },
  heroButton: {
    minWidth: 112,
  },
  grid: {
    width: "100%",
    maxWidth: layout.maxWidth,
    alignSelf: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
    marginTop: spacing.md,
  },
  recommendationCard: {
    flexGrow: 1,
    minHeight: 174,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    ...shadows.subtle,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.md,
  },
  sportIcon: {
    width: 44,
    height: 44,
    borderRadius: radii.md,
    alignItems: "center",
    justifyContent: "center",
  },
  cardTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "900",
  },
  cardBody: {
    color: colors.muted,
    fontSize: typography.small,
    lineHeight: 18,
    marginTop: spacing.xs,
    flex: 1,
  },
  cardLink: {
    color: colors.primary,
    fontSize: typography.small,
    fontWeight: "900",
    marginTop: spacing.md,
  },
  sectionHeader: {
    width: "100%",
    maxWidth: layout.maxWidth,
    alignSelf: "center",
    marginTop: spacing.lg,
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
  ideasList: {
    width: "100%",
    maxWidth: layout.maxWidth,
    alignSelf: "center",
  },
  ideaRow: {
    minHeight: 72,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    padding: spacing.md,
    marginBottom: spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  ideaIcon: {
    width: 42,
    height: 42,
    borderRadius: radii.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  ideaCopy: {
    flex: 1,
    minWidth: 0,
  },
  ideaTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "900",
  },
  ideaMeta: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 3,
  },
});
