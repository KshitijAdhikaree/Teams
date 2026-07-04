import React, { useCallback, useMemo, useState } from "react";
import {
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import ActionButton from "../components/ActionButton";
import EmptyState from "../components/EmptyState";
import ScreenHeader from "../components/ScreenHeader";
import SearchInput from "../components/SearchInput";
import { deletePlayers, getPlayers } from "../utils/storage";
import { colors, layout, pressedStyle, radii, spacing, typography } from "../utils/theme";

const availabilityColor = {
  Available: colors.success,
  Maybe: colors.warning,
  Unavailable: colors.danger,
};

const RemovePlayer = ({ navigation, route }) => {
  const selectedSport = route.params?.selectedSport || "Football";
  const insets = useSafeAreaInsets();
  const [players, setPlayers] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");

  const loadPlayers = useCallback(async () => {
    const nextPlayers = await getPlayers(selectedSport);
    setPlayers(nextPlayers);
    setSelectedIds((current) => current.filter((id) => nextPlayers.some((player) => player.id === id)));
  }, [selectedSport]);

  useFocusEffect(
    useCallback(() => {
      loadPlayers();
    }, [loadPlayers]),
  );

  const filteredPlayers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return players;
    return players.filter((player) => {
      const haystack = `${player.name} ${player.position} ${player.jersey} ${player.availability}`.toLowerCase();
      return haystack.includes(query);
    });
  }, [players, searchQuery]);

  const allFilteredSelected = !!filteredPlayers.length && selectedIds.length === filteredPlayers.length;
  const footerOffset = layout.navHeight + Math.max(insets.bottom, spacing.sm);

  const togglePlayer = (playerId) => {
    setSelectedIds((current) =>
      current.includes(playerId)
        ? current.filter((id) => id !== playerId)
        : [...current, playerId],
    );
  };

  const handleRemove = () => {
    if (!selectedIds.length) return;

    Alert.alert(
      "Delete players",
      `Remove ${selectedIds.length} player${selectedIds.length === 1 ? "" : "s"} from ${selectedSport}?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            const nextPlayers = await deletePlayers(selectedSport, selectedIds);
            setPlayers(nextPlayers);
            setSelectedIds([]);
          },
        },
      ],
    );
  };

  const renderPlayer = ({ item }) => {
    const selected = selectedIds.includes(item.id);

    return (
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected }}
        accessibilityLabel={`${selected ? "Deselect" : "Select"} ${item.name}`}
        hitSlop={spacing.xxs}
        onPress={() => togglePlayer(item.id)}
        style={({ pressed }) => [styles.playerCard, selected && styles.playerSelected, pressed && pressedStyle]}
      >
        <View style={[styles.avatar, selected && styles.avatarSelected]}>
          <Text style={[styles.avatarText, selected && styles.avatarTextSelected]}>
            {item.jersey || item.name.slice(0, 2).toUpperCase()}
          </Text>
        </View>
        <View style={styles.playerBody}>
          <Text style={styles.playerName}>{item.name}</Text>
          <Text style={styles.playerMeta} numberOfLines={1}>
            {item.position || "No position"} - Skill {item.skill}
          </Text>
          <View style={styles.badges}>
            <View style={[styles.dot, { backgroundColor: availabilityColor[item.availability] || colors.muted }]} />
            <Text style={styles.badgeText}>{item.availability}</Text>
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Edit ${item.name}`}
          hitSlop={spacing.xs}
          onPress={(event) => {
            event.stopPropagation?.();
            navigation.navigate("AddPlayer", { selectedSport, playerId: item.id });
          }}
          style={({ pressed }) => [styles.editButton, pressed && pressedStyle]}
        >
          <Ionicons name="create-outline" size={20} color={colors.text} />
        </Pressable>
      </Pressable>
    );
  };

  return (
    <View style={styles.container}>
      <ScreenHeader
        title="Roster"
        subtitle={selectedSport}
        navigation={navigation}
        rightAction={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add player"
            hitSlop={spacing.xs}
            onPress={() => navigation.navigate("AddPlayer", { selectedSport })}
            style={({ pressed }) => [styles.headerAction, pressed && pressedStyle]}
          >
            <Ionicons name="add" size={24} color={colors.ink} />
          </Pressable>
        }
      />

      <View style={styles.searchArea}>
        <SearchInput placeholder="Search roster" value={searchQuery} onChangeText={setSearchQuery} />
      </View>

      <View style={styles.toolbar}>
        <Text style={styles.countText}>{filteredPlayers.length} shown</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={allFilteredSelected ? "Clear selected players" : "Select all players"}
          disabled={!filteredPlayers.length}
          hitSlop={spacing.xs}
          onPress={() => setSelectedIds(allFilteredSelected ? [] : filteredPlayers.map((player) => player.id))}
        >
          {({ pressed }) => (
            <Text style={[styles.linkText, !filteredPlayers.length && styles.linkDisabled, pressed && styles.linkPressed]}>
              {allFilteredSelected ? "Clear" : "Select All"}
            </Text>
          )}
        </Pressable>
      </View>

      {players.length ? (
        <FlatList
          data={filteredPlayers}
          renderItem={renderPlayer}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[styles.listContent, { paddingBottom: footerOffset + 118 }]}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <EmptyState icon="search-outline" title="No matches" body="Try another name, number, or position." />
          }
        />
      ) : (
        <View style={styles.emptyWrap}>
          <EmptyState
            icon="people-outline"
            title="No players yet"
            body="Build this sport roster before creating a lineup."
            actionTitle="Add Player"
            onAction={() => navigation.navigate("AddPlayer", { selectedSport })}
          />
        </View>
      )}

      <View style={[styles.footerActions, { bottom: footerOffset }]}>
        <View style={styles.footerInner}>
          <ActionButton
            title="Create Lineup"
            icon="git-merge-outline"
            variant="secondary"
            onPress={() => navigation.navigate("CreateTeam", { selectedSport })}
            disabled={!players.length}
            style={styles.footerButton}
          />
          <ActionButton
            title={selectedIds.length ? `Delete (${selectedIds.length})` : "Delete"}
            icon="trash-outline"
            variant="danger"
            onPress={handleRemove}
            disabled={!selectedIds.length}
            style={styles.footerButton}
          />
        </View>
      </View>
    </View>
  );
};

