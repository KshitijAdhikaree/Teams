import React from "react";
import {
  Button as RNButton,
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
} from "react-native";

const Button = ({ title, loading = false, onPress, style }) => {
  return (
    <TouchableOpacity onPress={onPress} style={[styles.button, style]}>
      {loading ? (
        <ActivityIndicator size="small" color="white" />
      ) : (
        <Text style={styles.title}>{title}</Text>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    backgroundColor: "#000",
    borderRadius: 5,
    height: 50,
    width: 200,
    justifyContent: "center",
    alignItems: "center",
    marginVertical: 10,
  },
  title: {
    fontWeight: "bold",
    fontSize: 23,
    color: "white",
    textAlign: "center", // Ensure text is centered
  },
});

export default Button;
