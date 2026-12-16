import {
  CoachMessage,
  DailyMetrics,
  Habit,
  HabitLogMap,
  HabitPulseState,
  UserProfile,
  WorkoutSession,
  WorkoutTemplate,
} from '../types/models';
import { addDays, getWeekdayIndex, toDateISO } from '../utils/date';

export const STATE_VERSION = 1;

export const DEFAULT_PROFILE: UserProfile = {
  name: 'Athlete',
  goal: 'fat_loss',
  dailyCalorieGoal: 450,
  dailyStepGoal: 10000,
  dailyWaterGoalMl: 3000,
  weeklyWorkoutGoal: 4,
  sleepGoalHours: 7.5,
  weightUnit: 'kg',
  currentWeightKg: 74.2,
  targetWeightKg: 70.0,
  notificationsEnabled: true,
  morningBriefingTime: '07:30',
};

export const HABIT_TEMPLATES: Omit<Habit, 'id' | 'createdAt'>[] = [
  {
    title: 'Morning Mobility & Stretch',
    description: '10 minutes of hip, thoracic, and shoulder opening',
    category: 'fitness',
    timeOfDay: 'morning',
    targetType: 'binary',
    targetValue: 1,
    stepAmount: 1,
    unit: 'done',
    frequencyDays: [0, 1, 2, 3, 4, 5, 6],
    reminderTime: '07:15',
    reminderEnabled: true,
  },
  {
    title: '10,000 Daily Steps',
    description: 'Stay active with walking breaks throughout the day',
    category: 'fitness',
    timeOfDay: 'anytime',
    targetType: 'count',
    targetValue: 10000,
    stepAmount: 1000,
    unit: 'steps',
    frequencyDays: [0, 1, 2, 3, 4, 5, 6],
    reminderEnabled: false,
  },
  {
    title: 'Hydration 3.0L',
    description: 'Drink clean water steadily across the day',
    category: 'nutrition',
    timeOfDay: 'anytime',
    targetType: 'count',
    targetValue: 3000,
    stepAmount: 250,
    unit: 'ml',
    frequencyDays: [0, 1, 2, 3, 4, 5, 6],
    reminderTime: '11:00',
    reminderEnabled: true,
  },
  {
    title: 'High-Protein Breakfast',
    description: 'At least 30g protein within 90 minutes of waking',
    category: 'nutrition',
    timeOfDay: 'morning',
    targetType: 'binary',
    targetValue: 1,
    stepAmount: 1,
    unit: 'done',
    frequencyDays: [0, 1, 2, 3, 4, 5, 6],
    reminderTime: '08:30',
    reminderEnabled: true,
  },
  {
    title: '10m Breathwork & Focus',
    description: 'Reset nervous system before deep afternoon work',
    category: 'mindfulness',
    timeOfDay: 'afternoon',
    targetType: 'binary',
    targetValue: 1,
    stepAmount: 1,
    unit: 'done',
    frequencyDays: [1, 2, 3, 4, 5],
    reminderTime: '13:30',
    reminderEnabled: false,
  },
  {
    title: 'Digital Sunset',
    description: 'Screens off 45 min before sleep for deeper recovery',
    category: 'sleep',
    timeOfDay: 'evening',
    targetType: 'binary',
    targetValue: 1,
    stepAmount: 1,
    unit: 'done',
    frequencyDays: [0, 1, 2, 3, 4, 5, 6],
    reminderTime: '22:15',
    reminderEnabled: true,
  },
  {
    title: 'Deep Focus Sprint',
    description: '25-minute distraction-free study or work block',
    category: 'productivity',
    timeOfDay: 'morning',
    targetType: 'count',
    targetValue: 2,
    stepAmount: 1,
    unit: 'blocks',
    frequencyDays: [1, 2, 3, 4, 5],
    reminderEnabled: false,
  },
  {
    title: 'Creatine & Electrolytes',
    description: 'Daily 5g creatine + morning electrolyte mix',
    category: 'nutrition',
    timeOfDay: 'morning',
    targetType: 'binary',
    targetValue: 1,
    stepAmount: 1,
    unit: 'done',
    frequencyDays: [0, 1, 2, 3, 4, 5, 6],
    reminderEnabled: false,
  },
];

