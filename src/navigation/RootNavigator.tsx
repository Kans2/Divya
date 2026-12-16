import React from 'react';
import { Platform, StyleSheet } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { DarkTheme, NavigationContainer } from '@react-navigation/native';
import {
  BarChart3,
  CheckCircle2,
  Dumbbell,
  Flame,
  Sparkles,
} from 'lucide-react-native';
import { ActiveWorkoutModal } from '../components/fitness/ActiveWorkoutModal';
import { useApp } from '../context/AppContext';
import { CoachScreen } from '../screens/CoachScreen';
import { FitnessScreen } from '../screens/FitnessScreen';
import { HabitsScreen } from '../screens/HabitsScreen';
import { InsightsScreen } from '../screens/InsightsScreen';
import { TodayScreen } from '../screens/TodayScreen';
import { Colors } from '../theme/tokens';

export type RootTabParamList = {
  Today: undefined;
  Habits: undefined;
  Fitness: undefined;
  Coach: undefined;
  Insights: undefined;
};

const Tab = createBottomTabNavigator<RootTabParamList>();

const HabitPulseNavTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: Colors.bgCanvas,
    card: Colors.bgSurface,
    text: Colors.textPrimary,
    border: Colors.borderSubtle,
    primary: Colors.pulseEmerald,
  },
};

export const RootNavigator: React.FC = () => {
  const {
    state,
    activeWorkoutTemplate,
    closeWorkoutPlayer,
    completeWorkoutSession,
  } = useApp();

  return (
    <>
      <NavigationContainer theme={HabitPulseNavTheme}>
        <Tab.Navigator
          screenOptions={{
            headerShown: false,
            tabBarActiveTintColor: Colors.pulseEmerald,
            tabBarInactiveTintColor: Colors.textMuted,
            tabBarStyle: styles.tabBar,
            tabBarLabelStyle: styles.tabLabel,
            tabBarHideOnKeyboard: true,
          }}
        >
          <Tab.Screen
            name="Today"
            component={TodayScreen}
            options={{
              tabBarLabel: 'Today',
              tabBarIcon: ({ color, size }) => (
                <Flame size={size - 2} color={color} />
              ),
            }}
          />
          <Tab.Screen
            name="Habits"
            component={HabitsScreen}
            options={{
              tabBarLabel: 'Habits',
              tabBarIcon: ({ color, size }) => (
                <CheckCircle2 size={size - 2} color={color} />
              ),
            }}
          />
          <Tab.Screen
            name="Fitness"
            component={FitnessScreen}
            options={{
              tabBarLabel: 'Fitness',
              tabBarIcon: ({ color, size }) => (
                <Dumbbell size={size - 2} color={color} />
              ),
            }}
          />
          <Tab.Screen
            name="Coach"
            component={CoachScreen}
            options={{
              tabBarLabel: 'AI Coach',
              tabBarIcon: ({ color, size }) => (
                <Sparkles size={size - 2} color={color} />
              ),
            }}
          />
          <Tab.Screen
            name="Insights"
            component={InsightsScreen}
            options={{
              tabBarLabel: 'Insights',
              tabBarIcon: ({ color, size }) => (
                <BarChart3 size={size - 2} color={color} />
              ),
            }}
          />
        </Tab.Navigator>
      </NavigationContainer>

      <ActiveWorkoutModal
        template={activeWorkoutTemplate}
        weightUnit={state.profile.weightUnit}
        onClose={closeWorkoutPlayer}
        onComplete={completeWorkoutSession}
      />
    </>
  );
};

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: Colors.bgSurface,
    borderTopColor: Colors.borderSubtle,
    borderTopWidth: 1,
    height: Platform.OS === 'android' ? 64 : 84,
    paddingTop: 6,
    paddingBottom: Platform.OS === 'android' ? 8 : 24,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '700',
  },
});
