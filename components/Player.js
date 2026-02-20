import React from "react";
import { Text, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons"; // Import Ionicons from expo/vector-icons

const Player = ({ name }) => {
  return (
    <View style={styles.container}>
      <Ionicons
        name="person-sharp"
        size={24}
        color="black"
        style={styles.icon}
      />
      <Text style={styles.name} numberOfLines={1} ellipsizeMode="tail">
        {name}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    padding: 10,
    // Removed backgroundColor here
  },
 icon: {
  marginBottom: 5,             // Space between icon and name
  backgroundColor: "#fff",     // White background
  borderRadius: 24,            // Circular shape (half of width/height)
  justifyContent: "center",    // Center the icon vertically
  alignItems: "center",        // Center the icon horizontally
  shadowColor: "#000",         // Shadow for iOS
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.25,
  shadowRadius: 3.84,
  elevation: 5,                // Shadow for Android
  transform: [{ scale: 1 }],   // Base scale (for animation if needed)
},
  name: {
    color: "#000", // Changed text color to black for better visibility
    fontSize: 14,
    width: 100,
    textAlign: "center",
    flexShrink: 1,
  },
});

export default Player;
