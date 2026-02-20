// Footer.js
import React from "react";
import { View, Text, StyleSheet } from "react-native";

const currentYear = new Date().getFullYear();

const Footer = () => {
  return (
    <View style={styles.footerContainer}>
      <Text style={styles.footerText}>
        © {currentYear} TeamUp by HorizonTech
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  footerContainer: {
    backgroundColor: "#25292e",
    padding: 15,
    alignItems: "center",
    justifyContent: "center",
    position: "absolute",
    bottom: 0,
    width: "100%",
  },
  footerText: {
    color: "#fff",
    fontSize: 14,
  },
});

export default Footer;