export default RemovePlayer;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  headerAction: {
    width: layout.touchTarget,
    height: layout.touchTarget,
    borderRadius: radii.sm,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  searchArea: {
    paddingHorizontal: spacing.md,
  },
  toolbar: {
    width: "100%",
    maxWidth: layout.maxWidth,
    alignSelf: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  countText: {
    color: colors.muted,
    fontSize: typography.small,
    fontWeight: "800",
  },
  linkText: {
    color: colors.primary,
    fontSize: typography.small,
    fontWeight: "900",
  },
  linkDisabled: {
    color: colors.muted,
  },
  linkPressed: {
    opacity: 0.7,
  },
  listContent: {
    width: "100%",
    maxWidth: layout.maxWidth,
    alignSelf: "center",
    paddingHorizontal: spacing.md,
  },
  playerCard: {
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
  playerSelected: {
    borderColor: colors.danger,
    backgroundColor: colors.dangerSoft,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarSelected: {
    backgroundColor: colors.danger,
  },
  avatarText: {
    color: colors.text,
    fontWeight: "900",
    fontSize: typography.body,
  },
  avatarTextSelected: {
    color: colors.ink,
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
  badges: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 7,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: radii.pill,
  },
  badgeText: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: "800",
  },
  editButton: {
    width: layout.touchTarget,
    height: layout.touchTarget,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyWrap: {
    paddingHorizontal: spacing.md,
  },
  footerActions: {
    position: "absolute",
    left: 0,
    right: 0,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  footerInner: {
    width: "100%",
    maxWidth: layout.maxWidth,
    alignSelf: "center",
    flexDirection: "row",
    gap: spacing.sm,
  },
  footerButton: {
    flex: 1,
  },
});
