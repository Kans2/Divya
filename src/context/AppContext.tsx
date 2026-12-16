import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AiKeySource,
  generateAiWorkoutRoutine,
  getAiKeySource,
  respondToCoachPrompt,
} from '../services/aiCoach';
import { syncHabitReminders } from '../services/notifications';
import { loadAppState, saveAppState } from '../storage/repository';
import { buildEmptyState, buildSeedState } from '../storage/seedData';
import {
  CoachActionPayload,
  CoachMessage,
  DailyMetrics,
  Habit,
  HabitPulseState,
  UserProfile,
  WorkoutGenerationRequest,
  WorkoutSession,
  WorkoutTemplate,
} from '../types/models';
import { toDateISO } from '../utils/date';
import { triggerImpact, triggerNotificationHaptic } from '../utils/haptics';

interface AppContextValue {
  state: HabitPulseState;
  isHydrated: boolean;
  todayISO: string;
  aiKeySource: AiKeySource;
  activeWorkoutTemplate: WorkoutTemplate | null;
  isCoachTyping: boolean;
  toggleHabit: (habitId: string, dateISO?: string) => void;
  incrementHabit: (habitId: string, delta?: number, dateISO?: string) => void;
  addHabit: (draft: Omit<Habit, 'id' | 'createdAt'>) => Habit;
  updateHabit: (id: string, patch: Partial<Habit>) => void;
  deleteHabit: (id: string) => void;
  logWater: (deltaMl: number, dateISO?: string) => void;
  logSteps: (deltaSteps: number, dateISO?: string) => void;
  updateDailyMetrics: (patch: Partial<DailyMetrics>, dateISO?: string) => void;
  startWorkout: (templateId: string) => void;
  closeWorkoutPlayer: () => void;
  completeWorkoutSession: (
    session: Omit<WorkoutSession, 'id' | 'dateISO' | 'completedAt'>
  ) => void;
  addWorkoutTemplate: (template: Omit<WorkoutTemplate, 'id'>) => WorkoutTemplate;
  deleteWorkoutTemplate: (id: string) => void;
  generateAndStartAiWorkout: (
    req: WorkoutGenerationRequest
  ) => Promise<{ rationale: string; source: 'gemini_ai' | 'local_ai' }>;
  sendCoachMessage: (prompt: string) => Promise<void>;
  clearCoachChat: () => void;
  applyCoachAction: (actionId: string, payload: CoachActionPayload) => string;
  updateProfile: (patch: Partial<UserProfile>) => void;
  resetToDemoData: () => void;
  clearAllData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [state, setState] = useState<HabitPulseState>(() => buildSeedState());
  const [isHydrated, setIsHydrated] = useState(false);
  const [activeWorkoutTemplate, setActiveWorkoutTemplate] =
    useState<WorkoutTemplate | null>(null);
  const [isCoachTyping, setIsCoachTyping] = useState(false);
  const todayISO = toDateISO();

  const latestStateRef = useRef(state);
  latestStateRef.current = state;

