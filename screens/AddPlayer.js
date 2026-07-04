import React, { useEffect, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import ActionButton from "../components/ActionButton";
import ScreenHeader from "../components/ScreenHeader";
import { getSportMeta } from "../utils/sports";
import { createId, getPlayers, savePlayer } from "../utils/storage";
import { colors, layout, pressedStyle, radii, shadows, spacing, typography } from "../utils/theme";

const availabilityOptions = ["Available", "Maybe", "Unavailable"];

const emptyPlayer = {
  id: "",
  name: "",
  jersey: "",
  position: "",
  skill: 3,
  contact: "",
  availability: "Available",
  notes: "",
};

const AddPlayer = ({ navigation, route }) => {
  const selectedSport = route.params?.selectedSport || "Football";
  const playerId = route.params?.playerId;
  const sport = getSportMeta(selectedSport);
  const { width } = useWindowDimensions();
  const stackFields = width < 420;
  const [player, setPlayer] = useState({ ...emptyPlayer, id: createId("player") });
  const [saving, setSaving] = useState(false);
  const [nameTouched, setNameTouched] = useState(false);
  const showNameError = nameTouched && !player.name.trim();

  useEffect(() => {
    const loadPlayer = async () => {
      if (!playerId) return;
      const players = await getPlayers(selectedSport);
      const existingPlayer = players.find((item) => item.id === playerId);
      if (existingPlayer) setPlayer(existingPlayer);
    };

    loadPlayer();
  }, [playerId, selectedSport]);

  const updateField = (field, value) => {
    setPlayer((current) => ({ ...current, [field]: value }));
  };

  const handleSave = async (addAnother = false) => {
    const trimmedName = player.name.trim();
    if (!trimmedName) {
      setNameTouched(true);
      Alert.alert("Name required", "Add a player name before saving.");
      return;
    }

    setSaving(true);
    try {
      await savePlayer(selectedSport, { ...player, name: trimmedName });
      if (addAnother) {
        setPlayer({ ...emptyPlayer, id: createId("player") });
        setNameTouched(false);
      } else {
        navigation.navigate("RemovePlayer", { selectedSport });
      }
    } catch (error) {
      Alert.alert("Could not save player", error.message || "Please try again.");
    } finally {
      setSaving(false);
    }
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

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={styles.container}
    >
      <ScreenHeader
        title={playerId ? "Edit Player" : "Add Player"}
        subtitle={selectedSport}
        navigation={navigation}
      />

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.formCard}>
          <Text style={styles.label}>Name</Text>
          <TextInput
            accessibilityLabel="Player name"
            style={[styles.input, showNameError && styles.inputError]}
            placeholder="Player name"
            placeholderTextColor={colors.muted}
            value={player.name}
            onBlur={() => setNameTouched(true)}
            onChangeText={(value) => updateField("name", value)}
            returnKeyType="next"
            autoCapitalize="words"
          />
          {showNameError && <Text style={styles.errorText}>Name is required.</Text>}

          <View style={[styles.row, stackFields && styles.rowStacked]}>
            <View style={styles.fieldHalf}>
              <Text style={styles.label}>Jersey</Text>
              <TextInput
                accessibilityLabel="Jersey number"
                style={styles.input}
                placeholder="10"
                placeholderTextColor={colors.muted}
                value={player.jersey}
                onChangeText={(value) => updateField("jersey", value)}
                keyboardType="number-pad"
                returnKeyType="next"
              />
            </View>
            <View style={styles.fieldHalf}>
              <Text style={styles.label}>Contact</Text>
              <TextInput
                accessibilityLabel="Contact"
                style={styles.input}
                placeholder="Phone"
                placeholderTextColor={colors.muted}
                value={player.contact}
                onChangeText={(value) => updateField("contact", value)}
                keyboardType="phone-pad"
                returnKeyType="next"
              />
            </View>
          </View>

          <Text style={styles.label}>Position</Text>
          <View style={styles.chips}>
            {sport.positions.map((position) =>
              renderChip(position, player.position === position, () => updateField("position", position)),
            )}
          </View>
          <TextInput
            accessibilityLabel="Custom position"
            style={styles.input}
            placeholder="Custom position"
            placeholderTextColor={colors.muted}
            value={sport.positions.includes(player.position) ? "" : player.position}
            onChangeText={(value) => updateField("position", value)}
            returnKeyType="next"
          />

          <Text style={styles.label}>Skill Level</Text>
          <View style={styles.ratingRow}>
            {[1, 2, 3, 4, 5].map((level) => (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: player.skill === level }}
                accessibilityLabel={`Skill ${level}`}
                hitSlop={spacing.xxs}
                key={level}
                onPress={() => updateField("skill", level)}
                style={({ pressed }) => [
                  styles.rating,
                  player.skill === level && styles.ratingSelected,
                  pressed && pressedStyle,
                ]}
              >
                <Ionicons
                  name="star"
                  size={16}
                  color={player.skill >= level ? colors.warning : colors.muted}
                />
                <Text style={styles.ratingText}>{level}</Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.label}>Availability</Text>
          <View style={styles.chips}>
            {availabilityOptions.map((option) =>
              renderChip(option, player.availability === option, () => updateField("availability", option)),
            )}
          </View>

          <Text style={styles.label}>Notes</Text>
          <TextInput
            accessibilityLabel="Notes"
            style={[styles.input, styles.notes]}
            placeholder="Fitness, role, reminders"
            placeholderTextColor={colors.muted}
            value={player.notes}
            onChangeText={(value) => updateField("notes", value)}
            multiline
          />
        </View>

        <View style={styles.actions}>
          <ActionButton
            title={playerId ? "Save Changes" : "Save Player"}
            icon="save-outline"
            onPress={() => handleSave(false)}
            loading={saving}
          />
          {!playerId && (
            <ActionButton
              title="Save and Add Another"
              icon="add-circle-outline"
              variant="secondary"
              onPress={() => handleSave(true)}
              loading={saving}
            />
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export default AddPlayer;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: spacing.md,
    paddingBottom: 132,
  },
  formCard: {
    width: "100%",
    maxWidth: layout.maxWidth,
    alignSelf: "center",
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    ...shadows.subtle,
  },
  label: {
    color: colors.text,
    fontSize: typography.small,
    fontWeight: "900",
    marginBottom: spacing.xs,
    marginTop: spacing.sm,
  },
  input: {
    minHeight: 48,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceSoft,
    color: colors.text,
    paddingHorizontal: spacing.md,
    fontSize: typography.body,
  },
  inputError: {
    borderColor: colors.danger,
    backgroundColor: colors.dangerSoft,
  },
  errorText: {
    color: colors.danger,
    fontSize: typography.small,
    fontWeight: "800",
    marginTop: spacing.xs,
  },
  notes: {
    minHeight: 96,
    paddingTop: spacing.md,
    textAlignVertical: "top",
  },
  row: {
    flexDirection: "row",
    gap: spacing.md,
  },
  rowStacked: {
    flexDirection: "column",
    gap: 0,
  },
  fieldHalf: {
    flex: 1,
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  chip: {
    minHeight: 40,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surfaceSoft,
    justifyContent: "center",
  },
  chipSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  chipText: {
    color: colors.text,
    fontSize: typography.small,
    fontWeight: "800",
  },
  chipTextSelected: {
    color: colors.ink,
  },
  ratingRow: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  rating: {
    flex: 1,
    minHeight: 46,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceSoft,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: spacing.xxs,
  },
  ratingSelected: {
    borderColor: colors.warning,
    backgroundColor: colors.warningSoft,
  },
  ratingText: {
    color: colors.text,
    fontWeight: "900",
  },
  actions: {
    width: "100%",
    maxWidth: layout.maxWidth,
    alignSelf: "center",
    gap: spacing.sm,
    marginTop: spacing.md,
  },
});
