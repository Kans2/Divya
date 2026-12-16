export type HabitCategory =
  | 'fitness'
  | 'nutrition'
  | 'mindfulness'
  | 'sleep'
  | 'productivity';

export type HabitTimeOfDay = 'morning' | 'afternoon' | 'evening' | 'anytime';

export type HabitTargetType = 'binary' | 'count';

export interface Habit {
  id: string;
  title: string;
  description?: string;
  category: HabitCategory;
  timeOfDay: HabitTimeOfDay;
  targetType: HabitTargetType;
  targetValue: number;
  stepAmount: number;
  unit: string;
  frequencyDays: number[]; // 0 = Sun ... 6 = Sat
  reminderTime?: string; // HH:mm
  reminderEnabled: boolean;
  createdAt: string; // YYYY-MM-DD
  archived?: boolean;
}

/** Map of YYYY-MM-DD -> habitId -> logged progress number */
export type HabitLogMap = Record<string, Record<string, number>>;

export interface DailyMetrics {
  dateISO: string;
  waterMl: number;
  steps: number;
  sleepHours: number;
  weightKg?: number;
  mood?: 1 | 2 | 3 | 4 | 5;
  energy?: 1 | 2 | 3 | 4 | 5;
}

export type MuscleGroup =
  | 'chest'
  | 'back'
  | 'legs'
  | 'shoulders'
  | 'core'
  | 'cardio'
  | 'full_body'
  | 'mobility';

export type WorkoutCategory = 'strength' | 'hiit' | 'cardio' | 'mobility' | 'core';

export type WorkoutDifficulty = 'beginner' | 'intermediate' | 'advanced';

export interface ExerciseTemplate {
  id: string;
  name: string;
  muscleGroup: MuscleGroup;
  sets: number;
  reps: string;
  weightKg?: number;
  restSeconds: number;
}

export interface WorkoutTemplate {
  id: string;
  title: string;
  subtitle: string;
  category: WorkoutCategory;
  difficulty: WorkoutDifficulty;
  estimatedMinutes: number;
  estimatedCalories: number;
  targetMuscles: string[];
  exercises: ExerciseTemplate[];
  isCustom?: boolean;
}

export interface CompletedExerciseSet {
  setNumber: number;
  reps: string;
  weightKg: number;
  completed: boolean;
}

export interface LoggedExercise {
  id: string;
  name: string;
  muscleGroup: MuscleGroup;
  sets: CompletedExerciseSet[];
}

export interface WorkoutSession {
  id: string;
  templateId: string;
  title: string;
  category: WorkoutCategory;
  dateISO: string;
  completedAt: string;
  durationSeconds: number;
  caloriesBurned: number;
  exercises: LoggedExercise[];
  rating?: 1 | 2 | 3 | 4 | 5;
  notes?: string;
}

export type FitnessGoal = 'fat_loss' | 'muscle_gain' | 'endurance' | 'consistency';

export type WeightUnit = 'kg' | 'lb';

export interface UserProfile {
  name: string;
  goal: FitnessGoal;
  dailyCalorieGoal: number;
  dailyStepGoal: number;
  dailyWaterGoalMl: number;
  weeklyWorkoutGoal: number;
  sleepGoalHours: number;
  weightUnit: WeightUnit;
  currentWeightKg: number;
  targetWeightKg: number;
  notificationsEnabled: boolean;
  morningBriefingTime: string;
  geminiApiKey?: string;
}

export type WorkoutEquipment = 'bodyweight' | 'dumbbells' | 'full_gym';

export interface WorkoutGenerationRequest {
  focus: WorkoutCategory | 'fat_loss';
  durationMinutes: 15 | 25 | 40;
  equipment: WorkoutEquipment;
  customNotes?: string;
}

export interface CoachActionPayload {
  type: 'add_habit' | 'start_workout' | 'create_workout';
  label: string;
  habit?: Omit<Habit, 'id' | 'createdAt'>;
  workoutTemplateId?: string;
  workout?: Omit<WorkoutTemplate, 'id'>;
}

export interface CoachInsight {
  id: string;
  title: string;
  summary: string;
  rationale: string;
  severity: 'positive' | 'info' | 'warning';
  category: 'streak' | 'recovery' | 'hydration' | 'schedule' | 'workout';
  action?: CoachActionPayload;
}

export interface CoachMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  action?: CoachActionPayload;
  source?: 'local_ai' | 'gemini_ai';
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  accent: string;
  unlocked: boolean;
  progress: number;
  progressLabel: string;
}

export interface HabitPulseState {
  version: number;
  profile: UserProfile;
  habits: Habit[];
  habitLogs: HabitLogMap;
  dailyMetrics: Record<string, DailyMetrics>;
  workoutTemplates: WorkoutTemplate[];
  workoutSessions: WorkoutSession[];
  coachMessages: CoachMessage[];
  appliedActionIds: string[];
}