  useEffect(() => {
    let mounted = true;
    loadAppState().then((loaded) => {
      if (!mounted) return;
      setState(loaded);
      setIsHydrated(true);
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    saveAppState(state);
  }, [state, isHydrated]);

  useEffect(() => {
    if (!isHydrated) return;
    syncHabitReminders(state.habits, state.profile.notificationsEnabled);
  }, [isHydrated, state.habits, state.profile.notificationsEnabled]);

  const mutate = useCallback(
    (updater: (prev: HabitPulseState) => HabitPulseState) => {
      setState((prev) => updater(prev));
    },
    []
  );

  const toggleHabit = useCallback(
    (habitId: string, dateISO: string = toDateISO()) => {
      triggerImpact('light');
      mutate((prev) => {
        const habit = prev.habits.find((h) => h.id === habitId);
        if (!habit) return prev;
        const dayLogs = { ...(prev.habitLogs[dateISO] ?? {}) };
        const current = dayLogs[habitId] ?? 0;

        let nextVal = 0;
        if (habit.targetType === 'binary') {
          nextVal = current >= habit.targetValue ? 0 : habit.targetValue;
        } else {
          nextVal =
            current >= habit.targetValue
              ? 0
              : Math.min(habit.targetValue, current + habit.stepAmount);
        }

        if (nextVal >= habit.targetValue && current < habit.targetValue) {
          triggerNotificationHaptic('success');
        }

        dayLogs[habitId] = nextVal;
        const nextDaily = { ...prev.dailyMetrics };
        const existingMetrics = nextDaily[dateISO] ?? {
          dateISO,
          waterMl: 0,
          steps: 0,
          sleepHours: prev.profile.sleepGoalHours,
        };

        if (habit.unit === 'ml') {
          nextDaily[dateISO] = { ...existingMetrics, waterMl: nextVal };
        } else if (habit.unit === 'steps') {
          nextDaily[dateISO] = { ...existingMetrics, steps: nextVal };
        }

        return {
          ...prev,
          habitLogs: {
            ...prev.habitLogs,
            [dateISO]: dayLogs,
          },
          dailyMetrics: nextDaily,
        };
      });
    },
    [mutate]
  );

  const incrementHabit = useCallback(
    (habitId: string, delta?: number, dateISO: string = toDateISO()) => {
      triggerImpact('light');
      mutate((prev) => {
        const habit = prev.habits.find((h) => h.id === habitId);
        if (!habit) return prev;
        const dayLogs = { ...(prev.habitLogs[dateISO] ?? {}) };
        const current = dayLogs[habitId] ?? 0;
        const step = delta ?? habit.stepAmount;
        const nextVal = Math.max(0, current + step);

        if (nextVal >= habit.targetValue && current < habit.targetValue) {
          triggerNotificationHaptic('success');
        }

        dayLogs[habitId] = nextVal;
        const nextDaily = { ...prev.dailyMetrics };
        const existingMetrics = nextDaily[dateISO] ?? {
          dateISO,
          waterMl: 0,
          steps: 0,
          sleepHours: prev.profile.sleepGoalHours,
        };

        if (habit.unit === 'ml') {
          nextDaily[dateISO] = { ...existingMetrics, waterMl: nextVal };
        } else if (habit.unit === 'steps') {
          nextDaily[dateISO] = { ...existingMetrics, steps: nextVal };
        }

        return {
          ...prev,
          habitLogs: {
            ...prev.habitLogs,
            [dateISO]: dayLogs,
          },
          dailyMetrics: nextDaily,
        };
      });
    },
    [mutate]
  );

  const addHabit = useCallback(
    (draft: Omit<Habit, 'id' | 'createdAt'>): Habit => {
      const created: Habit = {
        ...draft,
        id: `hab_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        createdAt: toDateISO(),
      };
      triggerNotificationHaptic('success');
      mutate((prev) => ({
        ...prev,
        habits: [created, ...prev.habits],
      }));
      return created;
    },
    [mutate]
  );

  const updateHabit = useCallback(
    (id: string, patch: Partial<Habit>) => {
      mutate((prev) => ({
        ...prev,
        habits: prev.habits.map((h) => (h.id === id ? { ...h, ...patch } : h)),
      }));
    },
    [mutate]
  );

  const deleteHabit = useCallback(
    (id: string) => {
      triggerImpact('medium');
      mutate((prev) => ({
        ...prev,
        habits: prev.habits.filter((h) => h.id !== id),
      }));
    },
    [mutate]
  );

  const logWater = useCallback(
    (deltaMl: number, dateISO: string = toDateISO()) => {
      triggerImpact('light');
      mutate((prev) => {
        const existing = prev.dailyMetrics[dateISO] ?? {
          dateISO,
          waterMl: 0,
          steps: 0,
          sleepHours: prev.profile.sleepGoalHours,
        };
        const nextWater = Math.max(0, existing.waterMl + deltaMl);
        const dayLogs = { ...(prev.habitLogs[dateISO] ?? {}) };
        for (const h of prev.habits) {
          if (!h.archived && h.unit === 'ml') {
            dayLogs[h.id] = nextWater;
          }
        }
        return {
          ...prev,
          dailyMetrics: {
            ...prev.dailyMetrics,
            [dateISO]: { ...existing, waterMl: nextWater },
          },
          habitLogs: {
            ...prev.habitLogs,
            [dateISO]: dayLogs,
          },
        };
      });
    },
    [mutate]
  );

  const logSteps = useCallback(
    (deltaSteps: number, dateISO: string = toDateISO()) => {
      triggerImpact('light');
      mutate((prev) => {
        const existing = prev.dailyMetrics[dateISO] ?? {
          dateISO,
          waterMl: 0,
          steps: 0,
          sleepHours: prev.profile.sleepGoalHours,
        };
        const nextSteps = Math.max(0, existing.steps + deltaSteps);
        const dayLogs = { ...(prev.habitLogs[dateISO] ?? {}) };
        for (const h of prev.habits) {
          if (!h.archived && h.unit === 'steps') {
            dayLogs[h.id] = nextSteps;
          }
        }
        return {
          ...prev,
          dailyMetrics: {
            ...prev.dailyMetrics,
            [dateISO]: { ...existing, steps: nextSteps },
          },
          habitLogs: {
            ...prev.habitLogs,
            [dateISO]: dayLogs,
          },
        };
      });
    },
    [mutate]
  );

  const updateDailyMetrics = useCallback(
    (patch: Partial<DailyMetrics>, dateISO: string = toDateISO()) => {
      mutate((prev) => {
        const existing = prev.dailyMetrics[dateISO] ?? {
          dateISO,
          waterMl: 0,
          steps: 0,
          sleepHours: prev.profile.sleepGoalHours,
        };
        const nextProfile =
          patch.weightKg !== undefined
            ? { ...prev.profile, currentWeightKg: patch.weightKg }
            : prev.profile;
        return {
          ...prev,
          profile: nextProfile,
          dailyMetrics: {
            ...prev.dailyMetrics,
            [dateISO]: { ...existing, ...patch, dateISO },
          },
        };
      });
    },
    [mutate]
  );

  const startWorkout = useCallback((templateId: string) => {
    const found = latestStateRef.current.workoutTemplates.find(
      (t) => t.id === templateId
    );
    if (found) {
      triggerImpact('medium');
      setActiveWorkoutTemplate(found);
    }
  }, []);

  const closeWorkoutPlayer = useCallback(() => {
    setActiveWorkoutTemplate(null);
  }, []);

  const completeWorkoutSession = useCallback(
    (session: Omit<WorkoutSession, 'id' | 'dateISO' | 'completedAt'>) => {
      const now = new Date();
      const completed: WorkoutSession = {
        ...session,
        id: `ws_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        dateISO: toDateISO(now),
        completedAt: now.toISOString(),
      };
      triggerNotificationHaptic('success');
      mutate((prev) => ({
        ...prev,
        workoutSessions: [completed, ...prev.workoutSessions],
      }));
      setActiveWorkoutTemplate(null);
    },
    [mutate]
  );

  const addWorkoutTemplate = useCallback(
    (template: Omit<WorkoutTemplate, 'id'>): WorkoutTemplate => {
      const created: WorkoutTemplate = {
        ...template,
        id: `tpl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        isCustom: true,
      };
      triggerNotificationHaptic('success');
      mutate((prev) => ({
        ...prev,
        workoutTemplates: [created, ...prev.workoutTemplates],
      }));
      return created;
    },
    [mutate]
  );

  const deleteWorkoutTemplate = useCallback(
    (id: string) => {
      mutate((prev) => ({
        ...prev,
        workoutTemplates: prev.workoutTemplates.filter((t) => t.id !== id),
      }));
    },
    [mutate]
  );

  const generateAndStartAiWorkout = useCallback(
    async (req: WorkoutGenerationRequest) => {
      const result = await generateAiWorkoutRoutine(
        req,
        latestStateRef.current,
        toDateISO()
      );
      const created = addWorkoutTemplate(result.template);
      setActiveWorkoutTemplate(created);
      return {
        rationale: result.rationale,
        source: result.source,
      };
    },
    [addWorkoutTemplate]
  );

  const sendCoachMessage = useCallback(
    async (prompt: string) => {
      const trimmed = prompt.trim();
      if (!trimmed) return;

      const userMsg: CoachMessage = {
        id: `msg_u_${Date.now()}`,
        role: 'user',
        text: trimmed,
        timestamp: new Date().toISOString(),
      };

      mutate((prev) => ({
        ...prev,
        coachMessages: [...prev.coachMessages, userMsg],
      }));

      setIsCoachTyping(true);
      try {
        const reply = await respondToCoachPrompt(
          trimmed,
          latestStateRef.current,
          toDateISO()
        );
        mutate((prev) => ({
          ...prev,
          coachMessages: [...prev.coachMessages, reply],
        }));
      } finally {
        setIsCoachTyping(false);
      }
    },
    [mutate]
  );

  const clearCoachChat = useCallback(() => {
    triggerImpact('light');
    mutate((prev) => ({
      ...prev,
      coachMessages: [
        {
          id: `msg_reset_${Date.now()}`,
          role: 'assistant',
          text: "Chat reset! Tell me your energy level, equipment, or goal and I'll tailor habits or generate a workout for you.",
          timestamp: new Date().toISOString(),
          source: getAiKeySource(prev.profile) === 'local' ? 'local_ai' : 'gemini_ai',
        },
      ],
    }));
  }, [mutate]);

  const applyCoachAction = useCallback(
    (actionId: string, payload: CoachActionPayload): string => {
      if (payload.type === 'start_workout' && payload.workoutTemplateId) {
        startWorkout(payload.workoutTemplateId);
        return 'Launched recommended workout';
      }

      if (payload.type === 'create_workout' && payload.workout) {
        const created = addWorkoutTemplate(payload.workout);
        mutate((prev) => ({
          ...prev,
          appliedActionIds: prev.appliedActionIds.includes(actionId)
            ? prev.appliedActionIds
            : [...prev.appliedActionIds, actionId],
        }));
        setActiveWorkoutTemplate(created);
        return `Saved & launched "${created.title}"`;
      }

      if (payload.type === 'add_habit' && payload.habit) {
        const created = addHabit(payload.habit);
        mutate((prev) => ({
          ...prev,
          appliedActionIds: prev.appliedActionIds.includes(actionId)
            ? prev.appliedActionIds
            : [...prev.appliedActionIds, actionId],
        }));
        return `Added "${created.title}" to your daily routine`;
      }

      return 'Action applied';
    },
    [addHabit, addWorkoutTemplate, mutate, startWorkout]
  );

  const updateProfile = useCallback(
    (patch: Partial<UserProfile>) => {
      mutate((prev) => ({
        ...prev,
        profile: { ...prev.profile, ...patch },
      }));
    },
    [mutate]
  );

  const resetToDemoData = useCallback(() => {
    triggerNotificationHaptic('success');
    setState(buildSeedState());
  }, []);

  const clearAllData = useCallback(() => {
    triggerImpact('heavy');
    setState((prev) => buildEmptyState({ name: prev.profile.name }));
  }, []);

  const aiKeySource = useMemo(
    () => getAiKeySource(state.profile),
    [state.profile]
  );

  const value = useMemo<AppContextValue>(
    () => ({
      state,
      isHydrated,
      todayISO,
      aiKeySource,
      activeWorkoutTemplate,
      isCoachTyping,
      toggleHabit,
      incrementHabit,
      addHabit,
      updateHabit,
      deleteHabit,
      logWater,
      logSteps,
      updateDailyMetrics,
      startWorkout,
      closeWorkoutPlayer,
      completeWorkoutSession,
      addWorkoutTemplate,
      deleteWorkoutTemplate,
      generateAndStartAiWorkout,
      sendCoachMessage,
      clearCoachChat,
      applyCoachAction,
      updateProfile,
      resetToDemoData,
      clearAllData,
    }),
    [
      state,
      isHydrated,
      todayISO,
      aiKeySource,
      activeWorkoutTemplate,
      isCoachTyping,
      toggleHabit,
      incrementHabit,
      addHabit,
      updateHabit,
      deleteHabit,
      logWater,
      logSteps,
      updateDailyMetrics,
      startWorkout,
      closeWorkoutPlayer,
      completeWorkoutSession,
      addWorkoutTemplate,
      deleteWorkoutTemplate,
      generateAndStartAiWorkout,
      sendCoachMessage,
      clearCoachChat,
      applyCoachAction,
      updateProfile,
      resetToDemoData,
      clearAllData,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
