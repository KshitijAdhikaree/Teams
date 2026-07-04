import React, { useEffect } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import {
  DarkTheme,
  NavigationContainer,
  useNavigationContainerRef,
} from "@react-navigation/native";
import {
  CardStyleInterpolators,
  createStackNavigator,
} from "@react-navigation/stack";
import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import { SafeAreaProvider } from "react-native-safe-area-context";

import AppNavbar from "./components/AppNavbar";
import AddPlayer from "./screens/AddPlayer";
import CreateTeam from "./screens/CreateTeam";
import Discover from "./screens/Discover";
import RemovePlayer from "./screens/RemovePlayer";
import Field from "./screens/Field";
import OnboardingSports from "./screens/OnboardingSports";
import SelectGame from "./screens/SelectGame";
import ShowPlayer from "./screens/ShowPlayer";
import { getSportPreferences } from "./utils/storage";
import { colors, spacing } from "./utils/theme";

const Stack = createStackNavigator();
const DEFAULT_SPORT = "Football";
const FULL_SCREEN_ROUTES = new Set(["Field", "OnboardingSports"]);

const navigationTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: colors.primary,
    background: colors.background,
    card: colors.background,
    text: colors.text,
    border: colors.border,
    notification: colors.primary,
  },
};

export default function App() {
  const navigationRef = useNavigationContainerRef();
  const [currentRouteName, setCurrentRouteName] = React.useState("OnboardingSports");
  const [currentParams, setCurrentParams] = React.useState({});
  const [activeSport, setActiveSport] = React.useState(DEFAULT_SPORT);
  const [preferencesReady, setPreferencesReady] = React.useState(false);
  const [onboardingComplete, setOnboardingComplete] = React.useState(false);
  const [preferredSports, setPreferredSports] = React.useState([]);

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(colors.background).catch(() => {});
  }, []);

  useEffect(() => {
    let mounted = true;

    const loadPreferences = async () => {
      const preferences = await getSportPreferences();
      if (!mounted) return;

      setPreferredSports(preferences.preferredSports);
      setOnboardingComplete(preferences.onboardingComplete);
      setActiveSport(preferences.preferredSports[0] || DEFAULT_SPORT);
      setCurrentRouteName(preferences.onboardingComplete ? "SelectGame" : "OnboardingSports");
      setPreferencesReady(true);
    };

    loadPreferences();
    return () => {
      mounted = false;
    };
  }, []);

  const syncCurrentRoute = React.useCallback(() => {
    const route = navigationRef.getCurrentRoute();
    const params = route?.params || {};
    const nextSport = params.selectedSport || params.lineup?.sport;

    setCurrentRouteName(route?.name || "SelectGame");
    setCurrentParams(params);
    if (nextSport) setActiveSport(nextSport);
  }, [navigationRef]);

  const handleNavbarNavigate = React.useCallback(
    (routeName, params) => {
      if (!navigationRef.isReady()) return;
      navigationRef.navigate(routeName, params);
    },
    [navigationRef],
  );

  const handlePreferencesComplete = React.useCallback((sports) => {
    setPreferredSports(sports);
    setOnboardingComplete(true);
    if (sports[0]) setActiveSport(sports[0]);
  }, []);

  if (!preferencesReady) {
    return (
      <GestureHandlerRootView style={styles.root}>
        <SafeAreaProvider style={styles.root}>
          <StatusBar
            style="light"
            backgroundColor={colors.background}
            translucent={false}
          />
          <View style={styles.loadingScreen}>
            <ActivityIndicator color={colors.primary} size="large" />
            <Text style={styles.loadingText}>Loading TeamUp</Text>
          </View>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    );
  }

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider style={styles.root}>
        <StatusBar
          style="light"
          backgroundColor={colors.background}
          translucent={false}
        />
        <NavigationContainer
          ref={navigationRef}
          theme={navigationTheme}
          onReady={syncCurrentRoute}
          onStateChange={syncCurrentRoute}
        >
          <View style={styles.appShell}>
            <View style={styles.stackHost}>
              <Stack.Navigator
                initialRouteName={onboardingComplete ? "SelectGame" : "OnboardingSports"}
                detachInactiveScreens={false}
                screenOptions={{
                  headerShown: false,
                  cardOverlayEnabled: false,
                  cardShadowEnabled: false,
                  detachPreviousScreen: false,
                  cardStyle: styles.card,
                  gestureResponseDistance: 42,
                  cardStyleInterpolator: CardStyleInterpolators.forFadeFromCenter,
                }}
              >
                <Stack.Screen name="OnboardingSports">
                  {(props) => (
                    <OnboardingSports
                      {...props}
                      onComplete={handlePreferencesComplete}
                      preferredSports={preferredSports}
                    />
                  )}
                </Stack.Screen>
                <Stack.Screen name="SelectGame">
                  {(props) => <SelectGame {...props} preferredSports={preferredSports} />}
                </Stack.Screen>
                <Stack.Screen name="Discover">
                  {(props) => <Discover {...props} preferredSports={preferredSports} />}
                </Stack.Screen>
                <Stack.Screen name="ShowPlayer">
                  {(props) => <ShowPlayer {...props} preferredSports={preferredSports} />}
                </Stack.Screen>
                <Stack.Screen name="AddPlayer" component={AddPlayer} />
                <Stack.Screen name="CreateTeam" component={CreateTeam} />
                <Stack.Screen name="RemovePlayer" component={RemovePlayer} />
                <Stack.Screen name="Field" component={Field} />
              </Stack.Navigator>
            </View>
            <AppNavbar
              activeSport={activeSport}
              currentParams={currentParams}
              currentRouteName={currentRouteName}
              hidden={FULL_SCREEN_ROUTES.has(currentRouteName)}
              onNavigate={handleNavbarNavigate}
            />
          </View>
        </NavigationContainer>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  appShell: {
    flex: 1,
    backgroundColor: colors.background,
  },
  stackHost: {
    flex: 1,
    backgroundColor: colors.background,
  },
  card: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loadingScreen: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.md,
    backgroundColor: colors.background,
  },
  loadingText: {
    color: colors.muted,
    fontWeight: "800",
  },
});
