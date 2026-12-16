import {
  CoachActionPayload,
  CoachInsight,
  CoachMessage,
  ExerciseTemplate,
  Habit,
  HabitCategory,
  HabitPulseState,
  HabitTimeOfDay,
  MuscleGroup,
  UserProfile,
  WorkoutCategory,
  WorkoutDifficulty,
  WorkoutGenerationRequest,
  WorkoutTemplate,
} from '../types/models';
import {
  addDays,
  getRecentDateRange,
  getTimeOfDayBucket,
  getWeekdayIndex,
  toDateISO,
} from '../utils/date';
import {
  calculateHabitStreak,
  calculatePulseScore,
  getDayCompletionSummary,
  getMetricsForDate,
} from './analytics';

export interface DailyBriefing {
  headline: string;
  body: string;
  recommendedTemplate: WorkoutTemplate | null;
  recommendedReason: string;
}

export type AiKeySource = 'profile' | 'env' | 'local';

const VALID_HABIT_CATEGORIES: HabitCategory[] = [
  'fitness',
  'nutrition',
  'mindfulness',
  'sleep',
  'productivity',
];
const VALID_TIMES: HabitTimeOfDay[] = ['morning', 'afternoon', 'evening', 'anytime'];
const VALID_WORKOUT_CATEGORIES: WorkoutCategory[] = [
  'strength',
  'hiit',
  'cardio',
  'mobility',
  'core',
];
const VALID_DIFFICULTIES: WorkoutDifficulty[] = [
  'beginner',
  'intermediate',
  'advanced',
];
const VALID_MUSCLES: MuscleGroup[] = [
  'chest',
  'back',
  'legs',
  'shoulders',
  'core',
  'cardio',
  'full_body',
  'mobility',
];

export function getConfiguredApiKey(profile: UserProfile): string {
  const fromProfile = profile.geminiApiKey?.trim();
  if (fromProfile) return fromProfile;
  const fromEnv = process.env.EXPO_PUBLIC_GEMINI_API_KEY?.trim();
  if (fromEnv && fromEnv !== 'your_gemini_api_key_here') return fromEnv;
  return '';
}

export function getAiKeySource(profile: UserProfile): AiKeySource {
  if (profile.geminiApiKey?.trim()) return 'profile';
  const fromEnv = process.env.EXPO_PUBLIC_GEMINI_API_KEY?.trim();
  if (fromEnv && fromEnv !== 'your_gemini_api_key_here') return 'env';
  return 'local';
}

export function getGeminiModel(): string {
  return process.env.EXPO_PUBLIC_GEMINI_MODEL?.trim() || 'gemini-2.5-flash';
}

function pickRecommendedWorkout(
  state: HabitPulseState,
  referenceDate: string
): { template: WorkoutTemplate | null; reason: string } {
  const templates = state.workoutTemplates;
  if (templates.length === 0) {
    return { template: null, reason: 'Create a custom workout to get AI suggestions.' };
  }

  const yesterdayISO = addDays(referenceDate, -1);
  const recentSessions = state.workoutSessions.filter(
    (s) => s.dateISO >= addDays(referenceDate, -3)
  );
  const didYesterday = state.workoutSessions.find((s) => s.dateISO === yesterdayISO);

  const findByCat = (cats: WorkoutTemplate['category'][]) =>
    templates.find((t) => cats.includes(t.category)) ?? templates[0];

  if (
    didYesterday &&
    (didYesterday.category === 'strength' || didYesterday.category === 'hiit')
  ) {
    const recovery = findByCat(['mobility', 'core', 'cardio']);
    return {
      template: recovery,
      reason: `Following yesterday's ${didYesterday.title}, active ${recovery.category} boosts recovery without overtraining.`,
    };
  }

  if (recentSessions.length === 0) {
    if (state.profile.goal === 'muscle_gain') {
      const strength = findByCat(['strength']);
      return {
        template: strength,
        reason: 'Zero sessions in the last 72h—prime readiness for compound strength output.',
      };
    }
    const hiit = findByCat(['hiit', 'cardio']);
    return {
      template: hiit,
      reason: 'High readiness window—kickstart your metabolic output today.',
    };
  }

  if (state.profile.goal === 'endurance') {
    const cardio = findByCat(['cardio', 'hiit']);
    return {
      template: cardio,
      reason: 'Aligned with your Endurance goal to elevate aerobic threshold.',
    };
  }

  if (state.profile.goal === 'muscle_gain') {
    const strength = findByCat(['strength', 'core']);
    return {
      template: strength,
      reason: 'Progressive overload focus to keep your Muscle Gain trajectory climbing.',
    };
  }

  const balanced = findByCat(['hiit', 'strength', 'core']);
  return {
    template: balanced,
    reason: `Tailored to your ${state.profile.goal.replace('_', ' ')} target and weekly load.`,
  };
}

