import { Colors } from '../theme/tokens';
import {
  Achievement,
  DailyMetrics,
  Habit,
  HabitLogMap,
  HabitPulseState,
} from '../types/models';
import {
  addDays,
  getRecentDateRange,
  getWeekdayIndex,
  getWeekdayShort,
  parseDateISO,
  toDateISO,
} from '../utils/date';

export interface StreakStats {
  current: number;
  best: number;
  totalCompletions: number;
}

export interface DayCompletionSummary {
  scheduled: number;
  completed: number;
  ratio: number;
  percent: number;
}

export interface PulseScoreBreakdown {
  pulseScore: number;
  habitRatio: number;
  moveRatio: number;
  hydrationRatio: number;
  sleepRatio: number;
  todayCalories: number;
  todayWorkoutMinutes: number;
  todaySteps: number;
  todayWaterMl: number;
}

export interface HeatmapCell {
  dateISO: string;
  ratio: number;
  completed: number;
  scheduled: number;
  isFuture: boolean;
}

export interface DailySeriesPoint {
  dateISO: string;
  label: string;
  habitPercent: number;
  calories: number;
  workoutMinutes: number;
  steps: number;
  waterMl: number;
}

export function isHabitScheduledOn(habit: Habit, dateISO: string): boolean {
  if (habit.archived) return false;
  if (dateISO < habit.createdAt) return false;
  const weekday = getWeekdayIndex(dateISO);
  return habit.frequencyDays.includes(weekday);
}

export function getHabitProgress(
  habit: Habit,
  habitLogs: HabitLogMap,
  dateISO: string
): number {
  return habitLogs[dateISO]?.[habit.id] ?? 0;
}

export function isHabitCompleted(
  habit: Habit,
  habitLogs: HabitLogMap,
  dateISO: string
): boolean {
  return getHabitProgress(habit, habitLogs, dateISO) >= habit.targetValue;
}

export function calculateHabitStreak(
  habit: Habit,
  habitLogs: HabitLogMap,
  referenceDate: string = toDateISO()
): StreakStats {
  let totalCompletions = 0;
  let best = 0;
  let running = 0;

  // Determine earliest relevant date from createdAt or existing log keys
  const logDates = Object.keys(habitLogs).sort();
  const earliest =
    logDates.length > 0 && logDates[0] < habit.createdAt
      ? logDates[0]
      : habit.createdAt;

  // Walk forward from earliest to referenceDate for best streak & total completions
  let cursor = earliest;
  let guard = 0;
  while (cursor <= referenceDate && guard < 730) {
    guard++;
    const scheduled = habit.frequencyDays.includes(getWeekdayIndex(cursor));
    const completed = isHabitCompleted(habit, habitLogs, cursor);
    if (completed) {
      totalCompletions++;
      running++;
      if (running > best) best = running;
    } else if (scheduled && cursor < referenceDate) {
      running = 0;
    }
    cursor = addDays(cursor, 1);
  }

  // Walk backward from referenceDate for active streak
  let current = 0;
  let backCursor = referenceDate;
  for (let i = 0; i < 365; i++) {
    if (backCursor < earliest) break;
    const scheduled = habit.frequencyDays.includes(getWeekdayIndex(backCursor));
    const completed = isHabitCompleted(habit, habitLogs, backCursor);

    if (completed) {
      current++;
    } else if (scheduled) {
      // Allow today to still be pending without wiping yesterday's active streak
      if (backCursor !== referenceDate) {
        break;
      }
    }
    backCursor = addDays(backCursor, -1);
  }

  return {
    current,
    best: Math.max(best, current),
    totalCompletions,
  };
}

export function getDayCompletionSummary(
  habits: Habit[],
  habitLogs: HabitLogMap,
  dateISO: string
): DayCompletionSummary {
  const active = habits.filter((h) => isHabitScheduledOn(h, dateISO));
  if (active.length === 0) {
    return { scheduled: 0, completed: 0, ratio: 0, percent: 0 };
  }

  let completed = 0;
  let partialSum = 0;

  for (const h of active) {
    const progress = getHabitProgress(h, habitLogs, dateISO);
    const itemRatio = Math.min(1, Math.max(0, progress / Math.max(1, h.targetValue)));
    partialSum += itemRatio;
    if (progress >= h.targetValue) {
      completed++;
    }
  }

  const ratio = partialSum / active.length;
  return {
    scheduled: active.length,
    completed,
    ratio,
    percent: Math.round(ratio * 100),
  };
}

