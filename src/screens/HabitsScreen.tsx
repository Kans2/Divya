import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Flame, Plus, Repeat } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { HeatmapGrid } from '../components/common/HeatmapGrid';
import { PulseCard } from '../components/common/PulseCard';
import { HabitDetailModal } from '../components/habits/HabitDetailModal';
import { HabitFormModal } from '../components/habits/HabitFormModal';
import { HabitRow } from '../components/habits/HabitRow';
import { useApp } from '../context/AppContext';
import {
  buildHeatmapMatrix,
  calculateHabitStreak,
  getDayCompletionSummary,
  getHabitProgress,
} from '../services/analytics';
import { CategoryMeta, Colors, Radii, Spacing } from '../theme/tokens';
import { Habit, HabitCategory } from '../types/models';
import { getRecentDateRange } from '../utils/date';

type CategoryFilter = 'all' | HabitCategory;

const CAT_FILTERS: { key: CategoryFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'fitness', label: 'Fitness' },
  { key: 'nutrition', label: 'Nutrition' },
  { key: 'mindfulness', label: 'Mindfulness' },
  { key: 'sleep', label: 'Sleep' },
  { key: 'productivity', label: 'Focus' },
];

export const HabitsScreen: React.FC = () => {
  const {
    state,
    todayISO,
    toggleHabit,
    incrementHabit,
    addHabit,
    updateHabit,
    deleteHabit,
  } = useApp();

  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [detailHabit, setDetailHabit] = useState<Habit | null>(null);

  const activeHabits = useMemo(
    () => state.habits.filter((h) => !h.archived),
    [state.habits]
  );

  const heatmapMatrix = useMemo(
    () => buildHeatmapMatrix(activeHabits, state.habitLogs, 12, todayISO),
    [activeHabits, state.habitLogs, todayISO]
  );

  const overviewStats = useMemo(() => {
    let bestStreak = 0;
    for (const h of activeHabits) {
      const s = calculateHabitStreak(h, state.habitLogs, todayISO);
      if (s.best > bestStreak) bestStreak = s.best;
    }
    const last7 = getRecentDateRange(7, todayISO);
    const weeklyAvg = Math.round(
      (last7.reduce(
        (sum, d) =>
          sum + getDayCompletionSummary(activeHabits, state.habitLogs, d).ratio,
        0
      ) /
        7) *
        100
    );
    return {
      activeCount: activeHabits.length,
      bestStreak,
      weeklyAvg,
    };
  }, [activeHabits, state.habitLogs, todayISO]);

  const filteredHabits = useMemo(() => {
    if (categoryFilter === 'all') return activeHabits;
    return activeHabits.filter((h) => h.category === categoryFilter);
  }, [activeHabits, categoryFilter]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.kicker}>HABITS & STREAKS</Text>
            <Text style={styles.title}>Consistency Matrix</Text>
          </View>
          <Pressable
            onPress={() => {
              setEditingHabit(null);
              setFormOpen(true);
            }}
            style={styles.newBtn}
          >
            <Plus size={16} color={Colors.bgCanvas} strokeWidth={2.8} />
            <Text style={styles.newBtnText}>New Habit</Text>
          </Pressable>
        </View>

        <View style={styles.kpiRow}>
          <PulseCard style={styles.kpiCard}>
            <Repeat size={16} color={Colors.kineticCyanBright} />
            <Text style={styles.kpiValue}>{overviewStats.activeCount}</Text>
            <Text style={styles.kpiLabel}>Active</Text>
          </PulseCard>
          <PulseCard style={styles.kpiCard}>
            <Flame size={16} color={Colors.solarAmber} />
            <Text style={styles.kpiValue}>{overviewStats.bestStreak}d</Text>
            <Text style={styles.kpiLabel}>Best Streak</Text>
          </PulseCard>
          <PulseCard style={styles.kpiCard}>
            <Text style={[styles.kpiValue, { color: Colors.pulseEmerald }]}>
              {overviewStats.weeklyAvg}%
            </Text>
            <Text style={styles.kpiLabel}>7-Day Rate</Text>
          </PulseCard>
        </View>

        <PulseCard style={styles.heatmapCard}>
          <HeatmapGrid matrix={heatmapMatrix} />
        </PulseCard>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {CAT_FILTERS.map((f) => {
            const active = categoryFilter === f.key;
            const catColor =
              f.key === 'all' ? Colors.pulseEmerald : CategoryMeta[f.key].color;
            return (
              <Pressable
                key={f.key}
                onPress={() => setCategoryFilter(f.key)}
                style={[
                  styles.filterChip,
                  active && {
                    borderColor: catColor,
                    backgroundColor: Colors.bgElevated,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.filterText,
                    active && { color: catColor },
                  ]}
                >
                  {f.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {filteredHabits.map((habit) => {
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
        })}

        {filteredHabits.length === 0 ? (
          <PulseCard style={styles.emptyCard}>
            <Text style={styles.emptyText}>
              No habits in this category yet. Tap &quot;New Habit&quot; to add one.
            </Text>
          </PulseCard>
        ) : null}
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  kicker: {
    color: Colors.pulseEmerald,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
  },
  title: {
    color: Colors.textPrimary,
    fontSize: 24,
    fontWeight: '800',
  },
  newBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.pulseEmerald,
    paddingHorizontal: Spacing.md + 2,
    paddingVertical: Spacing.sm + 2,
    borderRadius: Radii.pill,
  },
  newBtnText: {
    color: Colors.bgCanvas,
    fontSize: 13,
    fontWeight: '800',
  },
  kpiRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  kpiCard: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.md,
    gap: 4,
  },
  kpiValue: {
    color: Colors.textPrimary,
    fontSize: 20,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  kpiLabel: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  heatmapCard: {
    marginBottom: Spacing.lg,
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
  filterText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
  },
  emptyText: {
    color: Colors.textSecondary,
    fontSize: 13,
  },
});