export function generateDailyBriefing(
  state: HabitPulseState,
  referenceDate: string = toDateISO()
): DailyBriefing {
  const pulse = calculatePulseScore(state, referenceDate);
  const summary = getDayCompletionSummary(state.habits, state.habitLogs, referenceDate);
  const bucket = getTimeOfDayBucket();
  const { template, reason } = pickRecommendedWorkout(state, referenceDate);

  const activeHabits = state.habits.filter((h) => !h.archived);
  let topStreakHabit = '';
  let topStreakDays = 0;
  for (const h of activeHabits) {
    const st = calculateHabitStreak(h, state.habitLogs, referenceDate);
    if (st.current > topStreakDays) {
      topStreakDays = st.current;
      topStreakHabit = h.title;
    }
  }

  let headline = 'Pulse Ready for Execution';
  if (pulse.pulseScore >= 80) {
    headline = 'Peak Daily Momentum';
  } else if (summary.completed === summary.scheduled && summary.scheduled > 0) {
    headline = 'All Scheduled Habits Locked';
  } else if (bucket === 'evening' && summary.completed < summary.scheduled) {
    headline = 'Evening Finish Window Open';
  } else if (topStreakDays >= 5) {
    headline = `${topStreakDays}-Day Streak Momentum`;
  }

  const remaining = Math.max(0, summary.scheduled - summary.completed);
  const streakNote =
    topStreakDays >= 3
      ? `Your "${topStreakHabit}" streak is at ${topStreakDays} days. `
      : '';
  const taskNote =
    remaining > 0
      ? `${remaining} habit${remaining === 1 ? '' : 's'} left today`
      : 'Every habit checked off for today';
  const hydrationGap = Math.max(
    0,
    state.profile.dailyWaterGoalMl - pulse.todayWaterMl
  );
  const hydroNote =
    hydrationGap > 500
      ? ` — add ${Math.round(hydrationGap / 250) * 250}ml water to maximize recovery.`
      : ' — hydration is right on pace.';

  return {
    headline,
    body: `${streakNote}${taskNote}${hydroNote}`,
    recommendedTemplate: template,
    recommendedReason: reason,
  };
}

export function generateCoachInsights(
  state: HabitPulseState,
  referenceDate: string = toDateISO()
): CoachInsight[] {
  const insights: CoachInsight[] = [];
  const activeHabits = state.habits.filter((h) => !h.archived);
  const last14 = getRecentDateRange(14, referenceDate);
  const last7 = getRecentDateRange(7, referenceDate);

  let weekdaySum = 0;
  let weekdayCount = 0;
  let weekendSum = 0;
  let weekendCount = 0;

  for (const d of last14) {
    if (d === referenceDate) continue;
    const summary = getDayCompletionSummary(activeHabits, state.habitLogs, d);
    if (summary.scheduled === 0) continue;
    const w = getWeekdayIndex(d);
    if (w === 0 || w === 6) {
      weekendSum += summary.ratio;
      weekendCount++;
    } else {
      weekdaySum += summary.ratio;
      weekdayCount++;
    }
  }

  if (weekdayCount >= 3 && weekendCount >= 2) {
    const weekdayAvg = Math.round((weekdaySum / weekdayCount) * 100);
    const weekendAvg = Math.round((weekendSum / weekendCount) * 100);
    if (weekdayAvg - weekendAvg >= 12) {
      insights.push({
        id: 'ins_weekend_dip',
        title: `Weekend Drop Detected (${weekendAvg}% vs ${weekdayAvg}%)`,
        summary: `Your habit adherence falls ${weekdayAvg - weekendAvg}% on Saturdays & Sundays compared to weekdays.`,
        rationale:
          'Evening routines are most vulnerable on weekends. Anchor a quick 10-minute morning reset habit to protect continuity.',
        severity: 'warning',
        category: 'schedule',
        action: activeHabits.some((h) => h.title.toLowerCase().includes('weekend'))
          ? undefined
          : {
              type: 'add_habit',
              label: 'Add Weekend Morning Reset',
              habit: {
                title: 'Weekend Morning Reset',
                description: '5m stretch + water immediately after waking Sat/Sun',
                category: 'mindfulness',
                timeOfDay: 'morning',
                targetType: 'binary',
                targetValue: 1,
                stepAmount: 1,
                unit: 'done',
                frequencyDays: [0, 6],
                reminderTime: '09:00',
                reminderEnabled: true,
              },
            },
      });
    }
  }

  let bestActive: { title: string; days: number } | null = null;
  for (const h of activeHabits) {
    const st = calculateHabitStreak(h, state.habitLogs, referenceDate);
    if (!bestActive || st.current > bestActive.days) {
      bestActive = { title: h.title, days: st.current };
    }
  }
  if (bestActive && bestActive.days >= 3) {
    insights.push({
      id: 'ins_top_streak',
      title: `${bestActive.days}-Day Streak on ${bestActive.title}`,
      summary: `Consistency is compounding—you've held "${bestActive.title}" across ${bestActive.days} consecutive scheduled days.`,
      rationale:
        'Stacking a micro-habit immediately after an anchor streak improves adoption rate significantly.',
      severity: 'positive',
      category: 'streak',
    });
  }

  let waterSum = 0;
  for (const d of last7) {
    waterSum += getMetricsForDate(state.dailyMetrics, d).waterMl;
  }
  const avgWater = Math.round(waterSum / 7);
  if (avgWater < state.profile.dailyWaterGoalMl * 0.85) {
    insights.push({
      id: 'ins_hydration_gap',
      title: `Hydration Averaging ${(avgWater / 1000).toFixed(1)}L / Day`,
      summary: `You're trailing your ${(state.profile.dailyWaterGoalMl / 1000).toFixed(1)}L target by ${state.profile.dailyWaterGoalMl - avgWater}ml daily.`,
      rationale:
        'Even 1.5% mild dehydration lowers aerobic endurance and afternoon cognitive focus.',
      severity: 'info',
      category: 'hydration',
      action: activeHabits.some((h) => h.title.toLowerCase().includes('electrolyte'))
        ? undefined
        : {
            type: 'add_habit',
            label: 'Add Morning Hydration Cue',
            habit: {
              title: '500ml Electrolytes on Wake',
              description: 'Drink 500ml water with electrolytes before coffee',
              category: 'nutrition',
              timeOfDay: 'morning',
              targetType: 'binary',
              targetValue: 1,
              stepAmount: 1,
              unit: 'done',
              frequencyDays: [0, 1, 2, 3, 4, 5, 6],
              reminderTime: '07:10',
              reminderEnabled: true,
            },
          },
    });
  }

  const recentSessions = state.workoutSessions.filter((s) =>
    last7.includes(s.dateISO)
  );
  const mobilityCount = recentSessions.filter(
    (s) => s.category === 'mobility' || s.category === 'core'
  ).length;
  const { template: recTpl } = pickRecommendedWorkout(state, referenceDate);

  if (recentSessions.length >= 2 && mobilityCount === 0) {
    const mobTpl =
      state.workoutTemplates.find((t) => t.category === 'mobility') ?? recTpl;
    insights.push({
      id: 'ins_mobility_balance',
      title: 'Add Active Recovery & Mobility',
      summary: `You completed ${recentSessions.length} intense workouts this week with 0 dedicated mobility sessions.`,
      rationale:
        'A 14-minute mobility flow improves joint range of motion and reduces soreness before your next strength day.',
      severity: 'info',
      category: 'recovery',
      action: mobTpl
        ? {
            type: 'start_workout',
            label: `Start ${mobTpl.title}`,
            workoutTemplateId: mobTpl.id,
          }
        : undefined,
    });
  } else if (recTpl) {
    insights.push({
      id: 'ins_next_workout',
      title: `Next Optimal Session: ${recTpl.title}`,
      summary: `${recentSessions.length}/${state.profile.weeklyWorkoutGoal} weekly workouts logged so far.`,
      rationale: `${recTpl.estimatedMinutes} min • ~${recTpl.estimatedCalories} kcal • Targets ${recTpl.targetMuscles.join(', ')}.`,
      severity: 'positive',
      category: 'workout',
      action: {
        type: 'start_workout',
        label: `Launch ${recTpl.title}`,
        workoutTemplateId: recTpl.id,
      },
    });
  }

  return insights;
}