export function getMetricsForDate(
  dailyMetrics: Record<string, DailyMetrics>,
  dateISO: string
): DailyMetrics {
  return (
    dailyMetrics[dateISO] ?? {
      dateISO,
      waterMl: 0,
      steps: 0,
      sleepHours: 7.0,
    }
  );
}

export function calculatePulseScore(
  state: HabitPulseState,
  dateISO: string = toDateISO()
): PulseScoreBreakdown {
  const { profile, habits, habitLogs, dailyMetrics, workoutSessions } = state;
  const daySummary = getDayCompletionSummary(habits, habitLogs, dateISO);
  const metrics = getMetricsForDate(dailyMetrics, dateISO);

  const todaySessions = workoutSessions.filter((s) => s.dateISO === dateISO);
  const workoutCalories = todaySessions.reduce((sum, s) => sum + s.caloriesBurned, 0);
  const todayWorkoutMinutes = Math.round(
    todaySessions.reduce((sum, s) => sum + s.durationSeconds, 0) / 60
  );

  // Combine logged workouts + step-derived NEAT calories
  const stepCalories = Math.round(metrics.steps * 0.032);
  const todayCalories = workoutCalories + stepCalories;

  const habitRatio = daySummary.ratio;
  const moveRatio = Math.min(1, todayCalories / Math.max(100, profile.dailyCalorieGoal));
  const hydrationRatio = Math.min(
    1,
    metrics.waterMl / Math.max(500, profile.dailyWaterGoalMl)
  );
  const sleepRatio = Math.min(
    1,
    metrics.sleepHours / Math.max(4, profile.sleepGoalHours)
  );

  const weighted =
    habitRatio * 0.45 +
    moveRatio * 0.3 +
    hydrationRatio * 0.15 +
    sleepRatio * 0.1;

  return {
    pulseScore: Math.round(weighted * 100),
    habitRatio,
    moveRatio,
    hydrationRatio,
    sleepRatio,
    todayCalories,
    todayWorkoutMinutes,
    todaySteps: metrics.steps,
    todayWaterMl: metrics.waterMl,
  };
}

export function buildHeatmapMatrix(
  habits: Habit[],
  habitLogs: HabitLogMap,
  weeks: number = 12,
  endDateISO: string = toDateISO()
): HeatmapCell[][] {
  const endWeekday = getWeekdayIndex(endDateISO); // 0..6
  const endOfGridWeek = addDays(endDateISO, 6 - endWeekday);
  const totalDays = weeks * 7;
  const startDate = addDays(endOfGridWeek, -(totalDays - 1));

  const columns: HeatmapCell[][] = [];
  let cursor = startDate;

  for (let w = 0; w < weeks; w++) {
    const weekCol: HeatmapCell[] = [];
    for (let d = 0; d < 7; d++) {
      const isFuture = cursor > endDateISO;
      if (isFuture) {
        weekCol.push({
          dateISO: cursor,
          ratio: 0,
          completed: 0,
          scheduled: 0,
          isFuture: true,
        });
      } else {
        const summary = getDayCompletionSummary(habits, habitLogs, cursor);
        weekCol.push({
          dateISO: cursor,
          ratio: summary.ratio,
          completed: summary.completed,
          scheduled: summary.scheduled,
          isFuture: false,
        });
      }
      cursor = addDays(cursor, 1);
    }
    columns.push(weekCol);
  }

  return columns;
}

