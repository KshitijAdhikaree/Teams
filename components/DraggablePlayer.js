import React, { useState, useEffect } from "react";
import {
  Animated,
  PanResponder,
  View,
  Dimensions,
  StyleSheet,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Player from "../components/Player";

const DraggablePlayer = ({ player, onUpdatePosition }) => {
  const [position, setPosition] = useState(
    new Animated.ValueXY({ x: 0, y: 0 })
  );

  useEffect(() => {
    const loadPosition = async () => {
      try {
        const storedPosition = await AsyncStorage.getItem(`player-${player}`);
        if (storedPosition) {
          const { x, y } = JSON.parse(storedPosition);
          position.setValue({ x, y });
        }
      } catch (error) {
        console.error("Error loading player position:", error);
      }
    };

    loadPosition();
  }, [player]);

  const panResponder = PanResponder.create({
    onMoveShouldSetPanResponder: () => true,
    onPanResponderMove: (_, gestureState) => {
      position.setValue({ x: gestureState.dx, y: gestureState.dy });
    },
    onPanResponderRelease: (_, gestureState) => {
      const { moveX, moveY } = gestureState;
      const constrainPosition = (value, screenSize) =>
        Math.max(0, Math.min(value, screenSize - 100)); // 100 is the size of the player

      const updatePosition = async () => {
        try {
          const screenWidth = Dimensions.get("window").width;
          const screenHeight = Dimensions.get("window").height;

          const constrainedX = constrainPosition(moveX, screenWidth);
          const constrainedY = constrainPosition(moveY, screenHeight);

          const pos = { x: constrainedX, y: constrainedY };
          await AsyncStorage.setItem(`player-${player}`, JSON.stringify(pos));
          position.setValue(pos);
          onUpdatePosition(player, pos);
        } catch (error) {
          console.error("Error saving player position:", error);
        }
      };

      updatePosition();
    },
  });

  return (
    <Animated.View
      style={[styles.player, { transform: position.getTranslateTransform() }]}
      {...panResponder.panHandlers}
    >
      <Player name={player} />
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  player: {
    width: 100,
    height: 100,
    position: "absolute",
  },
});

export default DraggablePlayer;