function buildBiometricContextSummary(
  state: HabitPulseState,
  referenceDate: string
): string {
  const pulse = calculatePulseScore(state, referenceDate);
  const summary = getDayCompletionSummary(state.habits, state.habitLogs, referenceDate);
  const last7 = getRecentDateRange(7, referenceDate);
  const activeHabits = state.habits.filter((h) => !h.archived);

  const habitSummaries = activeHabits
    .map((h) => {
      const st = calculateHabitStreak(h, state.habitLogs, referenceDate);
      return `${h.title} (${h.category}, streak=${st.current}d, target=${h.targetValue}${h.unit})`;
    })
    .join('; ');

  const workouts7 = state.workoutSessions.filter((w) => last7.includes(w.dateISO));
  const recentWorkouts = workouts7
    .slice(0, 5)
    .map((w) => `${w.dateISO}: ${w.title} [${w.category}] (${w.caloriesBurned} kcal)`)
    .join('; ');

  const availableTemplates = state.workoutTemplates
    .map((t) => `${t.id}="${t.title}" (${t.category}, ${t.estimatedMinutes}m)`)
    .join('; ');

  return (
    `Profile: name=${state.profile.name}, goal=${state.profile.goal}, weight=${state.profile.currentWeightKg}kg, target=${state.profile.targetWeightKg}kg, weeklyWorkoutGoal=${state.profile.weeklyWorkoutGoal}. ` +
    `Today (${referenceDate}): PulseScore=${pulse.pulseScore}/100, habits=${summary.completed}/${summary.scheduled} (${summary.percent}%), steps=${pulse.todaySteps}/${state.profile.dailyStepGoal}, water=${pulse.todayWaterMl}/${state.profile.dailyWaterGoalMl}ml. ` +
    `Active habits: ${habitSummaries || 'none'}. ` +
    `Recent 7d workouts (${workouts7.length}): ${recentWorkouts || 'none'}. ` +
    `Existing workout templates: ${availableTemplates}.`
  );
}

function parseJsonResponse<T>(rawText: string): T | null {
  try {
    const cleaned = rawText
      .trim()
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();
    return JSON.parse(cleaned) as T;
  } catch {
    return null;
  }
}

async function callGeminiJson<T>(
  apiKey: string,
  systemInstruction: string,
  contents: { role: 'user' | 'model'; parts: { text: string }[] }[],
  temperature: number = 0.5
): Promise<T | null> {
  const model = getGeminiModel();
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model
      )}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents,
          generationConfig: {
            temperature,
            responseMimeType: 'application/json',
          },
        }),
      }
    );

    if (!res.ok) return null;
    const json = await res.json();
    const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) return null;
    return parseJsonResponse<T>(rawText);
  } catch {
    return null;
  }
}

function sanitizeHabitDraft(raw: Partial<Habit> | undefined): Omit<Habit, 'id' | 'createdAt'> | null {
  if (!raw || typeof raw.title !== 'string' || !raw.title.trim()) return null;
  const category = VALID_HABIT_CATEGORIES.includes(raw.category as HabitCategory)
    ? (raw.category as HabitCategory)
    : 'fitness';
  const timeOfDay = VALID_TIMES.includes(raw.timeOfDay as HabitTimeOfDay)
    ? (raw.timeOfDay as HabitTimeOfDay)
    : 'morning';
  const targetType = raw.targetType === 'count' ? 'count' : 'binary';
  const targetValue = targetType === 'count' ? Math.max(1, Number(raw.targetValue) || 10) : 1;
  const stepAmount = targetType === 'count' ? Math.max(1, Number(raw.stepAmount) || 1) : 1;

  return {
    title: raw.title.trim().slice(0, 48),
    description: typeof raw.description === 'string' ? raw.description.trim().slice(0, 120) : undefined,
    category,
    timeOfDay,
    targetType,
    targetValue,
    stepAmount,
    unit: targetType === 'binary' ? 'done' : String(raw.unit || 'min').slice(0, 12),
    frequencyDays:
      Array.isArray(raw.frequencyDays) && raw.frequencyDays.length > 0
        ? raw.frequencyDays.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)
        : [0, 1, 2, 3, 4, 5, 6],
    reminderTime: typeof raw.reminderTime === 'string' ? raw.reminderTime : '08:00',
    reminderEnabled: Boolean(raw.reminderEnabled),
  };
}

