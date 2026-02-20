import React, { useState, useEffect } from "react";
import {
  StyleSheet,
  View,
  Text,
  FlatList,
  TouchableOpacity,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

const CreateTeam = ({ navigation, route }) => {
  const selectedSport = route.params?.selectedSport || "Football";
  const [players, setPlayers] = useState([]);
  const [selectedPlayers, setSelectedPlayers] = useState([]);

  useEffect(() => {
    const fetchPlayers = async () => {
      try {
        const storedPlayers = await AsyncStorage.getItem("players");
        if (storedPlayers) {
          const parsedPlayers = JSON.parse(storedPlayers).sort((a, b) =>
            a.toLowerCase().localeCompare(b.toLowerCase())
          );
          setPlayers(parsedPlayers);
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
        : [...prev, player]
    );
  };

  const handleCreate = () => {
    if (!selectedPlayers.length) return;
    navigation.navigate("Field", { selectedPlayers, selectedSport });
  };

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
      <Text style={styles.title}>All Players for {selectedSport}</Text>

      <FlatList
        data={players}
        renderItem={renderPlayer}
        keyExtractor={(item, index) => index.toString()}
        contentContainerStyle={styles.listContent}
      />

      <TouchableOpacity
        style={[
          styles.button,
          selectedPlayers.length ? styles.buttonActive : styles.buttonDisabled,
        ]}
        onPress={handleCreate}
        disabled={!selectedPlayers.length}
      >
        <Text style={styles.buttonText}>
          Create Team {selectedPlayers.length ? `(${selectedPlayers.length})` : ""}
        </Text>
      </TouchableOpacity>
    </View>
  );
};

export default CreateTeam;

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
  listContent: {
    paddingBottom: 20,
  },
  playerRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    backgroundColor: "#1e2226",
    borderRadius: 8,
    marginBottom: 10,
  },
  playerSelected: {
    backgroundColor: "#2a865b",
  },
  sn: {
    width: 30,
    color: "#fff",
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
    backgroundColor: "#1221ee",
  },
  buttonDisabled: {
    backgroundColor: "#555",
  },
  buttonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
});
