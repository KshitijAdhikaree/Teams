import React, { useState, useEffect } from "react";
import { View, Image, Animated, Dimensions, StyleSheet } from "react-native";
import { PanGestureHandler, State } from "react-native-gesture-handler";
import Player from "../components/Player"; // Your existing Player component

// Field images
const FieldImages = {
  Football: require("../assets/images/Football_field.png"),
  Futsal: require("../assets/images/Futsal_field.png"),
  Cricket: require("../assets/images/Cricket_field.png"),
  Basketball: require("../assets/images/Basketball_field.png"),
  Volleyball: require("../assets/images/Volleyball_field.png"),
  Badminton: require("../assets/images/Badminton_field.png"),
  Rugby: require("../assets/images/Rugby_field.png"),
  Hockey: require("../assets/images/Hockey_field.png"),
  Handball: require("../assets/images/Handball_field.png"),
  Baseball: require("../assets/images/Baseball_field.png"),
};

// Grid config per sport
const sportGridConfig = {
  Football: { rows: 10, cols: 5 },
  Futsal: { rows: 8, cols: 4 },
  Cricket: { rows: 5, cols: 2 },
  Basketball: { rows: 6, cols: 3 },
  Volleyball: { rows: 6, cols: 3 },
  Badminton: { rows: 4, cols: 2 },
  Rugby: { rows: 10, cols: 5 },
  Hockey: { rows: 10, cols: 5 },
  Handball: { rows: 6, cols: 3 },
  Baseball: { rows: 6, cols: 3 },
};

const Field = ({ route }) => {
  const { selectedPlayers, selectedSport } = route.params;
  const [playerPositions, setPlayerPositions] = useState([]);
  const [animation, setAnimation] = useState([]);

  const screenWidth = Dimensions.get("window").width;
  const screenHeight = Dimensions.get("window").height;

  const playerSize = screenWidth / 12; // Adjust size for icon + name

  useEffect(() => {
    if (selectedPlayers && selectedPlayers.length) {
      const initialPositions = placePlayersOnGrid(
        selectedPlayers.length,
        selectedSport,
      );
      setPlayerPositions(initialPositions);

      setAnimation(
        selectedPlayers.map(() => new Animated.ValueXY({ x: 0, y: 0 })),
      );
    }
  }, [selectedPlayers, selectedSport]);

  // Calculate player positions dynamically on the grid
  const placePlayersOnGrid = (totalPlayers, sport) => {
    const positions = [];
    const config = sportGridConfig[sport] || { rows: 10, cols: 5 };
    const cellWidth = screenWidth / config.cols;
    const cellHeight = screenHeight / config.rows;

    const usedPositions = new Set();

    for (let i = 0; i < totalPlayers; i++) {
      let row, col, key;
      do {
        row = Math.floor(Math.random() * config.rows);
        col = Math.floor(Math.random() * config.cols);
        key = `${row}-${col}`;
      } while (usedPositions.has(key));
      usedPositions.add(key);

      positions.push({
        top: row * cellHeight + cellHeight / 4,
        left: col * cellWidth + cellWidth / 4,
      });
    }
    return positions;
  };

  const onGestureEvent = (event, index) => {
    const { translationX, translationY } = event.nativeEvent;
    animation[index].setValue({ x: translationX, y: translationY });
  };

  const onHandlerStateChange = (event, index) => {
    if (event.nativeEvent.state === State.END) {
      const { translationX, translationY } = event.nativeEvent;
      const newPositions = [...playerPositions];
      newPositions[index].top += translationY;
      newPositions[index].left += translationX;

      // Clamp to screen boundaries
      newPositions[index].top = Math.max(
        0,
        Math.min(screenHeight - playerSize * 1.5, newPositions[index].top),
      );
      newPositions[index].left = Math.max(
        0,
        Math.min(screenWidth - playerSize, newPositions[index].left),
      );

      setPlayerPositions(newPositions);

      Animated.timing(animation[index], {
        toValue: { x: 0, y: 0 },
        duration: 100,
        useNativeDriver: true,
      }).start();
    }
  };

  const fieldImage = FieldImages[selectedSport] || FieldImages.Football;

  return (
    <View style={{ flex: 1 }}>
      <Image source={fieldImage} style={styles.backgroundImage} />

      {selectedPlayers.map((player, index) => (
        <PanGestureHandler
          key={index}
          onGestureEvent={(e) => onGestureEvent(e, index)}
          onHandlerStateChange={(e) => onHandlerStateChange(e, index)}
        >
          <Animated.View
            style={{
              position: "absolute",
              top: playerPositions[index]?.top || 0,
              left: playerPositions[index]?.left || 0,
              width: playerSize * 1.5, // increase width to fit icon + name
              height: playerSize * 2, // increase height to fit icon + name
              justifyContent: "flex-start",
              alignItems: "center",
              transform: animation[index]?.getTranslateTransform() || [],
            }}
          >
            <Player name={player} />
          </Animated.View>
        </PanGestureHandler>
      ))}
    </View>
  );
};

export default Field;

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    // padding removed or minimized
  },
  icon: {
    marginBottom: 4, // space between icon and name
  },
  name: {
    color: "#000",
    fontSize: 12, // smaller font to fit
    width: "100%",
    textAlign: "center",
  },
  backgroundImage: {
    flex: 1,
    width: "100%",
    height: "100%",
    position: "absolute",
    resizeMode: "cover",
  },
});