function sanitizeWorkoutDraft(
  raw: Partial<WorkoutTemplate> | undefined
): Omit<WorkoutTemplate, 'id'> | null {
  if (!raw || typeof raw.title !== 'string' || !raw.title.trim()) return null;
  const category = VALID_WORKOUT_CATEGORIES.includes(raw.category as WorkoutCategory)
    ? (raw.category as WorkoutCategory)
    : 'hiit';
  const difficulty = VALID_DIFFICULTIES.includes(raw.difficulty as WorkoutDifficulty)
    ? (raw.difficulty as WorkoutDifficulty)
    : 'intermediate';

  const rawExs = Array.isArray(raw.exercises) ? raw.exercises : [];
  const exercises: ExerciseTemplate[] = rawExs
    .filter((ex) => ex && typeof ex.name === 'string' && ex.name.trim().length > 0)
    .slice(0, 8)
    .map((ex, idx) => ({
      id: `ai_ex_${Date.now()}_${idx}`,
      name: ex.name.trim(),
      muscleGroup: VALID_MUSCLES.includes(ex.muscleGroup as MuscleGroup)
        ? (ex.muscleGroup as MuscleGroup)
        : 'full_body',
      sets: Math.min(6, Math.max(1, Number(ex.sets) || 3)),
      reps: String(ex.reps || '12'),
      weightKg: Math.max(0, Number(ex.weightKg) || 0),
      restSeconds: Math.min(120, Math.max(15, Number(ex.restSeconds) || 40)),
    }));

  if (exercises.length === 0) return null;

  const estimatedMinutes = Math.min(
    75,
    Math.max(10, Number(raw.estimatedMinutes) || exercises.length * 5)
  );
  const estimatedCalories = Math.min(
    800,
    Math.max(60, Number(raw.estimatedCalories) || Math.round(estimatedMinutes * 9))
  );

  return {
    title: raw.title.trim().slice(0, 48),
    subtitle:
      typeof raw.subtitle === 'string' && raw.subtitle.trim()
        ? raw.subtitle.trim().slice(0, 120)
        : `AI-designed ${category} session tailored to your readiness`,
    category,
    difficulty,
    estimatedMinutes,
    estimatedCalories,
    targetMuscles:
      Array.isArray(raw.targetMuscles) && raw.targetMuscles.length > 0
        ? raw.targetMuscles.slice(0, 4).map(String)
        : ['Full Body'],
    exercises,
    isCustom: true,
  };
}

