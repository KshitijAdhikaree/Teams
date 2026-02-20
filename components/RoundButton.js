// components/RoundButton.js
import React from "react";
import { TouchableOpacity, StyleSheet } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";

const RoundButton = ({ onPress, showButtons }) => (
  <TouchableOpacity style={styles.roundButton} onPress={onPress}>
    <MaterialIcons
      name={showButtons ? "remove" : "add"}
      size={24}
      color="white"
    />
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  roundButton: {
    position: "absolute",
    bottom: 30,
    right: 30,
    width: 60,
    height: 60,
    backgroundColor: "#000",
    borderRadius: 30,
    justifyContent: "center",
    alignItems: "center",
  },
});

export default RoundButton;
