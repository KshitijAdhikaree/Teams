import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

const AddPlayer = ({ navigation, route }) => {
  const selectedSport = route.params?.selectedSport || "Football";
  const [newPlayerName, setNewPlayerName] = useState("");

  const addNewPlayer = async () => {
    const trimmedName = newPlayerName.trim();
    if (!trimmedName) {
      Alert.alert("Error", "Player name cannot be empty");
      return;
    }

    try {
      const storedPlayers = await AsyncStorage.getItem("players");
      const players = storedPlayers ? JSON.parse(storedPlayers) : [];

      if (players.includes(trimmedName)) {
        Alert.alert("Duplicate Player", "This player already exists");
        return;
      }

      const updatedPlayers = [...players, trimmedName];
      await AsyncStorage.setItem("players", JSON.stringify(updatedPlayers));
      Alert.alert("Success", `${trimmedName} added successfully!`);
      setNewPlayerName(""); // Clear input
    } catch (error) {
      console.error("Error saving player:", error);
      Alert.alert("Error", "Failed to add player");
    }
  };

  const handleDone = () => {
    // Navigate back or to Field screen
    navigation.navigate("CreateTeam", { selectedSport });
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={styles.container}
    >
      <Text style={styles.title}>Add Players for {selectedSport}</Text>

      <TextInput
        style={styles.input}
        placeholder="Enter new player name"
        placeholderTextColor="#888"
        value={newPlayerName}
        onChangeText={setNewPlayerName}
      />

      <TouchableOpacity style={styles.addButton} onPress={addNewPlayer}>
        <Text style={styles.addButtonText}>Add Player</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.doneButton} onPress={handleDone}>
        <Text style={styles.doneButtonText}>Done</Text>
      </TouchableOpacity>
    </KeyboardAvoidingView>
  );
};

export default AddPlayer;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#25292e",
    padding: 20,
    justifyContent: "center",
  },
  title: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#fff",
    marginBottom: 20,
    textAlign: "center",
  },
  input: {
    height: 45,
    borderColor: "#888",
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    color: "#fff",
    marginBottom: 15,
  },
  addButton: {
    backgroundColor: "#ffffff",
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 14,
    marginBottom: 10,
  },
  addButtonText: { color: "#000", fontWeight: "bold", fontSize: 16 },
  doneButton: {
    backgroundColor: "#fff",
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 14,
  },
  doneButtonText: { color: "#000", fontWeight: "bold", fontSize: 16 },
});
