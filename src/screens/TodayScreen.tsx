import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  Droplets,
  Footprints,
  Moon,
  Play,
  Plus,
  Sparkles,
} from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PulseCard } from '../components/common/PulseCard';
import { TriplePulseRings } from '../components/common/ProgressRing';
import { HabitDetailModal } from '../components/habits/HabitDetailModal';
import { HabitFormModal } from '../components/habits/HabitFormModal';
import { HabitRow } from '../components/habits/HabitRow';
import { useApp } from '../context/AppContext';
import { generateDailyBriefing } from '../services/aiCoach';
import {
  calculateHabitStreak,
  calculatePulseScore,
  getDayCompletionSummary,
  getHabitProgress,
  getMetricsForDate,
  isHabitCompleted,
  isHabitScheduledOn,
} from '../services/analytics';
import { Colors, Radii, Spacing } from '../theme/tokens';
import { Habit } from '../types/models';
import { formatDisplayDate, getGreeting } from '../utils/date';

type TodayFilter = 'all' | 'morning' | 'afternoon' | 'evening' | 'pending';

const FILTERS: { key: TodayFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'morning', label: 'Morning' },
  { key: 'afternoon', label: 'Afternoon' },
  { key: 'evening', label: 'Evening' },
];

export const TodayScreen: React.FC = () => {
  const {
    state,
    todayISO,
    toggleHabit,
    incrementHabit,
    addHabit,
    updateHabit,
    deleteHabit,
    logWater,
    logSteps,
    updateDailyMetrics,
    startWorkout,
  } = useApp();

  const [filter, setFilter] = useState<TodayFilter>('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [detailHabit, setDetailHabit] = useState<Habit | null>(null);

  const pulse = useMemo(
    () => calculatePulseScore(state, todayISO),
    [state, todayISO]
  );
  const daySummary = useMemo(
    () => getDayCompletionSummary(state.habits, state.habitLogs, todayISO),
    [state.habits, state.habitLogs, todayISO]
  );
  const metrics = useMemo(
    () => getMetricsForDate(state.dailyMetrics, todayISO),
    [state.dailyMetrics, todayISO]
  );
  const briefing = useMemo(
    () => generateDailyBriefing(state, todayISO),
    [state, todayISO]
  );

  const scheduledToday = useMemo(
    () => state.habits.filter((h) => isHabitScheduledOn(h, todayISO)),
    [state.habits, todayISO]
  );

  const visibleHabits = useMemo(() => {
    return scheduledToday.filter((h) => {
      if (filter === 'pending') {
        return !isHabitCompleted(h, state.habitLogs, todayISO);
      }
      if (filter === 'morning' || filter === 'afternoon' || filter === 'evening') {
        return h.timeOfDay === filter || h.timeOfDay === 'anytime';
      }
      return true;
    });
  }, [scheduledToday, filter, state.habitLogs, todayISO]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topHeader}>
          <View>
            <Text style={styles.dateText}>{formatDisplayDate(todayISO)}</Text>
            <Text style={styles.greeting}>
              {getGreeting()}, {state.profile.name}
            </Text>
          </View>
          <Pressable
            onPress={() => {
              setEditingHabit(null);
              setFormOpen(true);
            }}
            style={styles.addBtn}
            accessibilityLabel="Add Habit"
          >
            <Plus size={20} color={Colors.bgCanvas} strokeWidth={2.8} />
          </Pressable>
        </View>

        <PulseCard style={styles.pulseCard}>
          <View style={styles.pulseRow}>
            <TriplePulseRings
              pulseScore={pulse.pulseScore}
              habitRatio={pulse.habitRatio}
              moveRatio={pulse.moveRatio}
              hydrationRatio={pulse.hydrationRatio}
            />
            <View style={styles.ringLegend}>
              <View style={styles.legendBlock}>
                <View style={styles.legendTitleRow}>
                  <View
                    style={[
                      styles.legendDot,
                      { backgroundColor: Colors.pulseEmerald },
                    ]}
                  />
                  <Text style={styles.legendLabel}>Habits</Text>
                </View>
                <Text style={styles.legendValue}>
                  {daySummary.completed}/{daySummary.scheduled} done ({daySummary.percent}%)
                </Text>
              </View>

              <View style={styles.legendBlock}>
                <View style={styles.legendTitleRow}>
                  <View
                    style={[
                      styles.legendDot,
                      { backgroundColor: Colors.electricCoral },
                    ]}
                  />
                  <Text style={styles.legendLabel}>Active Burn</Text>
                </View>
                <Text style={styles.legendValue}>
                  {pulse.todayCalories} / {state.profile.dailyCalorieGoal} kcal
                </Text>
              </View>

              <View style={styles.legendBlock}>
                <View style={styles.legendTitleRow}>
                  <View
                    style={[
                      styles.legendDot,
                      { backgroundColor: Colors.kineticCyanBright },
                    ]}
                  />
                  <Text style={styles.legendLabel}>Hydration</Text>
                </View>
                <Text style={styles.legendValue}>
                  {(metrics.waterMl / 1000).toFixed(2)}L /{' '}
                  {(state.profile.dailyWaterGoalMl / 1000).toFixed(1)}L
                </Text>
              </View>
            </View>
          </View>
        </PulseCard>

        <View style={styles.quickRow}>
          <Pressable
            onPress={() => logWater(250, todayISO)}
            style={styles.quickPill}
            android_ripple={{ color: 'rgba(34,211,238,0.18)' }}
          >
            <Droplets size={15} color={Colors.kineticCyanBright} />
            <Text style={styles.quickText}>+250ml Water</Text>
          </Pressable>

          <Pressable
            onPress={() => logSteps(1000, todayISO)}
            style={styles.quickPill}
            android_ripple={{ color: 'rgba(16,185,129,0.18)' }}
          >
            <Footprints size={15} color={Colors.pulseEmerald} />
            <Text style={styles.quickText}>
              +1k Steps ({(metrics.steps / 1000).toFixed(1)}k)
            </Text>
          </Pressable>

          <Pressable
            onPress={() =>
              updateDailyMetrics(
                {
                  sleepHours:
                    metrics.sleepHours >= 9
                      ? 6.5
                      : Number((metrics.sleepHours + 0.5).toFixed(1)),
                },
                todayISO
              )
            }
            style={styles.quickPill}
            android_ripple={{ color: 'rgba(139,92,246,0.18)' }}
          >
            <Moon size={15} color={Colors.violetPulse} />
            <Text style={styles.quickText}>{metrics.sleepHours.toFixed(1)}h Sleep</Text>
          </Pressable>
        </View>

        <PulseCard
          elevated
          accentColor="rgba(6, 182, 212, 0.35)"
          style={styles.aiCard}
        >
          <View style={styles.aiHeader}>
            <View style={styles.aiBadge}>
              <Sparkles size={13} color={Colors.kineticCyanBright} />
              <Text style={styles.aiBadgeText}>PULSE AI BRIEFING</Text>
            </View>
          </View>
          <Text style={styles.aiHeadline}>{briefing.headline}</Text>
          <Text style={styles.aiBody}>{briefing.body}</Text>

          {briefing.recommendedTemplate ? (
            <View style={styles.recommendedBox}>
              <View style={styles.recInfo}>
                <Text style={styles.recTitle}>
                  Suggested: {briefing.recommendedTemplate.title}
                </Text>
                <Text style={styles.recReason} numberOfLines={2}>
                  {briefing.recommendedReason}
                </Text>
              </View>
              <Pressable
                onPress={() =>
                  startWorkout(briefing.recommendedTemplate!.id)
                }
                style={styles.recStartBtn}
              >
                <Play size={13} color={Colors.bgCanvas} fill={Colors.bgCanvas} />
                <Text style={styles.recStartText}>Go</Text>
              </Pressable>
            </View>
          ) : null}
        </PulseCard>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Today&apos;s Habits</Text>
          <Text style={styles.sectionCount}>
            {daySummary.completed} of {daySummary.scheduled}
          </Text>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {FILTERS.map((f) => {
            const active = filter === f.key;
            return (
              <Pressable
                key={f.key}
                onPress={() => setFilter(f.key)}
                style={[styles.filterChip, active && styles.filterChipActive]}
              >
                <Text
                  style={[
                    styles.filterText,
                    active && styles.filterTextActive,
                  ]}
                >
                  {f.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {visibleHabits.length === 0 ? (
          <PulseCard style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>Nothing pending in this view</Text>
            <Text style={styles.emptySub}>
              Tap + at the top right to create a new habit or switch filter tabs.
            </Text>
          </PulseCard>
        ) : (
          visibleHabits.map((habit) => {
            const progress = getHabitProgress(habit, state.habitLogs, todayISO);
            const streak = calculateHabitStreak(habit, state.habitLogs, todayISO);
            return (
              <HabitRow
                key={habit.id}
                habit={habit}
                progress={progress}
                streakDays={streak.current}
                onToggle={() => toggleHabit(habit.id, todayISO)}
                onIncrement={(delta) => incrementHabit(habit.id, delta, todayISO)}
                onPressDetail={() => setDetailHabit(habit)}
              />
            );
          })
        )}
      </ScrollView>

      <HabitFormModal
        visible={formOpen}
        initialHabit={editingHabit}
        onClose={() => {
          setFormOpen(false);
          setEditingHabit(null);
        }}
        onSave={(draft, existingId) => {
          if (existingId) {
            updateHabit(existingId, draft);
          } else {
            addHabit(draft);
          }
        }}
      />

      <HabitDetailModal
        habit={detailHabit}
        habitLogs={state.habitLogs}
        onClose={() => setDetailHabit(null)}
        onToggleDate={(id, dateISO) => toggleHabit(id, dateISO)}
        onEdit={(h) => {
          setEditingHabit(h);
          setFormOpen(true);
        }}
        onDelete={(id) => deleteHabit(id)}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.bgCanvas,
  },
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxxl,
  },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  dateText: {
    color: Colors.kineticCyanBright,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  greeting: {
    color: Colors.textPrimary,
    fontSize: 24,
    fontWeight: '800',
    marginTop: 2,
  },
  addBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: Colors.pulseEmerald,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulseCard: {
    marginBottom: Spacing.md,
  },
  pulseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.lg,
  },
  ringLegend: {
    flex: 1,
    gap: Spacing.md,
  },
  legendBlock: {
    gap: 2,
  },
  legendTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendLabel: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  legendValue: {
    color: Colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    paddingLeft: 14,
  },
  quickRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  quickPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: Colors.bgSurface,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    borderRadius: Radii.pill,
    paddingVertical: Spacing.sm + 2,
    paddingHorizontal: Spacing.xs,
  },
  quickText: {
    color: Colors.textPrimary,
    fontSize: 11,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  aiCard: {
    marginBottom: Spacing.lg,
    gap: Spacing.sm,
  },
  aiHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  aiBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.kineticCyanSoft,
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  aiBadgeText: {
    color: Colors.kineticCyanBright,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  aiHeadline: {
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  aiBody: {
    color: Colors.textSecondary,
    fontSize: 13,
    lineHeight: 19,
  },
  recommendedBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.bgSurface,
    borderRadius: Radii.md,
    padding: Spacing.md,
    gap: Spacing.md,
    marginTop: Spacing.xs,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
  },
  recInfo: {
    flex: 1,
    gap: 2,
  },
  recTitle: {
    color: Colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  recReason: {
    color: Colors.textSecondary,
    fontSize: 12,
    lineHeight: 16,
  },
  recStartBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.pulseEmerald,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radii.pill,
  },
  recStartText: {
    color: Colors.bgCanvas,
    fontSize: 12,
    fontWeight: '800',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: Spacing.sm,
  },
  sectionTitle: {
    color: Colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
  },
  sectionCount: {
    color: Colors.pulseEmerald,
    fontSize: 13,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  filterRow: {
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  filterChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radii.pill,
    backgroundColor: Colors.bgSurface,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
  },
  filterChipActive: {
    backgroundColor: Colors.pulseEmeraldSoft,
    borderColor: Colors.pulseEmerald,
  },
  filterText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  filterTextActive: {
    color: Colors.pulseEmerald,
  },
  emptyCard: {
    alignItems: 'center',
    gap: Spacing.xs,
    paddingVertical: Spacing.xxl,
  },
  emptyTitle: {
    color: Colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  emptySub: {
    color: Colors.textSecondary,
    fontSize: 13,
    textAlign: 'center',
  },
});
