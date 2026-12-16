import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  Clock,
  Dumbbell,
  Flame,
  Minus,
  Plus,
  Scale,
  Sparkles,
} from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BadgePill } from '../components/common/BadgePill';
import { PulseCard } from '../components/common/PulseCard';
import { AiWorkoutModal } from '../components/fitness/AiWorkoutModal';
import { WorkoutBuilderModal } from '../components/fitness/WorkoutBuilderModal';
import { WorkoutCard } from '../components/fitness/WorkoutCard';
import { useApp } from '../context/AppContext';
import { getMetricsForDate } from '../services/analytics';
import {
  Colors,
  Radii,
  Spacing,
  WorkoutCategoryMeta,
} from '../theme/tokens';
import { WorkoutCategory } from '../types/models';
import {
  formatDisplayDate,
  formatMinutes,
  getRecentDateRange,
} from '../utils/date';

type WorkoutFilter = 'all' | WorkoutCategory;

const WORKOUT_FILTERS: { key: WorkoutFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'strength', label: 'Strength' },
  { key: 'hiit', label: 'HIIT' },
  { key: 'cardio', label: 'Cardio' },
  { key: 'core', label: 'Core' },
  { key: 'mobility', label: 'Mobility' },
];

export const FitnessScreen: React.FC = () => {
  const {
    state,
    todayISO,
    startWorkout,
    addWorkoutTemplate,
    deleteWorkoutTemplate,
    generateAndStartAiWorkout,
    updateDailyMetrics,
  } = useApp();

  const [filter, setFilter] = useState<WorkoutFilter>('all');
  const [builderOpen, setBuilderOpen] = useState(false);
  const [aiModalOpen, setAiModalOpen] = useState(false);

  const metrics = useMemo(
    () => getMetricsForDate(state.dailyMetrics, todayISO),
    [state.dailyMetrics, todayISO]
  );

  const weeklyStats = useMemo(() => {
    const last7 = getRecentDateRange(7, todayISO);
    const sessions = state.workoutSessions.filter((s) =>
      last7.includes(s.dateISO)
    );
    const totalMinutes = Math.round(
      sessions.reduce((sum, s) => sum + s.durationSeconds, 0) / 60
    );
    const totalCalories = sessions.reduce(
      (sum, s) => sum + s.caloriesBurned,
      0
    );
    return {
      count: sessions.length,
      totalMinutes,
      totalCalories,
    };
  }, [state.workoutSessions, todayISO]);

  const templates = useMemo(() => {
    if (filter === 'all') return state.workoutTemplates;
    return state.workoutTemplates.filter((t) => t.category === filter);
  }, [state.workoutTemplates, filter]);

  const displayWeight =
    state.profile.weightUnit === 'lb'
      ? (state.profile.currentWeightKg * 2.20462).toFixed(1)
      : state.profile.currentWeightKg.toFixed(1);

  const adjustWeight = (deltaKg: number) => {
    const nextKg = Math.max(
      30,
      Number((state.profile.currentWeightKg + deltaKg).toFixed(1))
    );
    updateDailyMetrics({ weightKg: nextKg }, todayISO);
  };

  const goalProgress = Math.min(
    1,
    weeklyStats.count / Math.max(1, state.profile.weeklyWorkoutGoal)
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.kicker}>TRAINING &amp; RECOVERY</Text>
            <Text style={styles.title}>Fitness Studio</Text>
          </View>
          <Pressable
            onPress={() => setBuilderOpen(true)}
            style={styles.customBtn}
          >
            <Plus size={16} color={Colors.white} strokeWidth={2.8} />
            <Text style={styles.customBtnText}>Custom</Text>
          </Pressable>
        </View>

        <PulseCard
          elevated
          accentColor="rgba(34, 211, 238, 0.38)"
          style={styles.aiBanner}
        >
          <View style={styles.aiBannerLeft}>
            <View style={styles.aiTag}>
              <Sparkles size={12} color={Colors.kineticCyanBright} />
              <Text style={styles.aiTagText}>AI ROUTINE BUILDER</Text>
            </View>
            <Text style={styles.aiBannerTitle}>
              Generate a personalized workout
            </Text>
            <Text style={styles.aiBannerSub}>
              Pick duration, focus, and equipment—Pulse AI configures sets &amp;
              rest timers.
            </Text>
          </View>
          <Pressable
            onPress={() => setAiModalOpen(true)}
            style={styles.aiGenerateBtn}
            testID="open-ai-workout-btn"
          >
            <Sparkles size={14} color={Colors.bgCanvas} />
            <Text style={styles.aiGenerateText}>Build</Text>
          </Pressable>
        </PulseCard>

        <PulseCard style={styles.summaryCard}>
          <View style={styles.summaryTop}>
            <Text style={styles.summaryTitle}>7-Day Training Load</Text>
            <Text style={styles.summaryGoal}>
              {weeklyStats.count} / {state.profile.weeklyWorkoutGoal} sessions
            </Text>
          </View>

          <View style={styles.goalTrack}>
            <View
              style={[
                styles.goalFill,
                { width: `${Math.round(goalProgress * 100)}%` },
              ]}
            />
          </View>

          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Dumbbell size={15} color={Colors.electricCoral} />
              <Text style={styles.statVal}>{weeklyStats.count}</Text>
              <Text style={styles.statLbl}>Workouts</Text>
            </View>
            <View style={styles.statItem}>
              <Clock size={15} color={Colors.kineticCyanBright} />
              <Text style={styles.statVal}>{weeklyStats.totalMinutes}m</Text>
              <Text style={styles.statLbl}>Active Time</Text>
            </View>
            <View style={styles.statItem}>
              <Flame size={15} color={Colors.solarAmber} />
              <Text style={styles.statVal}>{weeklyStats.totalCalories}</Text>
              <Text style={styles.statLbl}>Burned kcal</Text>
            </View>
          </View>
        </PulseCard>

        <PulseCard elevated style={styles.weightCard}>
          <View style={styles.weightLeft}>
            <View style={styles.weightIcon}>
              <Scale size={18} color={Colors.kineticCyanBright} />
            </View>
            <View>
              <Text style={styles.weightLabel}>Body Weight Check-In</Text>
              <Text style={styles.weightVal}>
                {displayWeight} {state.profile.weightUnit}
                <Text style={styles.weightTarget}>
                  {' '}
                  • Target:{' '}
                  {state.profile.weightUnit === 'lb'
                    ? (state.profile.targetWeightKg * 2.20462).toFixed(1)
                    : state.profile.targetWeightKg.toFixed(1)}{' '}
                  {state.profile.weightUnit}
                </Text>
              </Text>
            </View>
          </View>

          <View style={styles.weightControls}>
            <Pressable
              onPress={() => adjustWeight(-0.2)}
              style={styles.weightBtn}
            >
              <Minus size={14} color={Colors.textPrimary} />
            </Pressable>
            <Pressable
              onPress={() => adjustWeight(0.2)}
              style={styles.weightBtn}
            >
              <Plus size={14} color={Colors.textPrimary} />
            </Pressable>
          </View>
        </PulseCard>

        <Text style={styles.sectionTitle}>Workout Routines</Text>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {WORKOUT_FILTERS.map((f) => {
            const active = filter === f.key;
            const color =
              f.key === 'all'
                ? Colors.electricCoral
                : WorkoutCategoryMeta[f.key].color;
            return (
              <Pressable
                key={f.key}
                onPress={() => setFilter(f.key)}
                style={[
                  styles.filterChip,
                  active && {
                    borderColor: color,
                    backgroundColor: Colors.bgElevated,
                  },
                ]}
              >
                <Text style={[styles.filterText, active && { color }]}>
                  {f.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {templates.map((tpl) => (
          <WorkoutCard
            key={tpl.id}
            template={tpl}
            onStart={startWorkout}
            onDelete={deleteWorkoutTemplate}
          />
        ))}

        <Text style={[styles.sectionTitle, { marginTop: Spacing.sm }]}>
          Recent Sessions
        </Text>

        {state.workoutSessions.length === 0 ? (
          <PulseCard style={styles.emptyCard}>
            <Text style={styles.emptyText}>
              No completed sessions yet. Tap Start on any workout above!
            </Text>
          </PulseCard>
        ) : (
          state.workoutSessions.slice(0, 8).map((session) => {
            const meta = WorkoutCategoryMeta[session.category];
            const completedSets = session.exercises.reduce(
              (acc, ex) => acc + ex.sets.filter((s) => s.completed).length,
              0
            );
            return (
              <PulseCard key={session.id} style={styles.historyCard}>
                <View style={styles.historyTop}>
                  <View style={styles.historyLeft}>
                    <Text style={styles.historyTitle}>{session.title}</Text>
                    <Text style={styles.historyDate}>
                      {formatDisplayDate(session.dateISO)} •{' '}
                      {formatMinutes(session.durationSeconds)} • {completedSets}{' '}
                      sets
                    </Text>
                  </View>
                  <BadgePill
                    label={`${session.caloriesBurned} kcal`}
                    color={meta.color}
                    backgroundColor={meta.softBg}
                  />
                </View>
              </PulseCard>
            );
          })
        )}

        <Text style={styles.stepsFooter}>
          Today&apos;s NEAT activity: {metrics.steps.toLocaleString()} steps logged
        </Text>
      </ScrollView>

      <WorkoutBuilderModal
        visible={builderOpen}
        onClose={() => setBuilderOpen(false)}
        onCreate={(tpl) => addWorkoutTemplate(tpl)}
      />

      <AiWorkoutModal
        visible={aiModalOpen}
        onClose={() => setAiModalOpen(false)}
        onGenerate={async (req) => {
          await generateAndStartAiWorkout(req);
        }}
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
    color: Colors.electricCoral,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
  },
  title: {
    color: Colors.textPrimary,
    fontSize: 24,
    fontWeight: '800',
  },
  customBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.electricCoral,
    paddingHorizontal: Spacing.md + 2,
    paddingVertical: Spacing.sm + 2,
    borderRadius: Radii.pill,
  },
  customBtnText: {
    color: Colors.white,
    fontSize: 13,
    fontWeight: '800',
  },
  aiBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  aiBannerLeft: {
    flex: 1,
    gap: 4,
  },
  aiTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    backgroundColor: Colors.kineticCyanSoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radii.pill,
  },
  aiTagText: {
    color: Colors.kineticCyanBright,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  aiBannerTitle: {
    color: Colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  aiBannerSub: {
    color: Colors.textSecondary,
    fontSize: 12,
    lineHeight: 16,
  },
  aiGenerateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.kineticCyanBright,
    paddingHorizontal: Spacing.md + 2,
    paddingVertical: Spacing.sm + 4,
    borderRadius: Radii.pill,
  },
  aiGenerateText: {
    color: Colors.bgCanvas,
    fontSize: 13,
    fontWeight: '800',
  },
  summaryCard: {
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  summaryTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryTitle: {
    color: Colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  summaryGoal: {
    color: Colors.pulseEmerald,
    fontSize: 13,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  goalTrack: {
    height: 7,
    borderRadius: 4,
    backgroundColor: Colors.bgHighlight,
    overflow: 'hidden',
  },
  goalFill: {
    height: '100%',
    backgroundColor: Colors.electricCoral,
    borderRadius: 4,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
    gap: 3,
  },
  statVal: {
    color: Colors.textPrimary,
    fontSize: 18,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  statLbl: {
    color: Colors.textSecondary,
    fontSize: 11,
  },
  weightCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.lg,
  },
  weightLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    flex: 1,
  },
  weightIcon: {
    width: 38,
    height: 38,
    borderRadius: Radii.md,
    backgroundColor: Colors.kineticCyanSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weightLabel: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  weightVal: {
    color: Colors.textPrimary,
    fontSize: 15,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  weightTarget: {
    color: Colors.textMuted,
    fontSize: 12,
    fontWeight: '500',
  },
  weightControls: {
    flexDirection: 'row',
    gap: 6,
  },
  weightBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.bgHighlight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    color: Colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
    marginBottom: Spacing.sm,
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
  historyCard: {
    marginBottom: Spacing.sm + 2,
    paddingVertical: Spacing.md + 2,
  },
  historyTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  historyLeft: {
    flex: 1,
    gap: 3,
  },
  historyTitle: {
    color: Colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  historyDate: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
  },
  emptyText: {
    color: Colors.textSecondary,
    fontSize: 13,
    textAlign: 'center',
  },
  stepsFooter: {
    color: Colors.textMuted,
    fontSize: 12,
    textAlign: 'center',
    marginTop: Spacing.md,
  },
});
