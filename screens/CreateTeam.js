import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import ActionButton from "../components/ActionButton";
import EmptyState from "../components/EmptyState";
import ScreenHeader from "../components/ScreenHeader";
import SearchInput from "../components/SearchInput";
import { getSportMeta } from "../utils/sports";
import { deleteLineup, duplicateLineup, getLineups, getPlayers } from "../utils/storage";
import { generateBalancedTeams } from "../utils/teamGenerator";
import { colors, layout, pressedStyle, radii, shadows, spacing, typography } from "../utils/theme";

const CreateTeam = ({ navigation, route }) => {
  const selectedSport = route.params?.selectedSport || "Football";
  const mode = route.params?.initialTab === "saved" ? "saved" : "builder";
  const suggestedFormation = route.params?.suggestedFormation;
  const sport = getSportMeta(selectedSport);
  const { width } = useWindowDimensions();
  const teamCardBasis = width >= 700 ? "31%" : width < 420 ? "100%" : "47%";
  const [players, setPlayers] = useState([]);
  const [lineups, setLineups] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [formationName, setFormationName] = useState(suggestedFormation || sport.formations[0]?.name || "Custom");
  const [teamCount, setTeamCount] = useState(2);
  const [teams, setTeams] = useState([]);

  const loadData = useCallback(async () => {
    const [nextPlayers, nextLineups] = await Promise.all([
      getPlayers(selectedSport),
      getLineups(selectedSport),
    ]);
    setPlayers(nextPlayers);
    setLineups(nextLineups);
    setSelectedIds((current) => current.filter((id) => nextPlayers.some((player) => player.id === id)));
  }, [selectedSport]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData]),
  );

  useEffect(() => {
    setFormationName(suggestedFormation || sport.formations[0]?.name || "Custom");
    setSelectedIds([]);
    setSearchQuery("");
    setTeams([]);
  }, [selectedSport, suggestedFormation]);

  const filteredPlayers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return players;
    return players.filter((player) => {
      const haystack = `${player.name} ${player.position} ${player.jersey} ${player.availability}`.toLowerCase();
      return haystack.includes(query);
    });
  }, [players, searchQuery]);

  const selectedPlayers = useMemo(
    () => players.filter((player) => selectedIds.includes(player.id)),
    [players, selectedIds],
  );

  const togglePlayer = (playerId) => {
    setSelectedIds((current) =>
      current.includes(playerId)
        ? current.filter((id) => id !== playerId)
        : [...current, playerId],
    );
  };

  const handleGenerateTeams = () => {
    if (selectedPlayers.length < teamCount) {
      Alert.alert("More players needed", "Select at least one player for each team.");
      return;
    }
    setTeams(generateBalancedTeams(selectedPlayers, teamCount));
  };

  const openField = () => {
    if (!selectedPlayers.length) {
      Alert.alert("Select players", "Choose players before opening the board.");
      return;
    }

    navigation.navigate("Field", {
      selectedSport,
      selectedPlayers,
      formationName,
      teams,
      lineupName: `${selectedSport} ${formationName}`,
    });
  };

  const handleDuplicate = async (lineupId) => {
    await duplicateLineup(selectedSport, lineupId);
    loadData();
  };

  const handleDeleteLineup = (lineupId) => {
    Alert.alert("Delete lineup", "Remove this saved board?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          await deleteLineup(selectedSport, lineupId);
          loadData();
        },
      },
    ]);
  };

  const selectAvailable = () => {
    setSelectedIds(players.filter((player) => player.availability !== "Unavailable").map((player) => player.id));
  };

  const openBuilder = () => {
    navigation.navigate("CreateTeam", { selectedSport, initialTab: "builder" });
  };

  const renderChip = (label, selected, onPress) => (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      hitSlop={spacing.xxs}
      key={label}
      onPress={onPress}
      style={({ pressed }) => [styles.chip, selected && styles.chipSelected, pressed && pressedStyle]}
    >
      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{label}</Text>
    </Pressable>
  );

  const renderBuilder = () => (
    <View style={styles.contentShell}>
      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Formation</Text>
        <View style={styles.chips}>
          {sport.formations.map((formation) =>
            renderChip(formation.name, formationName === formation.name, () => setFormationName(formation.name)),
          )}
        </View>
      </View>

      <SearchInput placeholder="Search players" value={searchQuery} onChangeText={setSearchQuery} />

      <View style={styles.toolbar}>
        <Text style={styles.countText}>{selectedIds.length} selected</Text>
        <View style={styles.toolbarLinks}>
          <Pressable accessibilityRole="button" hitSlop={spacing.xs} onPress={selectAvailable}>
            {({ pressed }) => <Text style={[styles.linkText, pressed && styles.linkPressed]}>Available</Text>}
          </Pressable>
          <Pressable accessibilityRole="button" hitSlop={spacing.xs} onPress={() => setSelectedIds([])}>
            {({ pressed }) => <Text style={[styles.linkText, pressed && styles.linkPressed]}>Clear</Text>}
          </Pressable>
        </View>
      </View>

      {players.length ? (
        <View style={styles.playerList}>
          {filteredPlayers.map((player) => {
            const selected = selectedIds.includes(player.id);
            const unavailable = player.availability === "Unavailable";
            return (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected }}
                accessibilityLabel={`${selected ? "Deselect" : "Select"} ${player.name}`}
                hitSlop={spacing.xxs}
                key={player.id}
                onPress={() => togglePlayer(player.id)}
                style={({ pressed }) => [
                  styles.playerCard,
                  selected && styles.playerSelected,
                  pressed && pressedStyle,
                ]}
              >
                <View style={[styles.checkbox, selected && styles.checkboxSelected]}>
                  {selected && <Ionicons name="checkmark" size={18} color={colors.ink} />}
                </View>
                <View style={styles.playerBody}>
                  <Text style={styles.playerName}>{player.name}</Text>
                  <Text style={styles.playerMeta} numberOfLines={1}>
                    {player.jersey ? `#${player.jersey} - ` : ""}{player.position || "No position"} - Skill {player.skill}
                  </Text>
                </View>
                <Text style={[styles.availability, unavailable && styles.unavailable]} numberOfLines={1}>
                  {player.availability}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : (
        <EmptyState
          icon="people-outline"
          title="No players yet"
          body="Add players to this sport before creating a board."
          actionTitle="Add Player"
          onAction={() => navigation.navigate("AddPlayer", { selectedSport })}
        />
      )}

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Team Generator</Text>
        <View style={styles.teamCountRow}>
          {[2, 3, 4].map((count) => (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: teamCount === count }}
              accessibilityLabel={`${count} teams`}
              hitSlop={spacing.xxs}
              key={count}
              onPress={() => setTeamCount(count)}
              style={({ pressed }) => [
                styles.countButton,
                teamCount === count && styles.countButtonSelected,
                pressed && pressedStyle,
              ]}
            >
              <Text style={[styles.countButtonText, teamCount === count && styles.countButtonTextSelected]}>
                {count} Teams
              </Text>
            </Pressable>
          ))}
        </View>
        <ActionButton
          title="Generate Balanced Teams"
          icon="shuffle-outline"
          variant="secondary"
          onPress={handleGenerateTeams}
          disabled={!selectedPlayers.length}
        />
      </View>

      {!!teams.length && (
        <View style={styles.teamsWrap}>
          {teams.map((team) => (
            <View key={team.id} style={[styles.teamCard, { flexBasis: teamCardBasis }]}>
              <Text style={styles.teamTitle}>{team.name}</Text>
              <Text style={styles.teamMeta}>Avg skill {team.averageSkill}</Text>
              {team.players.map((player) => (
                <Text key={player.id} style={styles.teamPlayer} numberOfLines={1}>
                  {player.name}
                </Text>
              ))}
            </View>
          ))}
        </View>
      )}

      <ActionButton
        title="Open Board"
        icon="map-outline"
        onPress={openField}
        disabled={!selectedPlayers.length}
        style={styles.openButton}
      />
    </View>
  );

  const renderSaved = () => (
    <View style={styles.contentShell}>
      {lineups.length ? (
        lineups.map((lineup) => (
          <View key={lineup.id} style={styles.savedCard}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Open ${lineup.name}`}
              hitSlop={spacing.xxs}
              onPress={() => navigation.navigate("Field", { selectedSport, lineup })}
              style={({ pressed }) => [styles.savedMain, pressed && pressedStyle]}
            >
              <View style={styles.savedIcon}>
                <Ionicons name="map-outline" size={22} color={sport.accent} />
              </View>
              <View style={styles.savedCopy}>
                <Text style={styles.savedTitle}>{lineup.name}</Text>
                <Text style={styles.savedMeta}>
                  {lineup.formationName || "Custom"} - {lineup.players.length} players
                </Text>
                {!!lineup.opponent && <Text style={styles.savedMeta}>vs {lineup.opponent}</Text>}
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.muted} />
            </Pressable>
            <View style={styles.savedActions}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Duplicate ${lineup.name}`}
                hitSlop={spacing.xs}
                onPress={() => handleDuplicate(lineup.id)}
                style={({ pressed }) => [styles.iconButton, pressed && pressedStyle]}
              >
                <Ionicons name="copy-outline" size={19} color={colors.text} />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Delete ${lineup.name}`}
                hitSlop={spacing.xs}
                onPress={() => handleDeleteLineup(lineup.id)}
                style={({ pressed }) => [styles.iconButton, pressed && pressedStyle]}
              >
                <Ionicons name="trash-outline" size={19} color={colors.danger} />
              </Pressable>
            </View>
          </View>
        ))
      ) : (
        <EmptyState
          icon="albums-outline"
          title="No saved boards"
          body="Saved lineups will appear here after you place players on the field."
          actionTitle="Build Lineup"
          onAction={openBuilder}
        />
      )}
    </View>
  );

  return (
    <View style={styles.container}>
      <ScreenHeader
        title={mode === "saved" ? "Saved Lineups" : "Build Lineup"}
        subtitle={selectedSport}
        navigation={navigation}
      />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {mode === "saved" ? renderSaved() : renderBuilder()}
      </ScrollView>
    </View>
  );
};

export default CreateTeam;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: spacing.md,
    paddingBottom: 132,
  },
  contentShell: {
    width: "100%",
    maxWidth: layout.maxWidth,
    alignSelf: "center",
    paddingTop: spacing.md,
  },
  sectionCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.md,
    ...shadows.subtle,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: typography.subheading,
    fontWeight: "900",
    marginBottom: spacing.sm,
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  chip: {
    minHeight: 40,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceSoft,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    justifyContent: "center",
  },
  chipSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    color: colors.text,
    fontWeight: "800",
  },
  chipTextSelected: {
    color: colors.ink,
  },
  toolbar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: spacing.md,
  },
  toolbarLinks: {
    flexDirection: "row",
    gap: spacing.md,
  },
  countText: {
    color: colors.muted,
    fontWeight: "800",
  },
  linkText: {
    color: colors.primary,
    fontWeight: "900",
  },
  linkPressed: {
    opacity: 0.7,
  },
  playerList: {
    marginBottom: spacing.md,
  },
  playerCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  playerSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  checkbox: {
    width: 30,
    height: 30,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  checkboxSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  playerBody: {
    flex: 1,
    minWidth: 0,
  },
  playerName: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "900",
  },
  playerMeta: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 3,
  },
  availability: {
    color: colors.success,
    fontSize: 12,
    fontWeight: "900",
    maxWidth: 92,
  },
  unavailable: {
    color: colors.danger,
  },
  teamCountRow: {
    flexDirection: "row",
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  countButton: {
    flex: 1,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceSoft,
    minHeight: 42,
    alignItems: "center",
    justifyContent: "center",
  },
  countButtonSelected: {
    borderColor: colors.warning,
    backgroundColor: colors.warningSoft,
  },
  countButtonText: {
    color: colors.text,
    fontWeight: "800",
  },
  countButtonTextSelected: {
    color: colors.warning,
  },
  teamsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  teamCard: {
    flexGrow: 1,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  teamTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "900",
  },
  teamMeta: {
    color: colors.warning,
    fontSize: 12,
    fontWeight: "800",
    marginTop: 2,
    marginBottom: spacing.sm,
  },
  teamPlayer: {
    color: colors.muted,
    fontSize: typography.small,
    marginTop: 4,
  },
  openButton: {
    marginTop: spacing.sm,
  },
  savedCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.sm,
    overflow: "hidden",
    ...shadows.subtle,
  },
  savedMain: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md,
  },
  savedIcon: {
    width: 46,
    height: 46,
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  savedCopy: {
    flex: 1,
    minWidth: 0,
  },
  savedTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "900",
  },
  savedMeta: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 3,
  },
  savedActions: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  iconButton: {
    flex: 1,
    minHeight: 46,
    alignItems: "center",
    justifyContent: "center",
  },
});
