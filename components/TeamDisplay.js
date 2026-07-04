import React from "react";
import { StyleSheet, View } from "react-native";
import DraggablePlayer from "./DraggablePlayer";

const noop = () => {};

const TeamDisplay = ({ selectedTeamPlayers }) => (
  <View style={styles.container}>
    {selectedTeamPlayers.map((player) => (
      <DraggablePlayer
        key={player}
        player={player}
        onUpdatePosition={noop}
      />
    ))}
  </View>
);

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
