import React from "react";
import { StyleSheet, View, Text, TouchableOpacity, Image } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createStackNavigator } from "@react-navigation/stack";

// Import your screen components
import AddPlayer from "./screens/AddPlayer";
import CreateTeam from "./screens/CreateTeam";
import RemovePlayer from "./screens/RemovePlayer";
import Field from "./screens/Field";
import SelectGame from "./screens/SelectGame";
import ShowPlayer from "./screens/ShowPlayer";

// Import Footer
import Footer from "./components/Footer";
import Logo from "./assets/icon.png";

// Create the Stack Navigator
const Stack = createStackNavigator();

function HomeScreen({ navigation }) {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        {/* Logo */}
        <Image source={Logo} style={styles.logo} />

        {/* Universal Sports Subtitle */}
        <Text style={styles.subtitle}>
          Create teams. Manage players. Play any sport.
        </Text>
      </View>

      <View style={styles.buttonContainer}>
        <TouchableOpacity
          style={styles.button}
          onPress={() => navigation.navigate("SelectGame")}
        >
          <Text style={styles.buttonText}>Select Game</Text>
        </TouchableOpacity>
      </View>

      {/* Footer */}
      <Footer />
    </View>
  );
}

export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Home" component={HomeScreen} />
        <Stack.Screen name="AddPlayer" component={AddPlayer} />
        <Stack.Screen name="CreateTeam" component={CreateTeam} />
        <Stack.Screen name="SelectGame" component={SelectGame} />
        <Stack.Screen name="RemovePlayer" component={RemovePlayer} />
        <Stack.Screen name="ShowPlayer" component={ShowPlayer} />
        <Stack.Screen name="Field" component={Field} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#25292e",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
  },
  header: {
    marginBottom: 40,
    alignItems: "center",
  },

  subtitle: {
    fontSize: 16,
    color: "#f5f5f5",
    textAlign: "center",
    marginTop: 8,
    fontStyle: "italic",
    letterSpacing: 1,
    opacity: 0.85,
    textShadowColor: "rgba(228, 17, 17, 0.6)",
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
  },

  buttonContainer: {
    alignItems: "center",
  },
  button: {
    backgroundColor: "#ffffff",
    borderRadius: 8,
    paddingVertical: 15,
    paddingHorizontal: 30,
    marginTop: 20,
    width: 220,
    alignItems: "center",
  },
  buttonText: {
    color: "#000000",
    fontSize: 16,
    fontWeight: "600",
  },
  logo: {
    width: 300,
    height: 300,
    resizeMode: "contain",
  },
});