function synthesizeLocalWorkout(
  req: WorkoutGenerationRequest
): { template: Omit<WorkoutTemplate, 'id'>; rationale: string } {
  const { focus, durationMinutes, equipment, customNotes } = req;
  const sets = durationMinutes === 15 ? 2 : durationMinutes === 25 ? 3 : 4;
  const rest = focus === 'hiit' || focus === 'fat_loss' ? 25 : focus === 'strength' ? 60 : 30;

  const equipmentLabel =
    equipment === 'bodyweight'
      ? 'Bodyweight'
      : equipment === 'dumbbells'
      ? 'Dumbbell'
      : 'Gym';

  const bank: Record<WorkoutGenerationRequest['focus'], ExerciseTemplate[]> = {
    fat_loss: [
      {
        id: 'g_1',
        name: equipment === 'bodyweight' ? 'Squat to Knee Drive' : 'Dumbbell Thrusters',
        muscleGroup: 'full_body',
        sets,
        reps: '40s',
        weightKg: equipment === 'bodyweight' ? 0 : 10,
        restSeconds: rest,
      },
      {
        id: 'g_2',
        name: 'Fast Mountain Climbers',
        muscleGroup: 'core',
        sets,
        reps: '35s',
        weightKg: 0,
        restSeconds: rest,
      },
      {
        id: 'g_3',
        name: equipment === 'bodyweight' ? 'Alternating Reverse Lunges' : 'Renegade Row + Push-Up',
        muscleGroup: 'legs',
        sets,
        reps: '12',
        weightKg: equipment === 'bodyweight' ? 0 : 12,
        restSeconds: rest,
      },
      {
        id: 'g_4',
        name: equipment === 'bodyweight' ? 'Burpee Step-Outs' : 'Kettlebell / DB Swings',
        muscleGroup: 'cardio',
        sets,
        reps: '15',
        weightKg: equipment === 'bodyweight' ? 0 : 14,
        restSeconds: rest,
      },
    ],
    strength: [
      {
        id: 'g_5',
        name: equipment === 'bodyweight' ? 'Tempo Bulgarian Split Squat' : 'Goblet / Barbell Squat',
        muscleGroup: 'legs',
        sets,
        reps: '10',
        weightKg: equipment === 'bodyweight' ? 0 : equipment === 'dumbbells' ? 20 : 50,
        restSeconds: rest,
      },
      {
        id: 'g_6',
        name: equipment === 'bodyweight' ? 'Decline Push-Ups' : 'Bench / Floor Press',
        muscleGroup: 'chest',
        sets,
        reps: '10',
        weightKg: equipment === 'bodyweight' ? 0 : equipment === 'dumbbells' ? 18 : 45,
        restSeconds: rest,
      },
      {
        id: 'g_7',
        name: equipment === 'bodyweight' ? 'Inverted / Doorway Row' : 'Bent-Over Row',
        muscleGroup: 'back',
        sets,
        reps: '12',
        weightKg: equipment === 'bodyweight' ? 0 : equipment === 'dumbbells' ? 16 : 40,
        restSeconds: rest,
      },
      {
        id: 'g_8',
        name: equipment === 'bodyweight' ? 'Pike Shoulder Press' : 'Overhead Press',
        muscleGroup: 'shoulders',
        sets,
        reps: '10',
        weightKg: equipment === 'bodyweight' ? 0 : 12,
        restSeconds: rest,
      },
    ],
    hiit: [
      { id: 'g_9', name: 'Explosive Jump Squats', muscleGroup: 'legs', sets, reps: '35s', weightKg: 0, restSeconds: 20 },
      { id: 'g_10', name: 'High-Knee Sprint Intervals', muscleGroup: 'cardio', sets, reps: '40s', weightKg: 0, restSeconds: 20 },
      { id: 'g_11', name: 'Plank Jacks', muscleGroup: 'core', sets, reps: '30s', weightKg: 0, restSeconds: 20 },
      { id: 'g_12', name: 'Shadowbox Power Combos', muscleGroup: 'shoulders', sets, reps: '45s', weightKg: 0, restSeconds: 25 },
    ],
    core: [
      { id: 'g_13', name: 'Hollow Body Rock', muscleGroup: 'core', sets, reps: '30s', weightKg: 0, restSeconds: 25 },
      { id: 'g_14', name: 'Side Plank Hip Lifts', muscleGroup: 'core', sets, reps: '12', weightKg: 0, restSeconds: 25 },
      { id: 'g_15', name: 'Slow Dead Bugs', muscleGroup: 'core', sets, reps: '14', weightKg: 0, restSeconds: 25 },
      { id: 'g_16', name: 'Single-Leg Glute Bridge', muscleGroup: 'legs', sets, reps: '12', weightKg: 0, restSeconds: 30 },
    ],
    cardio: [
      { id: 'g_17', name: 'Zone 2 Warmup Pace', muscleGroup: 'cardio', sets: 1, reps: '5m', weightKg: 0, restSeconds: 20 },
      { id: 'g_18', name: 'Threshold Stride Intervals', muscleGroup: 'cardio', sets, reps: '3m', weightKg: 0, restSeconds: 45 },
      { id: 'g_19', name: 'Aerobic Cadence Finish', muscleGroup: 'cardio', sets: 1, reps: '4m', weightKg: 0, restSeconds: 15 },
    ],
    mobility: [
      { id: 'g_20', name: "World's Greatest Stretch", muscleGroup: 'mobility', sets, reps: '8', weightKg: 0, restSeconds: 20 },
      { id: 'g_21', name: '90/90 Hip Transitions', muscleGroup: 'mobility', sets, reps: '10', weightKg: 0, restSeconds: 20 },
      { id: 'g_22', name: 'Thoracic Spine Rotations', muscleGroup: 'mobility', sets, reps: '10', weightKg: 0, restSeconds: 20 },
      { id: 'g_23', name: 'Deep Squat Pry', muscleGroup: 'mobility', sets, reps: '40s', weightKg: 0, restSeconds: 20 },
    ],
  };

  const exercises = bank[focus];
  const category: WorkoutCategory = focus === 'fat_loss' ? 'hiit' : focus;
  const kcalPerMin = category === 'hiit' || category === 'cardio' ? 11.2 : category === 'strength' ? 8.5 : 6.0;

  return {
    template: {
      title: `AI ${equipmentLabel} ${focus === 'fat_loss' ? 'Fat Burn' : category.toUpperCase()} (${durationMinutes}m)`,
      subtitle: customNotes?.trim()
        ? `Customized for "${customNotes.trim()}"`
        : `${durationMinutes}-minute ${equipmentLabel.toLowerCase()} session optimized for ${focus.replace('_', ' ')}`,
      category,
      difficulty: durationMinutes === 15 ? 'beginner' : durationMinutes === 25 ? 'intermediate' : 'advanced',
      estimatedMinutes: durationMinutes,
      estimatedCalories: Math.round(durationMinutes * kcalPerMin),
      targetMuscles:
        category === 'strength'
          ? ['Full Body', 'Strength']
          : category === 'mobility'
          ? ['Hips', 'Spine', 'Shoulders']
          : ['Cardio', 'Core', 'Conditioning'],
      exercises,
      isCustom: true,
    },
    rationale: `Generated ${exercises.length} exercises (${sets} sets each) calibrated for ${durationMinutes} min with ${equipmentLabel.toLowerCase()}.`,
  };
}