export function buildDailyChartSeries(
  state: HabitPulseState,
  days: number = 7,
  endDateISO: string = toDateISO()
): DailySeriesPoint[] {
  const dates = getRecentDateRange(days, endDateISO);
  return dates.map((dateISO) => {
    const summary = getDayCompletionSummary(state.habits, state.habitLogs, dateISO);
    const metrics = getMetricsForDate(state.dailyMetrics, dateISO);
    const sessions = state.workoutSessions.filter((s) => s.dateISO === dateISO);
    const workoutCalories = sessions.reduce((acc, s) => acc + s.caloriesBurned, 0);
    const workoutMinutes = Math.round(
      sessions.reduce((acc, s) => acc + s.durationSeconds, 0) / 60
    );
    const dayIdx = getWeekdayIndex(dateISO);
    const parsed = parseDateISO(dateISO);
    const label =
      days <= 7
        ? getWeekdayShort(dayIdx)
        : `${parsed.getMonth() + 1}/${parsed.getDate()}`;

    return {
      dateISO,
      label,
      habitPercent: summary.percent,
      calories: workoutCalories + Math.round(metrics.steps * 0.032),
      workoutMinutes,
      steps: metrics.steps,
      waterMl: metrics.waterMl,
    };
  });
}

export function evaluateAchievements(
  state: HabitPulseState,
  referenceDate: string = toDateISO()
): Achievement[] {
  const activeHabits = state.habits.filter((h) => !h.archived);

  let bestStreak = 0;
  let totalCompletions = 0;
  for (const h of activeHabits) {
    const streak = calculateHabitStreak(h, state.habitLogs, referenceDate);
    if (streak.best > bestStreak) bestStreak = streak.best;
    totalCompletions += streak.totalCompletions;
  }

  const last7 = getRecentDateRange(7, referenceDate);
  const workoutsLast7 = state.workoutSessions.filter((s) =>
    last7.includes(s.dateISO)
  ).length;

  const hydrationGoalDays = Object.values(state.dailyMetrics).filter(
    (m) => m.waterMl >= state.profile.dailyWaterGoalMl
  ).length;

  const totalCalories = state.workoutSessions.reduce(
    (sum, s) => sum + s.caloriesBurned,
    0
  );

  return [
    {
      id: 'first_pulse',
      title: 'First Pulse',
      description: 'Complete your first daily habit check-in',
      icon: 'Zap',
      accent: Colors.pulseEmerald,
      unlocked: totalCompletions >= 1,
      progress: Math.min(1, totalCompletions),
      progressLabel: `${Math.min(1, totalCompletions)}/1`,
    },
    {
      id: 'week_flame',
      title: '7-Day Flame',
      description: 'Hold a 7-day consistency streak on any habit',
      icon: 'Flame',
      accent: Colors.solarAmber,
      unlocked: bestStreak >= 7,
      progress: Math.min(1, bestStreak / 7),
      progressLabel: `${Math.min(7, bestStreak)}/7d`,
    },
    {
      id: 'iron_week',
      title: 'Iron Week',
      description: `Complete ${state.profile.weeklyWorkoutGoal} workouts in a 7-day window`,
      icon: 'Dumbbell',
      accent: Colors.electricCoral,
      unlocked: workoutsLast7 >= state.profile.weeklyWorkoutGoal,
      progress: Math.min(
        1,
        workoutsLast7 / Math.max(1, state.profile.weeklyWorkoutGoal)
      ),
      progressLabel: `${workoutsLast7}/${state.profile.weeklyWorkoutGoal}`,
    },
    {
      id: 'hydration_hero',
      title: 'Hydration Hero',
      description: 'Hit your daily water target on 5 different days',
      icon: 'Droplets',
      accent: Colors.kineticCyanBright,
      unlocked: hydrationGoalDays >= 5,
      progress: Math.min(1, hydrationGoalDays / 5),
      progressLabel: `${Math.min(5, hydrationGoalDays)}/5d`,
    },
    {
      id: 'century_club',
      title: 'Half-Century Club',
      description: 'Log 50+ total habit completions across all routines',
      icon: 'Award',
      accent: Colors.violetPulse,
      unlocked: totalCompletions >= 50,
      progress: Math.min(1, totalCompletions / 50),
      progressLabel: `${Math.min(50, totalCompletions)}/50`,
    },
    {
      id: 'caloric_torch',
      title: 'Caloric Torch',
      description: 'Burn 1,000+ kcal across logged training sessions',
      icon: 'TrendingUp',
      accent: Colors.solarAmber,
      unlocked: totalCalories >= 1000,
      progress: Math.min(1, totalCalories / 1000),
      progressLabel: `${Math.min(1000, totalCalories)}/1000`,
    },
  ];
}
