import React from 'react';
import { NavigationContainer, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { ThemeProvider, useTheme } from '../theme/theme';
import { RootStackParamList, TabParamList } from './types';
import { SplashScreen } from '../screens/SplashScreen';
import { WelcomeScreen } from '../screens/WelcomeScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { PlayModeScreen } from '../screens/PlayModeScreen';
import { GameScreen } from '../screens/GameScreen';
import { TournamentsScreen } from '../screens/TournamentsScreen';
import { CreateTournamentScreen } from '../screens/CreateTournamentScreen';
import { BtTournamentHostScreen } from '../screens/BtTournamentHostScreen';
import { BtTournamentJoinScreen } from '../screens/BtTournamentJoinScreen';
import { TournamentBracketScreen } from '../screens/TournamentBracketScreen';
import { LeaderboardScreen } from '../screens/LeaderboardScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { HistoryScreen } from '../screens/HistoryScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { AboutScreen } from '../screens/AboutScreen';
import { BluetoothDiscoveryScreen } from '../screens/BluetoothDiscoveryScreen';
import { ConnectionRequestScreen } from '../screens/ConnectionRequestScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tabs = createBottomTabNavigator<TabParamList>();

const ICONS: Record<keyof TabParamList, any> = {
  Home: 'home',
  Play: 'game-controller',
  Tournaments: 'trophy',
  Profile: 'person',
  About: 'information-circle',
};

function MainTabs() {
  const { colors } = useTheme();
  return (
    <Tabs.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.gold,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.goldFaint, height: 62, paddingBottom: 8, paddingTop: 6 },
        tabBarIcon: ({ color, size }) => <Ionicons name={ICONS[route.name]} size={size} color={color} />,
      })}
    >
      <Tabs.Screen name="Home" component={HomeScreen} />
      <Tabs.Screen name="Play" component={PlayModeScreen} />
      <Tabs.Screen name="Tournaments" component={TournamentsScreen} />
      <Tabs.Screen name="Profile" component={ProfileScreen} />
      <Tabs.Screen name="About" component={AboutScreen} options={{ title: 'About' }} />
    </Tabs.Navigator>
  );
}

function RootContent() {
  const { colors } = useTheme();
  const theme = {
    ...DarkTheme,
    colors: { ...DarkTheme.colors, background: colors.bg, card: colors.surface, text: colors.text, border: colors.goldFaint, primary: colors.gold },
  };

  return (
    <NavigationContainer theme={theme}>
      <Stack.Navigator initialRouteName="Splash" screenOptions={{ headerShown: false, animation: 'fade' }}>
        <Stack.Screen name="Splash" component={SplashScreen} />
        <Stack.Screen name="Welcome" component={WelcomeScreen} />
        <Stack.Screen name="Main" component={MainTabs} />
        <Stack.Screen name="Game" component={GameScreen} options={{ gestureEnabled: false }} />
        <Stack.Screen name="History" component={HistoryScreen} />
        <Stack.Screen name="Leaderboard" component={LeaderboardScreen} />
        <Stack.Screen name="BluetoothDiscovery" component={BluetoothDiscoveryScreen} />
        <Stack.Screen name="ConnectionRequest" component={ConnectionRequestScreen} />
        <Stack.Screen name="CreateTournament" component={CreateTournamentScreen} />
        <Stack.Screen name="BtTournamentHost" component={BtTournamentHostScreen} options={{ gestureEnabled: false }} />
        <Stack.Screen name="BtTournamentJoin" component={BtTournamentJoinScreen} options={{ gestureEnabled: false }} />
        <Stack.Screen name="TournamentBracket" component={TournamentBracketScreen} />
        <Stack.Screen name="Settings" component={SettingsScreen} />
        <Stack.Screen name="About" component={AboutScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export function RootNavigator() {
  return (
    <ThemeProvider>
      <RootContent />
    </ThemeProvider>
  );
}
