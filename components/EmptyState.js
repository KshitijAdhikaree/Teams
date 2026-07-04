import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, layout, radii, shadows, spacing, typography } from "../utils/theme";
import ActionButton from "./ActionButton";

const EmptyState = ({ icon = "clipboard-outline", title, body, actionTitle, onAction }) => (
  <View style={styles.container}>
    <View style={styles.iconWrap}>
      <Ionicons name={icon} size={28} color={colors.primary} />
    </View>
    <Text style={styles.title}>{title}</Text>
    {!!body && <Text style={styles.body}>{body}</Text>}
    {!!actionTitle && (
      <ActionButton title={actionTitle} icon="add" onPress={onAction} style={styles.button} />
    )}
  </View>
);

const styles = StyleSheet.create({
  container: {
    width: "100%",
    maxWidth: layout.maxWidth,
    alignSelf: "center",
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    alignItems: "center",
    marginVertical: spacing.md,
    ...shadows.subtle,
  },
  iconWrap: {
    width: 58,
    height: 58,
    borderRadius: radii.md,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  title: {
    color: colors.text,
    fontSize: typography.subheading,
    fontWeight: "900",
    textAlign: "center",
  },
  body: {
    color: colors.muted,
    fontSize: typography.small,
    textAlign: "center",
    marginTop: spacing.xs,
    lineHeight: 20,
    maxWidth: 360,
  },
  button: {
    marginTop: spacing.md,
    alignSelf: "stretch",
  },
});

export default EmptyState;
