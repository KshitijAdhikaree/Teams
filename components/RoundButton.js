import React from "react";
import { Pressable, StyleSheet } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { colors, layout, pressedStyle, radii } from "../utils/theme";

const RoundButton = ({ onPress, showButtons, accessibilityLabel }) => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel={accessibilityLabel || (showButtons ? "Hide actions" : "Show actions")}
    hitSlop={8}
    onPress={onPress}
    style={({ pressed }) => [styles.roundButton, pressed && pressedStyle]}
  >
    <MaterialIcons name={showButtons ? "remove" : "add"} size={24} color={colors.ink} />
  </Pressable>
);

const styles = StyleSheet.create({
  roundButton: {
    position: "absolute",
    bottom: 30,
    right: 30,
    width: 58,
    height: 58,
    minWidth: layout.touchTarget,
    minHeight: layout.touchTarget,
    backgroundColor: colors.primary,
    borderRadius: radii.pill,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.26,
    shadowRadius: 14,
    elevation: 8,
  },
});

export default RoundButton;
