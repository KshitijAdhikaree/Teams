import React from "react";
import { StyleSheet, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, layout, radii, spacing, typography } from "../utils/theme";

const SearchInput = ({ value, onChangeText, placeholder = "Search", style }) => (
  <View style={[styles.wrap, style]}>
    <Ionicons name="search" size={18} color={colors.muted} />
    <TextInput
      accessibilityLabel={placeholder}
      style={styles.input}
      placeholder={placeholder}
      placeholderTextColor={colors.muted}
      value={value}
      onChangeText={onChangeText}
      returnKeyType="search"
      clearButtonMode="while-editing"
    />
  </View>
);

const styles = StyleSheet.create({
  wrap: {
    width: "100%",
    maxWidth: layout.maxWidth,
    alignSelf: "center",
    minHeight: 50,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
  },
  input: {
    flex: 1,
    color: colors.text,
    fontSize: typography.body,
    minHeight: 48,
  },
});

export default SearchInput;
