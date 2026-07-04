import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, radii } from "../utils/theme";

const sizeTokens = {
  md: {
    width: 84,
    marker: 38,
    border: 3,
    icon: 20,
    jersey: 13,
    name: 11,
    namePaddingH: 6,
    namePaddingV: 3,
  },
  sm: {
    width: 68,
    marker: 32,
    border: 2,
    icon: 17,
    jersey: 12,
    name: 10,
    namePaddingH: 5,
    namePaddingV: 2,
  },
  xs: {
    width: 58,
    marker: 29,
    border: 2,
    icon: 15,
    jersey: 11,
    name: 9,
    namePaddingH: 4,
    namePaddingV: 2,
  },
};

const Player = ({ player, name, accent = colors.primary, size = "md" }) => {
  const displayName = player?.name || name || "Player";
  const jersey = player?.jersey;
  const token = sizeTokens[size] || sizeTokens.md;

  return (
    <View style={[styles.container, { width: token.width }]}>
      <View
        style={[
          styles.marker,
          {
            width: token.marker,
            height: token.marker,
            borderWidth: token.border,
            borderColor: accent,
          },
        ]}
      >
        {jersey ? (
          <Text style={[styles.jerseyText, { fontSize: token.jersey }]}>{jersey}</Text>
        ) : (
          <Ionicons name="person" size={token.icon} color={colors.ink} />
        )}
      </View>
      <View
        style={[
          styles.nameTag,
          {
            maxWidth: token.width,
            paddingHorizontal: token.namePaddingH,
            paddingVertical: token.namePaddingV,
          },
        ]}
      >
        <Text style={[styles.name, { fontSize: token.name }]} numberOfLines={1} ellipsizeMode="tail">
          {displayName}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
  },
  marker: {
    borderRadius: radii.pill,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.24,
    shadowRadius: 4,
    elevation: 5,
  },
  jerseyText: {
    color: colors.ink,
    fontWeight: "900",
  },
  nameTag: {
    marginTop: 3,
    backgroundColor: colors.whiteSoft,
    borderRadius: radii.sm,
  },
  name: {
    color: colors.ink,
    fontWeight: "900",
    textAlign: "center",
  },
});

export default Player;