export const DEFAULT_WORKOUT_TEMPLATES: WorkoutTemplate[] = [
  {
    id: 'tpl_hiit_pulse',
    title: 'HIIT Metabolic Pulse',
    subtitle: 'High-output conditioning intervals with crisp rest windows',
    category: 'hiit',
    difficulty: 'intermediate',
    estimatedMinutes: 22,
    estimatedCalories: 265,
    targetMuscles: ['Full Body', 'Cardio', 'Core'],
    exercises: [
      { id: 'ex_1', name: 'Explosive Jump Squats', muscleGroup: 'legs', sets: 3, reps: '40s', weightKg: 0, restSeconds: 20 },
      { id: 'ex_2', name: 'Fast Mountain Climbers', muscleGroup: 'core', sets: 3, reps: '40s', weightKg: 0, restSeconds: 20 },
      { id: 'ex_3', name: 'Dumbbell Thrusters', muscleGroup: 'full_body', sets: 3, reps: '12', weightKg: 10, restSeconds: 45 },
      { id: 'ex_4', name: 'Kettlebell / DB Swings', muscleGroup: 'legs', sets: 3, reps: '15', weightKg: 14, restSeconds: 40 },
      { id: 'ex_5', name: 'Plank Shoulder Taps', muscleGroup: 'core', sets: 3, reps: '30s', weightKg: 0, restSeconds: 25 },
    ],
  },
  {
    id: 'tpl_full_strength',
    title: 'Full Body Strength',
    subtitle: 'Compound hypertrophy & progressive overload fundamentals',
    category: 'strength',
    difficulty: 'intermediate',
    estimatedMinutes: 38,
    estimatedCalories: 315,
    targetMuscles: ['Chest', 'Back', 'Quads', 'Shoulders'],
    exercises: [
      { id: 'ex_6', name: 'Goblet Squat', muscleGroup: 'legs', sets: 4, reps: '10', weightKg: 20, restSeconds: 60 },
      { id: 'ex_7', name: 'Dumbbell Bench Press', muscleGroup: 'chest', sets: 4, reps: '10', weightKg: 18, restSeconds: 60 },
      { id: 'ex_8', name: 'Single-Arm Dumbbell Row', muscleGroup: 'back', sets: 3, reps: '12', weightKg: 16, restSeconds: 45 },
      { id: 'ex_9', name: 'Romanian Deadlift', muscleGroup: 'legs', sets: 3, reps: '10', weightKg: 24, restSeconds: 60 },
      { id: 'ex_10', name: 'Seated Shoulder Press', muscleGroup: 'shoulders', sets: 3, reps: '10', weightKg: 12, restSeconds: 45 },
    ],
  },
  {
    id: 'tpl_core_flow',
    title: 'Core & Spine Control',
    subtitle: 'Anti-rotation trunk stability and posterior chain activation',
    category: 'core',
    difficulty: 'beginner',
    estimatedMinutes: 16,
    estimatedCalories: 125,
    targetMuscles: ['Abs', 'Obliques', 'Lower Back'],
    exercises: [
      { id: 'ex_11', name: 'Controlled Dead Bug', muscleGroup: 'core', sets: 3, reps: '12', weightKg: 0, restSeconds: 25 },
      { id: 'ex_12', name: 'Forearm Side Plank', muscleGroup: 'core', sets: 3, reps: '35s', weightKg: 0, restSeconds: 25 },
      { id: 'ex_13', name: 'Glute Bridge March', muscleGroup: 'legs', sets: 3, reps: '16', weightKg: 0, restSeconds: 30 },
      { id: 'ex_14', name: 'Hollow Body Hold', muscleGroup: 'core', sets: 3, reps: '30s', weightKg: 0, restSeconds: 30 },
    ],
  },
  {
    id: 'tpl_tempo_run',
    title: '5K Tempo & Stride',
    subtitle: 'Zone 3 aerobic capacity intervals with controlled recovery',
    category: 'cardio',
    difficulty: 'intermediate',
    estimatedMinutes: 30,
    estimatedCalories: 340,
    targetMuscles: ['Heart', 'Calves', 'Hamstrings'],
    exercises: [
      { id: 'ex_15', name: 'Warmup Easy Jog', muscleGroup: 'cardio', sets: 1, reps: '6m', weightKg: 0, restSeconds: 30 },
      { id: 'ex_16', name: 'Tempo Pace Interval', muscleGroup: 'cardio', sets: 4, reps: '4m', weightKg: 0, restSeconds: 60 },
      { id: 'ex_17', name: 'Cadence Stride Pickups', muscleGroup: 'cardio', sets: 3, reps: '30s', weightKg: 0, restSeconds: 30 },
      { id: 'ex_18', name: 'Cooldown Recovery Walk', muscleGroup: 'mobility', sets: 1, reps: '5m', weightKg: 0, restSeconds: 15 },
    ],
  },
  {
    id: 'tpl_mobility_reset',
    title: 'Athletic Mobility Reset',
    subtitle: 'Active joint decompression for recovery and posture',
    category: 'mobility',
    difficulty: 'beginner',
    estimatedMinutes: 14,
    estimatedCalories: 85,
    targetMuscles: ['Hips', 'Thoracic Spine', 'Ankles'],
    exercises: [
      { id: 'ex_19', name: "World's Greatest Stretch", muscleGroup: 'mobility', sets: 2, reps: '8', weightKg: 0, restSeconds: 20 },
      { id: 'ex_20', name: '90/90 Hip Switches', muscleGroup: 'mobility', sets: 3, reps: '10', weightKg: 0, restSeconds: 20 },
      { id: 'ex_21', name: 'Thoracic Open Books', muscleGroup: 'mobility', sets: 2, reps: '10', weightKg: 0, restSeconds: 20 },
      { id: 'ex_22', name: 'Deep Squat Pry Hold', muscleGroup: 'mobility', sets: 2, reps: '45s', weightKg: 0, restSeconds: 25 },
    ],
  },
];

