import React from "react";
import { createStackNavigator } from "@react-navigation/stack";
import { NavigationContainer } from "@react-navigation/native";
import App from "../App"; // The main component with buttons
import AddPlayer from "../screens/AddPlayer"; // The new AddPlayer screen
import CreateTeam from "../screens/CreateTeam"; // The new CreateTeam screen
import RemovePlayer from "../screens/RemovePlayer"; // The new RemovePlayer screen
import Field from "../screens/Field"; // The new RemovePlayer screen
import SelectGame from "../screens/SelectGame"; // The new SelectSport screen

const Stack = createStackNavigator();

export default function AppNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
        }}
      >
        <Stack.Screen name="index" component={App} />
        <Stack.Screen name="AddPlayer" component={AddPlayer} />
        <Stack.Screen name="CreateTeam" component={CreateTeam} />
        <Stack.Screen name="SelectGame" component={SelectGame} />
        <Stack.Screen name="RemovePlayer" component={RemovePlayer} />
        <Stack.Screen name="Field" component={Field} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
