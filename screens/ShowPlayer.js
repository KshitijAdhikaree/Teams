import React from "react";
import { StyleSheet, View, Text, TouchableOpacity } from "react-native";

const ShowPlayer = ({ navigation, route }) => {
  const selectedSport = route.params?.selectedSport || "Football";
  const handleAddPlayer = () => {
    navigation.navigate("AddPlayer", { selectedSport });
  };

  const handleRemovePlayer = () => {
    navigation.navigate("RemovePlayer", { selectedSport });
  };

  const handleShowAllPlayers = () => {
    navigation.navigate("CreateTeam", { selectedSport });
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>
        Team Up for {selectedSport || "Football"}
      </Text>

      <View style={styles.buttonContainer}>
        <TouchableOpacity style={styles.button} onPress={handleAddPlayer}>
          <Text style={styles.buttonText}>Add Player</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.button} onPress={handleRemovePlayer}>
          <Text style={styles.buttonText}>Remove Player</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.button} onPress={handleShowAllPlayers}>
          <Text style={styles.buttonText}>Show All Players</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default ShowPlayer;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#25292e",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#fff",
    marginBottom: 40,
    textAlign: "center",
    marginTop: 50,
  },
  buttonContainer: {
    width: "80%",
    justifyContent: "center",
    alignItems: "center",
  },
  button: {
    backgroundColor: "#ffffff",
    paddingVertical: 15,
    paddingHorizontal: 30,
    borderRadius: 8,
    width: "100%",
    alignItems: "center",
    marginVertical: 10,
  },
  buttonText: {
    color: "#000",
    fontSize: 18,
    fontWeight: "bold",
  },
});