export function buildSeedState(referenceDate: string = toDateISO()): HabitPulseState {
  const createdAt = addDays(referenceDate, -28);

  const habits: Habit[] = HABIT_TEMPLATES.slice(0, 6).map((tpl, idx) => ({
    ...tpl,
    id: `hab_${idx + 1}`,
    createdAt,
  }));

  const habitLogs: HabitLogMap = {};
  const dailyMetrics: Record<string, DailyMetrics> = {};

  // Populate 21 days of realistic biometric & habit history up through yesterday,
  // plus partial realistic progress for today so the dashboard feels alive immediately.
  for (let offset = 21; offset >= 1; offset--) {
    const dateISO = addDays(referenceDate, -offset);
    const weekday = getWeekdayIndex(dateISO);
    const isWeekend = weekday === 0 || weekday === 6;

    const logs: Record<string, number> = {};

    // Morning mobility: strong recent 7-day streak
    if (offset <= 7 || offset % 4 !== 0) {
      logs['hab_1'] = 1;
    }
    // 10k steps: fluctuates realistically
    const stepCount = isWeekend
      ? 7200 + ((offset * 700) % 4500)
      : 8400 + ((offset * 950) % 3600);
    logs['hab_2'] = stepCount;

    // Hydration: mostly high, occasional low day
    const waterMl = offset % 5 === 0 ? 2000 : 2750 + ((offset * 250) % 500);
    logs['hab_3'] = waterMl;

    // Protein breakfast: steady consistency
    if (offset <= 6 || offset % 3 !== 0) {
      logs['hab_4'] = 1;
    }

    // Breathwork (Mon-Fri)
    if (!isWeekend && offset % 4 !== 1) {
      logs['hab_5'] = 1;
    }

    // Digital sunset: intentionally dips on weekends so AI Coach identifies real pattern!
    if (!isWeekend && offset % 5 !== 2) {
      logs['hab_6'] = 1;
    } else if (isWeekend && offset > 14) {
      logs['hab_6'] = 1;
    }

    habitLogs[dateISO] = logs;

    const trendWeight = Number((75.1 - (21 - offset) * 0.042).toFixed(1));
    dailyMetrics[dateISO] = {
      dateISO,
      waterMl,
      steps: stepCount,
      sleepHours: isWeekend ? 7.8 : Number((6.9 + (offset % 3) * 0.4).toFixed(1)),
      weightKg: offset % 3 === 0 ? trendWeight : undefined,
      mood: offset % 5 === 0 ? 3 : 4,
      energy: isWeekend ? 4 : offset % 4 === 0 ? 3 : 4,
    };
  }

  // Partial progress for today so the user still has active habits to check off!
  habitLogs[referenceDate] = {
    hab_1: 1,
    hab_2: 5400,
    hab_3: 1500,
    hab_4: 1,
  };
  dailyMetrics[referenceDate] = {
    dateISO: referenceDate,
    waterMl: 1500,
    steps: 5400,
    sleepHours: 7.4,
    weightKg: DEFAULT_PROFILE.currentWeightKg,
    mood: 4,
    energy: 4,
  };

  const workoutSessions: WorkoutSession[] = [
    {
      id: 'ws_seed_1',
      templateId: 'tpl_full_strength',
      title: 'Full Body Strength',
      category: 'strength',
      dateISO: addDays(referenceDate, -1),
      completedAt: `${addDays(referenceDate, -1)}T18:10:00`,
      durationSeconds: 2280,
      caloriesBurned: 320,
      rating: 5,
      exercises: DEFAULT_WORKOUT_TEMPLATES[1].exercises.map((ex) => ({
        id: ex.id,
        name: ex.name,
        muscleGroup: ex.muscleGroup,
        sets: Array.from({ length: ex.sets }, (_, i) => ({
          setNumber: i + 1,
          reps: ex.reps,
          weightKg: ex.weightKg || 0,
          completed: true,
        })),
      })),
    },
    {
      id: 'ws_seed_2',
      templateId: 'tpl_tempo_run',
      title: '5K Tempo & Stride',
      category: 'cardio',
      dateISO: addDays(referenceDate, -3),
      completedAt: `${addDays(referenceDate, -3)}T07:35:00`,
      durationSeconds: 1840,
      caloriesBurned: 350,
      rating: 4,
      exercises: DEFAULT_WORKOUT_TEMPLATES[3].exercises.map((ex) => ({
        id: ex.id,
        name: ex.name,
        muscleGroup: ex.muscleGroup,
        sets: Array.from({ length: ex.sets }, (_, i) => ({
          setNumber: i + 1,
          reps: ex.reps,
          weightKg: ex.weightKg || 0,
          completed: true,
        })),
      })),
    },
    {
      id: 'ws_seed_3',
      templateId: 'tpl_hiit_pulse',
      title: 'HIIT Metabolic Pulse',
      category: 'hiit',
      dateISO: addDays(referenceDate, -5),
      completedAt: `${addDays(referenceDate, -5)}T17:45:00`,
      durationSeconds: 1320,
      caloriesBurned: 270,
      rating: 5,
      exercises: DEFAULT_WORKOUT_TEMPLATES[0].exercises.map((ex) => ({
        id: ex.id,
        name: ex.name,
        muscleGroup: ex.muscleGroup,
        sets: Array.from({ length: ex.sets }, (_, i) => ({
          setNumber: i + 1,
          reps: ex.reps,
          weightKg: ex.weightKg || 0,
          completed: true,
        })),
      })),
    },
    {
      id: 'ws_seed_4',
      templateId: 'tpl_core_flow',
      title: 'Core & Spine Control',
      category: 'core',
      dateISO: addDays(referenceDate, -8),
      completedAt: `${addDays(referenceDate, -8)}T08:00:00`,
      durationSeconds: 980,
      caloriesBurned: 130,
      rating: 4,
      exercises: DEFAULT_WORKOUT_TEMPLATES[2].exercises.map((ex) => ({
        id: ex.id,
        name: ex.name,
        muscleGroup: ex.muscleGroup,
        sets: Array.from({ length: ex.sets }, (_, i) => ({
          setNumber: i + 1,
          reps: ex.reps,
          weightKg: ex.weightKg || 0,
          completed: true,
        })),
      })),
    },
  ];

  const coachMessages: CoachMessage[] = [
    {
      id: 'msg_welcome',
      role: 'assistant',
      text: "Hey! I'm Pulse AI. I analyze your live habit streaks, hydration, steps, and training load right on your device. Ask me to audit your week, break a plateau, or build a custom session.",
      timestamp: `${referenceDate}T08:00:00`,
      source: 'local_ai',
    },
  ];

  return {
    version: STATE_VERSION,
    profile: { ...DEFAULT_PROFILE },
    habits,
    habitLogs,
    dailyMetrics,
    workoutTemplates: DEFAULT_WORKOUT_TEMPLATES,
    workoutSessions,
    coachMessages,
    appliedActionIds: [],
  };
}

export function buildEmptyState(profileOverrides?: Partial<UserProfile>): HabitPulseState {
  const today = toDateISO();
  return {
    version: STATE_VERSION,
    profile: { ...DEFAULT_PROFILE, ...profileOverrides },
    habits: [],
    habitLogs: {},
    dailyMetrics: {
      [today]: {
        dateISO: today,
        waterMl: 0,
        steps: 0,
        sleepHours: 7.5,
        weightKg: DEFAULT_PROFILE.currentWeightKg,
      },
    },
    workoutTemplates: DEFAULT_WORKOUT_TEMPLATES,
    workoutSessions: [],
    coachMessages: [
      {
        id: 'msg_fresh',
        role: 'assistant',
        text: "Fresh canvas ready! Add your first habit or log a workout, and I'll start adapting recommendations to your rhythm.",
        timestamp: new Date().toISOString(),
        source: 'local_ai',
      },
    ],
    appliedActionIds: [],
  };
}
