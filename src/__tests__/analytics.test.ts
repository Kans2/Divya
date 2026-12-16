import {
  buildDailyChartSeries,
  buildHeatmapMatrix,
  calculateHabitStreak,
  calculatePulseScore,
  evaluateAchievements,
  getDayCompletionSummary,
} from '../services/analytics';
import { buildEmptyState, buildSeedState } from '../storage/seedData';
import { addDays } from '../utils/date';

describe('HabitPulse Analytics Engine', () => {
  const refDate = '2026-12-16';

  it('computes current and best streak while preserving yesterday streak when today is pending', () => {
    const state = buildEmptyState();
    const createdAt = addDays(refDate, -10);
    state.habits = [
      {
        id: 'h1',
        title: 'Morning Mobility',
        category: 'fitness',
        timeOfDay: 'morning',
        targetType: 'binary',
        targetValue: 1,
        stepAmount: 1,
        unit: 'done',
        frequencyDays: [0, 1, 2, 3, 4, 5, 6],
        reminderEnabled: false,
        createdAt,
      },
    ];

    state.habitLogs = {
      [addDays(refDate, -3)]: { h1: 1 },
      [addDays(refDate, -2)]: { h1: 1 },
      [addDays(refDate, -1)]: { h1: 1 },
      // today is pending (not logged yet)
    };

    const streakBeforeToday = calculateHabitStreak(
      state.habits[0],
      state.habitLogs,
      refDate
    );
    expect(streakBeforeToday.current).toBe(3);
    expect(streakBeforeToday.best).toBe(3);

    // Completing today extends streak to 4
    state.habitLogs[refDate] = { h1: 1 };
    const streakAfterToday = calculateHabitStreak(
      state.habits[0],
      state.habitLogs,
      refDate
    );
    expect(streakAfterToday.current).toBe(4);
    expect(streakAfterToday.totalCompletions).toBe(4);
  });

  it('calculates weighted Pulse Score and partial quantitative habit ratio', () => {
    const state = buildSeedState(refDate);
    const summary = getDayCompletionSummary(state.habits, state.habitLogs, refDate);
    expect(summary.scheduled).toBeGreaterThanOrEqual(5);
    expect(summary.percent).toBeGreaterThan(0);
    expect(summary.percent).toBeLessThanOrEqual(100);

    const pulse = calculatePulseScore(state, refDate);
    expect(pulse.pulseScore).toBeGreaterThan(20);
    expect(pulse.pulseScore).toBeLessThanOrEqual(100);
  });

  it('builds 12-week heatmap matrix and chart series accurately', () => {
    const state = buildSeedState(refDate);
    const matrix = buildHeatmapMatrix(state.habits, state.habitLogs, 12, refDate);
    expect(matrix).toHaveLength(12);
    expect(matrix[0]).toHaveLength(7);

    const series = buildDailyChartSeries(state, 7, refDate);
    expect(series).toHaveLength(7);
    expect(series[6].dateISO).toBe(refDate);
  });

  it('unlocks achievements dynamically from seed history', () => {
    const state = buildSeedState(refDate);
    const achievements = evaluateAchievements(state, refDate);
    const firstPulse = achievements.find((a) => a.id === 'first_pulse');
    const flame = achievements.find((a) => a.id === 'week_flame');
    expect(firstPulse?.unlocked).toBe(true);
    expect(flame?.unlocked).toBe(true);
  });
});
