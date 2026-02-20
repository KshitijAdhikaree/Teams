import React, { useState, useEffect } from "react";
import {
  StyleSheet,
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  Alert,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

const RemovePlayer = ({ navigation, route }) => {
  const selectedSport = route.params?.selectedSport || "Football";
  const [players, setPlayers] = useState([]);
  const [selectedPlayers, setSelectedPlayers] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    const fetchPlayers = async () => {
      try {
        const storedPlayers = await AsyncStorage.getItem("players");
        if (storedPlayers) {
          const sortedPlayers = JSON.parse(storedPlayers).sort((a, b) =>
            a.localeCompare(b),
          );
          setPlayers(sortedPlayers);
        }
      } catch (error) {
        console.error("Error fetching players:", error);
      }
    };
    fetchPlayers();
  }, []);

  const togglePlayer = (player) => {
    setSelectedPlayers((prev) =>
      prev.includes(player)
        ? prev.filter((p) => p !== player)
        : [...prev, player],
    );
  };

  const handleRemove = async () => {
    if (selectedPlayers.length === 0) return;

    try {
      const updatedPlayers = players.filter(
        (player) => !selectedPlayers.includes(player),
      );
      await AsyncStorage.setItem("players", JSON.stringify(updatedPlayers));
      setPlayers(updatedPlayers);
      setSelectedPlayers([]);

      // Show popup confirming deletion
      Alert.alert(
        "Player Removed",
        `${selectedPlayers.length} player(s) deleted successfully!`,
        [{ text: "OK" }],
      );
    } catch (error) {
      console.error("Error removing players:", error);
      Alert.alert("Error", "Failed to remove players. Please try again.");
    }
  };

  const filteredPlayers = players.filter((p) =>
    p.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const renderPlayer = ({ item, index }) => (
    <TouchableOpacity
      style={[
        styles.playerRow,
        selectedPlayers.includes(item) && styles.playerSelected,
      ]}
      onPress={() => togglePlayer(item)}
    >
      <Text style={styles.sn}>{index + 1}.</Text>
      <Text style={styles.playerName}>{item}</Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Remove Players for {selectedSport}</Text>

      <TextInput
        style={styles.searchInput}
        placeholder="Search Player"
        placeholderTextColor="#ccc"
        value={searchQuery}
        onChangeText={setSearchQuery}
      />

      <FlatList
        data={filteredPlayers}
        renderItem={renderPlayer}
        keyExtractor={(item, index) => index.toString()}
        contentContainerStyle={styles.listContent}
      />

      <TouchableOpacity
        style={[
          styles.button,
          selectedPlayers.length ? styles.buttonActive : styles.buttonDisabled,
        ]}
        onPress={handleRemove}
        disabled={selectedPlayers.length === 0}
      >
        <Text style={styles.buttonText}>
          Remove{" "}
          {selectedPlayers.length > 0 ? `(${selectedPlayers.length})` : ""}
        </Text>
      </TouchableOpacity>
    </View>
  );
};

export default RemovePlayer;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#25292e",
    padding: 20,
  },
  title: {
    fontSize: 26,
    fontWeight: "bold",
    color: "#fff",
    marginBottom: 20,
    textAlign: "center",
    marginTop: 50,
  },
  searchInput: {
    width: "100%",
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#555",
    color: "#fff",
    marginBottom: 15,
  },
  listContent: {
    paddingBottom: 20,
  },
  playerRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1e2226",
    padding: 12,
    borderRadius: 8,
    marginBottom: 10,
  },
  playerSelected: {
    backgroundColor: "#d11818ee",
  },
  sn: {
    color: "#fff",
    width: 30,
    fontWeight: "bold",
    fontSize: 16,
  },
  playerName: {
    color: "#fff",
    fontSize: 16,
    flex: 1,
    fontWeight: "bold",
  },
  button: {
    padding: 16,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 10,
  },
  buttonActive: {
    backgroundColor: "#ff4d4d",
  },
  buttonDisabled: {
    backgroundColor: "#555",
  },
  buttonText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16,
  },
});
