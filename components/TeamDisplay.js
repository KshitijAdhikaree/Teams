import React from "react";
import {
  View,
  StyleSheet,
  Dimensions,
  Animated,
  PanResponder,
  Text,
} from "react-native";
import DraggablePlayer from "./DraggablePlayer";

const TeamDisplay = ({ selectedTeamPlayers }) => {
  const handleUpdatePosition = (player, position) => {
    console.log(`Player ${player} moved to position`, position);
  };

  const { width: screenWidth } = Dimensions.get("window");
  const spacing = 120;

  return (
    <View style={styles.container}>
      {selectedTeamPlayers.map((player, index) => (
        <DraggablePlayer
          key={player}
          player={player}
          onUpdatePosition={handleUpdatePosition}
        />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    width: "100%",
    height: "100%",
    flexDirection: "row",
    position: "absolute",
    top: 0,
  },
});

export default TeamDisplay;