export async function generateAiWorkoutRoutine(
  req: WorkoutGenerationRequest,
  state: HabitPulseState,
  referenceDate: string = toDateISO()
): Promise<{
  template: Omit<WorkoutTemplate, 'id'>;
  rationale: string;
  source: 'gemini_ai' | 'local_ai';
}> {
  const apiKey = getConfiguredApiKey(state.profile);
  if (apiKey) {
    const context = buildBiometricContextSummary(state, referenceDate);
    const systemInstruction =
      `You are Pulse AI, an elite strength & conditioning coach. Generate a safe, effective Android-tracked workout routine as strict JSON with keys: ` +
      `"title" (string), "subtitle" (string), "category" ("strength"|"hiit"|"cardio"|"mobility"|"core"), ` +
      `"difficulty" ("beginner"|"intermediate"|"advanced"), "estimatedMinutes" (number), "estimatedCalories" (number), ` +
      `"targetMuscles" (string[]), "rationale" (string), and "exercises" (array of { "name", "muscleGroup": "chest"|"back"|"legs"|"shoulders"|"core"|"cardio"|"full_body"|"mobility", "sets": number, "reps": string, "weightKg": number, "restSeconds": number }).`;

    const parsed = await callGeminiJson<{
      rationale?: string;
      title?: string;
      subtitle?: string;
      category?: WorkoutCategory;
      difficulty?: WorkoutDifficulty;
      estimatedMinutes?: number;
      estimatedCalories?: number;
      targetMuscles?: string[];
      exercises?: ExerciseTemplate[];
    }>(
      apiKey,
      systemInstruction,
      [
        {
          role: 'user',
          parts: [
            {
              text: `${context}\n\nCreate a ${req.durationMinutes}-minute ${req.focus.replace(
                '_',
                ' '
              )} workout using ${req.equipment}. Notes: ${req.customNotes || 'none'}.`,
            },
          ],
        },
      ],
      0.6
    );

    const sanitized = sanitizeWorkoutDraft(parsed ?? undefined);
    if (sanitized) {
      return {
        template: sanitized,
        rationale:
          parsed?.rationale ||
          `AI-designed ${sanitized.estimatedMinutes}-minute ${sanitized.category} session.`,
        source: 'gemini_ai',
      };
    }
  }

  const local = synthesizeLocalWorkout(req);
  return {
    ...local,
    source: 'local_ai',
  };
}

export async function generateSmartCoachInsights(
  state: HabitPulseState,
  referenceDate: string = toDateISO()
): Promise<{ insights: CoachInsight[]; source: 'gemini_ai' | 'local_ai' }> {
  const localInsights = generateCoachInsights(state, referenceDate);
  const apiKey = getConfiguredApiKey(state.profile);
  if (!apiKey) {
    return { insights: localInsights, source: 'local_ai' };
  }

  const context = buildBiometricContextSummary(state, referenceDate);
  const systemInstruction =
    `You are Pulse AI analyzing a user's 14-day habit & fitness logs. Return strict JSON: { "insights": [ { "title": string, "summary": string, "rationale": string, "severity": "positive"|"info"|"warning", "category": "streak"|"recovery"|"hydration"|"schedule"|"workout", "actionType": "none"|"add_habit"|"start_workout", "actionLabel": string?, "workoutTemplateId": string?, "habit": { "title", "description", "category", "timeOfDay", "targetType": "binary"|"count", "targetValue": number, "stepAmount": number, "unit": string, "reminderTime": "HH:MM", "reminderEnabled": boolean }? } ] }. Provide 3 concise, data-anchored insights.`;

  const parsed = await callGeminiJson<{
    insights?: {
      title?: string;
      summary?: string;
      rationale?: string;
      severity?: CoachInsight['severity'];
      category?: CoachInsight['category'];
      actionType?: 'none' | 'add_habit' | 'start_workout';
      actionLabel?: string;
      workoutTemplateId?: string;
      habit?: Partial<Habit>;
    }[];
  }>(
    apiKey,
    systemInstruction,
    [{ role: 'user', parts: [{ text: `${context}\n\nRun a deep biometric audit.` }] }],
    0.45
  );

  if (!parsed?.insights || !Array.isArray(parsed.insights) || parsed.insights.length === 0) {
    return { insights: localInsights, source: 'local_ai' };
  }

  const formatted: CoachInsight[] = parsed.insights
    .filter((i) => i.title && i.summary && i.rationale)
    .slice(0, 4)
    .map((item, idx) => {
      let action: CoachActionPayload | undefined;
      if (item.actionType === 'add_habit') {
        const habit = sanitizeHabitDraft(item.habit);
        if (habit) {
          action = {
            type: 'add_habit',
            label: item.actionLabel || `Add ${habit.title}`,
            habit,
          };
        }
      } else if (
        item.actionType === 'start_workout' &&
        item.workoutTemplateId &&
        state.workoutTemplates.some((t) => t.id === item.workoutTemplateId)
      ) {
        action = {
          type: 'start_workout',
          label: item.actionLabel || 'Launch Workout',
          workoutTemplateId: item.workoutTemplateId,
        };
      }

      return {
        id: `ai_ins_${Date.now()}_${idx}`,
        title: String(item.title),
        summary: String(item.summary),
        rationale: String(item.rationale),
        severity:
          item.severity === 'warning' || item.severity === 'positive'
            ? item.severity
            : 'info',
        category: item.category || 'streak',
        action,
      };
    });

  if (formatted.length === 0) {
    return { insights: localInsights, source: 'local_ai' };
  }
  return { insights: formatted, source: 'gemini_ai' };
}

