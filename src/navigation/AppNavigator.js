import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';

import GameScreen from '../screens/GameScreen';
import GameSummaryScreen from '../screens/GameSummaryScreen';
import LeaderboardScreen from '../screens/LeaderboardScreen';
import HistoryScreen from '../screens/HistoryScreen';
import SettingsScreen from '../screens/SettingsScreen';

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

// ─── Game Stack (Game + GameSummary) ─────────────────────────────────────────
function GameStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Game" component={GameScreen} />
      <Stack.Screen name="GameSummary" component={GameSummaryScreen} />
      <Stack.Screen name="History" component={HistoryScreen} />
      <Stack.Screen name="Settings" component={SettingsScreen} />
    </Stack.Navigator>
  );
}

// ─── Leaderboard Stack ────────────────────────────────────────────────────────
function LeaderboardStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Leaderboard" component={LeaderboardScreen} />
      <Stack.Screen name="Settings" component={SettingsScreen} />
    </Stack.Navigator>
  );
}

// ─── Settings Stack ───────────────────────────────────────────────────────────
function SettingsStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Settings" component={SettingsScreen} />
    </Stack.Navigator>
  );
}

// ─── Tab Bar Icon ─────────────────────────────────────────────────────────────
const TabIcon = ({ name, focused, size }) => (
  <View
    style={[
      tabStyles.iconWrapper,
      focused && tabStyles.iconWrapperActive,
    ]}
  >
    <Ionicons
      name={focused ? name : `${name}-outline`}
      size={size}
      color={focused ? colors.accent : colors.tabInactive}
    />
  </View>
);

const tabStyles = StyleSheet.create({
  iconWrapper: {
    width: 44,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
  },
  iconWrapperActive: {
    backgroundColor: colors.accentDark,
  },
});

// ─── Main App Navigator ───────────────────────────────────────────────────────
export default function AppNavigator() {
  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={{
          headerShown: false,
          tabBarStyle: {
            backgroundColor: colors.tabBackground,
            borderTopColor: colors.border,
            borderTopWidth: 1,
            height: 64,
            paddingBottom: 8,
            paddingTop: 8,
          },
          tabBarLabelStyle: {
            fontSize: 10,
            fontWeight: '600',
            letterSpacing: 0.5,
          },
          tabBarActiveTintColor: colors.accent,
          tabBarInactiveTintColor: colors.tabInactive,
        }}
      >
        <Tab.Screen
          name="GameTab"
          component={GameStack}
          options={{
            tabBarLabel: 'Jogo',
            tabBarIcon: ({ focused, size }) => (
              <TabIcon name="football" focused={focused} size={size} />
            ),
          }}
        />
        <Tab.Screen
          name="LeaderboardTab"
          component={LeaderboardStack}
          options={{
            tabBarLabel: 'Ranking',
            tabBarIcon: ({ focused, size }) => (
              <TabIcon name="bar-chart" focused={focused} size={size} />
            ),
          }}
        />
        <Tab.Screen
          name="SettingsTab"
          component={SettingsStack}
          options={{
            tabBarLabel: 'Definições',
            tabBarIcon: ({ focused, size }) => (
              <TabIcon name="settings" focused={focused} size={size} />
            ),
          }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
}
