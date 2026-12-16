import AsyncStorage from '@react-native-async-storage/async-storage';
import { HabitPulseState } from '../types/models';
import { buildSeedState, STATE_VERSION } from './seedData';

const STORAGE_KEY = 'habitpulse_state_v1';

export async function loadAppState(): Promise<HabitPulseState> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = buildSeedState();
      await saveAppState(initial);
      return initial;
    }

    const parsed = JSON.parse(raw) as Partial<HabitPulseState>;
    if (!parsed || typeof parsed !== 'object' || !parsed.profile || !Array.isArray(parsed.habits)) {
      const fallback = buildSeedState();
      await saveAppState(fallback);
      return fallback;
    }

    const fallback = buildSeedState();
    return {
      version: parsed.version ?? STATE_VERSION,
      profile: { ...fallback.profile, ...parsed.profile },
      habits: parsed.habits,
      habitLogs: parsed.habitLogs ?? {},
      dailyMetrics: parsed.dailyMetrics ?? {},
      workoutTemplates:
        Array.isArray(parsed.workoutTemplates) && parsed.workoutTemplates.length > 0
          ? parsed.workoutTemplates
          : fallback.workoutTemplates,
      workoutSessions: Array.isArray(parsed.workoutSessions) ? parsed.workoutSessions : [],
      coachMessages:
        Array.isArray(parsed.coachMessages) && parsed.coachMessages.length > 0
          ? parsed.coachMessages
          : fallback.coachMessages,
      appliedActionIds: Array.isArray(parsed.appliedActionIds) ? parsed.appliedActionIds : [],
    };
  } catch {
    return buildSeedState();
  }
}

export async function saveAppState(state: HabitPulseState): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Non-fatal persistence guard
  }
}

export function serializeBackupJson(state: HabitPulseState): string {
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      app: 'HabitPulse',
      ...state,
    },
    null,
    2
  );
}