function buildLocalCoachReply(
  prompt: string,
  state: HabitPulseState,
  referenceDate: string
): Omit<CoachMessage, 'id' | 'timestamp'> {
  const q = prompt.toLowerCase();
  const pulse = calculatePulseScore(state, referenceDate);
  const activeHabits = state.habits.filter((h) => !h.archived);
  const last7 = getRecentDateRange(7, referenceDate);

  const avg7Completion = Math.round(
    (last7.reduce(
      (sum, d) => sum + getDayCompletionSummary(activeHabits, state.habitLogs, d).ratio,
      0
    ) /
      7) *
      100
  );

  const workouts7 = state.workoutSessions.filter((s) => last7.includes(s.dateISO));
  const totalKcal7 = workouts7.reduce((s, w) => s + w.caloriesBurned, 0);

  let weakest: { title: string; pct: number } | null = null;
  let strongest: { title: string; streak: number } | null = null;

  for (const h of activeHabits) {
    let scheduled = 0;
    let done = 0;
    for (const d of last7) {
      if (h.frequencyDays.includes(getWeekdayIndex(d))) {
        scheduled++;
        if ((state.habitLogs[d]?.[h.id] ?? 0) >= h.targetValue) done++;
      }
    }
    const pct = scheduled > 0 ? Math.round((done / scheduled) * 100) : 100;
    if (!weakest || pct < weakest.pct) {
      weakest = { title: h.title, pct };
    }
    const st = calculateHabitStreak(h, state.habitLogs, referenceDate);
    if (!strongest || st.current > strongest.streak) {
      strongest = { title: h.title, streak: st.current };
    }
  }

  if (
    q.includes('build') ||
    q.includes('create') ||
    q.includes('generate') ||
    q.includes('dumbbell') ||
    q.includes('bodyweight')
  ) {
    const duration: 15 | 25 | 40 = q.includes('15') || q.includes('quick') ? 15 : q.includes('40') ? 40 : 25;
    const equipment = q.includes('dumbbell')
      ? 'dumbbells'
      : q.includes('gym')
      ? 'full_gym'
      : 'bodyweight';
    const focus: WorkoutGenerationRequest['focus'] = q.includes('strength') || q.includes('muscle')
      ? 'strength'
      : q.includes('core') || q.includes('abs')
      ? 'core'
      : q.includes('mobility') || q.includes('stretch') || q.includes('recovery')
      ? 'mobility'
      : 'fat_loss';

    const generated = synthesizeLocalWorkout({
      focus,
      durationMinutes: duration,
      equipment,
      customNotes: prompt,
    });

    return {
      role: 'assistant',
      source: 'local_ai',
      text:
        `Built a custom **${generated.template.title}** (~${generated.template.estimatedCalories} kcal):\n` +
        generated.template.exercises
          .map((e) => `• ${e.name}: ${e.sets} × ${e.reps}`)
          .join('\n'),
      action: {
        type: 'create_workout',
        label: 'Save & Start Workout',
        workout: generated.template,
      },
    };
  }

  if (q.includes('week') || q.includes('audit') || q.includes('analyze') || q.includes('progress')) {
    return {
      role: 'assistant',
      source: 'local_ai',
      text:
        `7-Day Biometric Audit:\n` +
        `• Habit Consistency: ${avg7Completion}% across ${activeHabits.length} active habits\n` +
        `• Training Volume: ${workouts7.length}/${state.profile.weeklyWorkoutGoal} sessions (${totalKcal7} kcal burned)\n` +
        `• Today's Pulse Score: ${pulse.pulseScore}/100\n` +
        (strongest ? `• Anchor Streak: "${strongest.title}" (${strongest.streak} days)\n` : '') +
        (weakest
          ? `• Biggest Opportunity: "${weakest.title}" is at ${weakest.pct}% this week. Try pairing it directly after an existing morning anchor.`
          : ''),
    };
  }

  if (q.includes('streak') || q.includes('break') || q.includes('miss') || q.includes('weekend') || q.includes('sleep')) {
    const focusHabit = weakest?.title ?? 'your evening routine';
    return {
      role: 'assistant',
      source: 'local_ai',
      text:
        `Looking at your 14-day logs, "${focusHabit}" has the lowest completion rate (${weakest?.pct ?? 60}%). ` +
        `Streaks usually break when a habit depends on willpower late at night instead of a fixed trigger.\n\n` +
        `Fix: Shrink the threshold on tough days (e.g., 5 minutes instead of 20) and anchor it right after dinner or brushing your teeth.`,
      action: activeHabits.some((h) => h.title === '2-Min Evening Reset')
        ? undefined
        : {
            type: 'add_habit',
            label: 'Add 2-Min Evening Reset',
            habit: {
              title: '2-Min Evening Reset',
              description: 'Micro-habit fallback to keep consistency alive on busy nights',
              category: 'mindfulness',
              timeOfDay: 'evening',
              targetType: 'binary',
              targetValue: 1,
              stepAmount: 1,
              unit: 'done',
              frequencyDays: [0, 1, 2, 3, 4, 5, 6],
              reminderTime: '21:30',
              reminderEnabled: true,
            },
          },
    };
  }

  if (
    q.includes('workout') ||
    q.includes('train') ||
    q.includes('fat') ||
    q.includes('muscle') ||
    q.includes('recovery') ||
    q.includes('tired') ||
    q.includes('suggest')
  ) {
    const wantRecovery = q.includes('recovery') || q.includes('tired') || q.includes('sore');
    const tpl = wantRecovery
      ? state.workoutTemplates.find((t) => t.category === 'mobility') ??
        state.workoutTemplates[0]
      : pickRecommendedWorkout(state, referenceDate).template;

    if (tpl) {
      return {
        role: 'assistant',
        source: 'local_ai',
        text:
          `Based on your ${state.profile.goal.replace('_', ' ')} goal and ${workouts7.length} workouts this week, ` +
          `I recommend **${tpl.title}** (${tpl.estimatedMinutes} min, ~${tpl.estimatedCalories} kcal).\n\n` +
          `${tpl.subtitle}. Target areas: ${tpl.targetMuscles.join(', ')}.`,
        action: {
          type: 'start_workout',
          label: `Start ${tpl.title}`,
          workoutTemplateId: tpl.id,
        },
      };
    }
  }

  if (q.includes('water') || q.includes('hydrat')) {
    const metrics = getMetricsForDate(state.dailyMetrics, referenceDate);
    const remainingWater = Math.max(0, state.profile.dailyWaterGoalMl - metrics.waterMl);
    return {
      role: 'assistant',
      source: 'local_ai',
      text:
        `Today's recovery signals:\n` +
        `• Hydration: ${metrics.waterMl} / ${state.profile.dailyWaterGoalMl} ml (${remainingWater} ml remaining)\n` +
        `• Sleep logged: ${metrics.sleepHours.toFixed(1)}h vs ${state.profile.sleepGoalHours}h target\n\n` +
        `Aim to finish 75% of your water goal before 4 PM so evening hydration doesn't fragment your deep sleep.`,
    };
  }

  const { template } = pickRecommendedWorkout(state, referenceDate);
  return {
    role: 'assistant',
    source: 'local_ai',
    text:
      `Your Pulse Score right now is ${pulse.pulseScore}/100 with ${avg7Completion}% weekly habit consistency.\n\n` +
      `Highest-leverage next moves:\n` +
      `1. Complete remaining habits today (${Math.round(pulse.habitRatio * 100)}% done).\n` +
      `2. Log +250ml water (at ${pulse.todayWaterMl}ml / ${state.profile.dailyWaterGoalMl}ml).\n` +
      (template ? `3. Knock out ${template.title} (${template.estimatedMinutes}m).` : ''),
    action: template
      ? {
          type: 'start_workout',
          label: `Launch ${template.title}`,
          workoutTemplateId: template.id,
        }
      : undefined,
  };
}

