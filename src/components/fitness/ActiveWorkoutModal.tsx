import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Check, Clock, Flame, Pause, Play, SkipForward, Timer, X } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Radii, Spacing, WorkoutCategoryMeta } from '../../theme/tokens';
import {
  LoggedExercise,
  WeightUnit,
  WorkoutSession,
  WorkoutTemplate,
} from '../../types/models';
import { formatDuration } from '../../utils/date';
import { triggerImpact, triggerNotificationHaptic } from '../../utils/haptics';

interface ActiveWorkoutModalProps {
  template: WorkoutTemplate | null;
  weightUnit: WeightUnit;
  onClose: () => void;
  onComplete: (session: Omit<WorkoutSession, 'id' | 'dateISO' | 'completedAt'>) => void;
}

export const ActiveWorkoutModal: React.FC<ActiveWorkoutModalProps> = ({
  template,
  weightUnit,
  onClose,
  onComplete,
}) => {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [paused, setPaused] = useState(false);
  const [restSecondsLeft, setRestSecondsLeft] = useState(0);
  const [exercises, setExercises] = useState<LoggedExercise[]>([]);

  useEffect(() => {
    if (!template) return;
    setElapsedSeconds(0);
    setPaused(false);
    setRestSecondsLeft(0);
    setExercises(
      template.exercises.map((ex) => ({
        id: ex.id,
        name: ex.name,
        muscleGroup: ex.muscleGroup,
        sets: Array.from({ length: ex.sets }, (_, i) => ({
          setNumber: i + 1,
          reps: ex.reps,
          weightKg: ex.weightKg ?? 0,
          completed: false,
        })),
      }))
    );
  }, [template]);

  useEffect(() => {
    if (!template || paused) return;
    const timer = setInterval(() => {
      setElapsedSeconds((s) => s + 1);
      setRestSecondsLeft((r) => {
        if (r === 1) {
          triggerNotificationHaptic('success');
        }
        return r > 0 ? r - 1 : 0;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [template, paused]);

  const { totalSets, completedSets } = useMemo(() => {
    let total = 0;
    let done = 0;
    for (const ex of exercises) {
      total += ex.sets.length;
      done += ex.sets.filter((s) => s.completed).length;
    }
    return { totalSets: total, completedSets: done };
  }, [exercises]);

  if (!template) return null;

  const catMeta = WorkoutCategoryMeta[template.category];
  const progressRatio = totalSets > 0 ? completedSets / totalSets : 0;
  const estimatedLiveCalories = Math.max(
    15,
    Math.round(
      template.estimatedCalories *
        Math.max(progressRatio, elapsedSeconds / Math.max(60, template.estimatedMinutes * 60))
    )
  );

  const toggleSet = (exerciseIdx: number, setIdx: number) => {
    triggerImpact('light');
    const tplExercise = template.exercises[exerciseIdx];
    setExercises((prev) =>
      prev.map((ex, eIdx) => {
        if (eIdx !== exerciseIdx) return ex;
        return {
          ...ex,
          sets: ex.sets.map((st, sIdx) => {
            if (sIdx !== setIdx) return st;
            const nextDone = !st.completed;
            if (nextDone && tplExercise?.restSeconds) {
              setRestSecondsLeft(tplExercise.restSeconds);
            }
            return { ...st, completed: nextDone };
          }),
        };
      })
    );
  };

  const updateSetField = (
    exerciseIdx: number,
    setIdx: number,
    field: 'reps' | 'weightKg',
    raw: string
  ) => {
    setExercises((prev) =>
      prev.map((ex, eIdx) => {
        if (eIdx !== exerciseIdx) return ex;
        return {
          ...ex,
          sets: ex.sets.map((st, sIdx) => {
            if (sIdx !== setIdx) return st;
            if (field === 'reps') {
              return { ...st, reps: raw };
            }
            const parsed = Number(raw) || 0;
            const asKg = weightUnit === 'lb' ? Math.round((parsed / 2.20462) * 10) / 10 : parsed;
            return { ...st, weightKg: asKg };
          }),
        };
      })
    );
  };

  const handleDiscard = () => {
    if (completedSets === 0 && elapsedSeconds < 20) {
      onClose();
      return;
    }
    Alert.alert('End Workout?', 'Discard this active workout session?', [
      { text: 'Keep Training', style: 'cancel' },
      { text: 'Discard', style: 'destructive', onPress: onClose },
    ]);
  };

  const handleFinish = () => {
    const duration = Math.max(60, elapsedSeconds);
    onComplete({
      templateId: template.id,
      title: template.title,
      category: template.category,
      durationSeconds: duration,
      caloriesBurned: estimatedLiveCalories,
      exercises,
      rating: 5,
    });
  };

  return (
    <Modal
      visible={Boolean(template)}
      animationType="slide"
      onRequestClose={handleDiscard}
    >
      <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
        <View style={styles.header}>
          <Pressable onPress={handleDiscard} style={styles.iconBtn} hitSlop={8}>
            <X size={20} color={Colors.textSecondary} />
          </Pressable>

          <View style={styles.headerCenter}>
            <Text style={styles.workoutTitle} numberOfLines={1}>
              {template.title}
            </Text>
            <View style={styles.liveStatsRow}>
              <Clock size={12} color={Colors.kineticCyanBright} />
              <Text style={styles.timerText}>{formatDuration(elapsedSeconds)}</Text>
              <Text style={styles.dot}>•</Text>
              <Flame size={12} color={Colors.solarAmber} />
              <Text style={styles.timerText}>{estimatedLiveCalories} kcal</Text>
            </View>
          </View>

          <Pressable
            onPress={() => setPaused((p) => !p)}
            style={styles.iconBtn}
            hitSlop={8}
          >
            {paused ? (
              <Play size={18} color={Colors.pulseEmerald} />
            ) : (
              <Pause size={18} color={Colors.textSecondary} />
            )}
          </Pressable>
        </View>

        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              {
                width: `${Math.round(progressRatio * 100)}%`,
                backgroundColor: catMeta.color,
              },
            ]}
          />
        </View>

        {restSecondsLeft > 0 ? (
          <View style={styles.restBanner}>
            <View style={styles.restLeft}>
              <Timer size={18} color={Colors.kineticCyanBright} />
              <View>
                <Text style={styles.restLabel}>REST TIMER</Text>
                <Text style={styles.restTime}>{formatDuration(restSecondsLeft)}</Text>
              </View>
            </View>
            <View style={styles.restActions}>
              <Pressable
                onPress={() => setRestSecondsLeft((r) => r + 15)}
                style={styles.restBtn}
              >
                <Text style={styles.restBtnText}>+15s</Text>
              </Pressable>
              <Pressable
                onPress={() => setRestSecondsLeft(0)}
                style={styles.restSkipBtn}
              >
                <SkipForward size={14} color={Colors.bgCanvas} />
                <Text style={styles.restSkipText}>Skip</Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {exercises.map((exercise, exIdx) => (
            <View key={exercise.id} style={styles.exerciseCard}>
              <View style={styles.exerciseHeader}>
                <Text style={styles.exerciseName}>{exercise.name}</Text>
                <Text style={styles.exerciseSub}>
                  {exercise.sets.filter((s) => s.completed).length}/{exercise.sets.length} sets
                </Text>
              </View>

              <View style={styles.colHeaderRow}>
                <Text style={[styles.colHeader, styles.colSet]}>SET</Text>
                <Text style={[styles.colHeader, styles.colInput]}>
                  {weightUnit.toUpperCase()}
                </Text>
                <Text style={[styles.colHeader, styles.colInput]}>REPS</Text>
                <Text style={[styles.colHeader, styles.colDone]}>DONE</Text>
              </View>

              {exercise.sets.map((setItem, setIdx) => {
                const displayWeight =
                  weightUnit === 'lb'
                    ? Math.round(setItem.weightKg * 2.20462)
                    : setItem.weightKg;

                return (
                  <View
                    key={setItem.setNumber}
                    style={[
                      styles.setRow,
                      setItem.completed && styles.setRowCompleted,
                    ]}
                  >
                    <Text style={[styles.setNum, styles.colSet]}>
                      {setItem.setNumber}
                    </Text>

                    <TextInput
                      value={String(displayWeight)}
                      onChangeText={(txt) =>
                        updateSetField(exIdx, setIdx, 'weightKg', txt)
                      }
                      keyboardType="numeric"
                      style={[styles.setInput, styles.colInput]}
                    />

                    <TextInput
                      value={setItem.reps}
                      onChangeText={(txt) =>
                        updateSetField(exIdx, setIdx, 'reps', txt)
                      }
                      style={[styles.setInput, styles.colInput]}
                    />

                    <View style={styles.colDone}>
                      <Pressable
                        onPress={() => toggleSet(exIdx, setIdx)}
                        style={[
                          styles.checkCircle,
                          setItem.completed && styles.checkCircleDone,
                        ]}
                        hitSlop={6}
                      >
                        <Check
                          size={15}
                          color={
                            setItem.completed ? Colors.bgCanvas : Colors.textMuted
                          }
                          strokeWidth={3}
                        />
                      </Pressable>
                    </View>
                  </View>
                );
              })}
            </View>
          ))}
        </ScrollView>

        <View style={styles.footer}>
          <View>
            <Text style={styles.footerCount}>
              {completedSets} / {totalSets} sets done
            </Text>
            <Text style={styles.footerSub}>Tap checkmarks to trigger rest timer</Text>
          </View>
          <Pressable onPress={handleFinish} style={styles.finishBtn}>
            <Text style={styles.finishText}>Finish Session</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.bgCanvas,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.bgSurface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: Spacing.sm,
  },
  workoutTitle: {
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  liveStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 2,
  },
  timerText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  dot: {
    color: Colors.textMuted,
  },
  progressTrack: {
    height: 4,
    backgroundColor: Colors.bgHighlight,
    width: '100%',
  },
  progressFill: {
    height: '100%',
  },
  restBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.bgElevated,
    marginHorizontal: Spacing.lg,
    marginTop: Spacing.md,
    padding: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.kineticCyan,
  },
  restLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  restLabel: {
    color: Colors.kineticCyanBright,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
  },
  restTime: {
    color: Colors.textPrimary,
    fontSize: 18,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  restActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  restBtn: {
    backgroundColor: Colors.bgHighlight,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radii.pill,
  },
  restBtnText: {
    color: Colors.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  restSkipBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.kineticCyanBright,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radii.pill,
  },
  restSkipText: {
    color: Colors.bgCanvas,
    fontSize: 12,
    fontWeight: '800',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxxl,
    gap: Spacing.md,
  },
  exerciseCard: {
    backgroundColor: Colors.bgSurface,
    borderRadius: Radii.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    gap: Spacing.sm,
  },
  exerciseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  exerciseName: {
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
    flex: 1,
  },
  exerciseSub: {
    color: Colors.pulseEmerald,
    fontSize: 12,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  colHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  colHeader: {
    color: Colors.textMuted,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
    textAlign: 'center',
  },
  colSet: {
    width: 36,
    textAlign: 'center',
  },
  colInput: {
    flex: 1,
    marginHorizontal: 6,
  },
  colDone: {
    width: 48,
    alignItems: 'center',
  },
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 4,
    borderRadius: Radii.sm,
  },
  setRowCompleted: {
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
  },
  setNum: {
    color: Colors.textSecondary,
    fontSize: 14,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  setInput: {
    backgroundColor: Colors.bgElevated,
    borderRadius: Radii.sm,
    paddingVertical: 7,
    paddingHorizontal: 8,
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
  },
  checkCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.bgHighlight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkCircleDone: {
    backgroundColor: Colors.pulseEmerald,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    backgroundColor: Colors.bgSurface,
    borderTopWidth: 1,
    borderTopColor: Colors.borderSubtle,
  },
  footerCount: {
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  footerSub: {
    color: Colors.textMuted,
    fontSize: 11,
  },
  finishBtn: {
    backgroundColor: Colors.pulseEmerald,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: Radii.pill,
  },
  finishText: {
    color: Colors.bgCanvas,
    fontSize: 14,
    fontWeight: '800',
  },
});
