import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { colors, spacing, typography } from "../utils/theme";

const currentYear = new Date().getFullYear();

const Footer = () => (
  <View style={styles.footerContainer}>
    <Text style={styles.footerText}>(c) {currentYear} TeamUp by HorizonTech</Text>
  </View>
);

const styles = StyleSheet.create({
  footerContainer: {
    backgroundColor: colors.background,
    padding: spacing.md,
    alignItems: "center",
    justifyContent: "center",
  },
  footerText: {
    color: colors.muted,
    fontSize: typography.small,
    fontWeight: "700",
  },
});

export default Footer;
