import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppProvider } from '../context/AppContext';
import { TodayScreen } from '../screens/TodayScreen';

const initialMetrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 24, left: 0, right: 0, bottom: 16 },
};

describe('HabitPulse TodayScreen Integration', () => {
  it('renders Pulse Score, AI Briefing, and toggles a pending habit', async () => {
    const { getByText, getByTestId } = await render(
      <SafeAreaProvider initialMetrics={initialMetrics}>
        <AppProvider>
          <TodayScreen />
        </AppProvider>
      </SafeAreaProvider>
    );

    await waitFor(() => {
      expect(getByText('PULSE')).toBeTruthy();
      expect(getByText('PULSE AI BRIEFING')).toBeTruthy();
    });

    expect(getByText('Digital Sunset')).toBeTruthy();
    await fireEvent.press(getByTestId('habit-toggle-hab_6'));

    await fireEvent.press(getByText('+250ml Water'));
    await waitFor(() => {
      expect(getByText(/1\.75L/)).toBeTruthy();
    });
  }, 15000);
});