export async function respondToCoachPrompt(
  prompt: string,
  state: HabitPulseState,
  referenceDate: string = toDateISO()
): Promise<CoachMessage> {
  const apiKey = getConfiguredApiKey(state.profile);
  const timestamp = new Date().toISOString();
  const id = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  if (apiKey) {
    const context = buildBiometricContextSummary(state, referenceDate);
    const systemInstruction =
      `You are Pulse AI, an intelligent, concise fitness & habit coach in the HabitPulse Android app. ` +
      `User live telemetry -> ${context}\n\n` +
      `Respond ONLY with valid JSON matching: ` +
      `{ "reply": string (under 140 words, bulleted when helpful), ` +
      `"actionType": "none" | "add_habit" | "start_workout" | "create_workout", ` +
      `"actionLabel": string?, ` +
      `"workoutTemplateId": string? (when start_workout), ` +
      `"habit": { "title": string, "description": string, "category": "fitness"|"nutrition"|"mindfulness"|"sleep"|"productivity", "timeOfDay": "morning"|"afternoon"|"evening"|"anytime", "targetType": "binary"|"count", "targetValue": number, "stepAmount": number, "unit": string, "reminderTime": "HH:MM", "reminderEnabled": boolean }? (when add_habit), ` +
      `"workout": { "title": string, "subtitle": string, "category": "strength"|"hiit"|"cardio"|"mobility"|"core", "difficulty": "beginner"|"intermediate"|"advanced", "estimatedMinutes": number, "estimatedCalories": number, "targetMuscles": string[], "exercises": [{ "name": string, "muscleGroup": "chest"|"back"|"legs"|"shoulders"|"core"|"cardio"|"full_body"|"mobility", "sets": number, "reps": string, "weightKg": number, "restSeconds": number }] }? (when create_workout) }.`;

    const historyContents = state.coachMessages
      .slice(-8)
      .map((m) => ({
        role: (m.role === 'user' ? 'user' : 'model') as 'user' | 'model',
        parts: [{ text: m.text }],
      }));

    historyContents.push({
      role: 'user',
      parts: [{ text: prompt }],
    });

    const parsed = await callGeminiJson<{
      reply?: string;
      actionType?: 'none' | 'add_habit' | 'start_workout' | 'create_workout';
      actionLabel?: string;
      workoutTemplateId?: string;
      habit?: Partial<Habit>;
      workout?: Partial<WorkoutTemplate>;
    }>(apiKey, systemInstruction, historyContents, 0.55);

    if (parsed?.reply?.trim()) {
      let action: CoachActionPayload | undefined;

      if (parsed.actionType === 'add_habit') {
        const habit = sanitizeHabitDraft(parsed.habit);
        if (habit) {
          action = {
            type: 'add_habit',
            label: parsed.actionLabel || `Add ${habit.title}`,
            habit,
          };
        }
      } else if (parsed.actionType === 'create_workout') {
        const workout = sanitizeWorkoutDraft(parsed.workout);
        if (workout) {
          action = {
            type: 'create_workout',
            label: parsed.actionLabel || `Save & Start ${workout.title}`,
            workout,
          };
        }
      } else if (
        parsed.actionType === 'start_workout' &&
        parsed.workoutTemplateId &&
        state.workoutTemplates.some((t) => t.id === parsed.workoutTemplateId)
      ) {
        action = {
          type: 'start_workout',
          label: parsed.actionLabel || 'Start Workout',
          workoutTemplateId: parsed.workoutTemplateId,
        };
      }

      return {
        id,
        role: 'assistant',
        text: parsed.reply.trim(),
        timestamp,
        action,
        source: 'gemini_ai',
      };
    }
  }

  const localReply = buildLocalCoachReply(prompt, state, referenceDate);
  return {
    id,
    timestamp,
    ...localReply,
  };
}
