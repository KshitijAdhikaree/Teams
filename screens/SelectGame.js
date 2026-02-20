import React, { useState } from "react";
import { StyleSheet, View, Text, TouchableOpacity } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";

const SelectGame = ({ navigation }) => {
  const [selectedSport, setSelectedSport] = useState("Football");
  const [showDropdown, setShowDropdown] = useState(false);

  const sportIcons = {
    Football: "soccer",
    Futsal: "soccer-field",
    Cricket: "cricket",
    Basketball: "basketball",
    Volleyball: "volleyball",
    Badminton: "badminton",
    Rugby: "rugby",
    Hockey: "hockey-puck",
    Handball: "handball",
    Baseball: "baseball",
  };

  const sportsList = Object.keys(sportIcons);

  const handleDone = () => {
    // Navigate to AddPlayer and pass selectedSport
    navigation.navigate("ShowPlayer", { selectedSport });
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Select Your Game</Text>

      <TouchableOpacity
        style={styles.dropdownContainer}
        onPress={() => setShowDropdown(!showDropdown)}
      >
        <MaterialCommunityIcons
          name={sportIcons[selectedSport]}
          size={24}
          color="#fff"
          style={{ marginRight: 10 }}
        />
        <Text style={styles.dropdownLabel}>{selectedSport}</Text>
      </TouchableOpacity>

      {showDropdown && (
        <View style={styles.dropdownList}>
          {sportsList.map((sport, index) => (
            <TouchableOpacity
              key={index}
              style={styles.dropdownItem}
              onPress={() => {
                setSelectedSport(sport);
                setShowDropdown(false);
              }}
            >
              <MaterialCommunityIcons
                name={sportIcons[sport]}
                size={20}
                color="#fff"
                style={{ marginRight: 10 }}
              />
              <Text style={styles.dropdownItemText}>{sport}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      <TouchableOpacity style={styles.button} onPress={handleDone}>
        <Text style={styles.buttonText}>Done</Text>
      </TouchableOpacity>
    </View>
  );
};

export default SelectGame;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#25292e",
    padding: 20,
    justifyContent: "center",
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#fff",
    textAlign: "center",
    marginBottom: 30,
  },
  dropdownContainer: {
    width: "100%",
    backgroundColor: "#1e2226",
    borderRadius: 8,
    padding: 15,
    marginBottom: 10,
    flexDirection: "row",
    alignItems: "center",
  },
  dropdownLabel: { color: "#fff", fontSize: 16 },
  dropdownList: {
    backgroundColor: "#1e2226",
    borderRadius: 8,
    marginBottom: 20,
  },
  dropdownItem: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#333",
    flexDirection: "row",
    alignItems: "center",
  },
  dropdownItemText: { color: "#fff", fontSize: 16 },
  button: {
    paddingVertical: 14,
    borderRadius: 8,
    backgroundColor: "#fff",
    alignItems: "center",
    marginTop: 10,
  },
  buttonText: { color: "#000", fontSize: 16, fontWeight: "bold" },
});
