import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Plus, Trash2, X } from 'lucide-react-native';
import { Colors, Radii, Spacing, WorkoutCategoryMeta } from '../../theme/tokens';
import {
  ExerciseTemplate,
  WorkoutCategory,
  WorkoutDifficulty,
  WorkoutTemplate,
} from '../../types/models';

interface WorkoutBuilderModalProps {
  visible: boolean;
  onClose: () => void;
  onCreate: (template: Omit<WorkoutTemplate, 'id'>) => void;
}

const CATEGORIES: WorkoutCategory[] = [
  'strength',
  'hiit',
  'cardio',
  'core',
  'mobility',
];

const DIFFICULTIES: WorkoutDifficulty[] = [
  'beginner',
  'intermediate',
  'advanced',
];

export const WorkoutBuilderModal: React.FC<WorkoutBuilderModalProps> = ({
  visible,
  onClose,
  onCreate,
}) => {
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [category, setCategory] = useState<WorkoutCategory>('strength');
  const [difficulty, setDifficulty] = useState<WorkoutDifficulty>('intermediate');
  const [exercises, setExercises] = useState<ExerciseTemplate[]>([
    {
      id: 'new_ex_1',
      name: 'Push-Ups',
      muscleGroup: 'chest',
      sets: 3,
      reps: '12',
      weightKg: 0,
      restSeconds: 45,
    },
    {
      id: 'new_ex_2',
      name: 'Squats',
      muscleGroup: 'legs',
      sets: 3,
      reps: '15',
      weightKg: 20,
      restSeconds: 60,
    },
  ]);
  const [errorText, setErrorText] = useState('');

  const addExerciseRow = () => {
    setExercises((prev) => [
      ...prev,
      {
        id: `new_ex_${Date.now()}`,
        name: '',
        muscleGroup: 'full_body',
        sets: 3,
        reps: '12',
        weightKg: 0,
        restSeconds: 45,
      },
    ]);
  };

  const updateExercise = (
    idx: number,
    patch: Partial<ExerciseTemplate>
  ) => {
    setExercises((prev) =>
      prev.map((ex, i) => (i === idx ? { ...ex, ...patch } : ex))
    );
  };

  const removeExercise = (idx: number) => {
    setExercises((prev) =>
      prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev
    );
  };

  const handleSave = () => {
    if (!title.trim()) {
      setErrorText('Enter a workout title.');
      return;
    }
    const validExercises = exercises.filter((e) => e.name.trim().length > 0);
    if (validExercises.length === 0) {
      setErrorText('Add at least one named exercise.');
      return;
    }

    const totalSets = validExercises.reduce((sum, e) => sum + e.sets, 0);
    const estimatedMinutes = Math.max(10, Math.round(totalSets * 2.3));
    const estimatedCalories = Math.round(estimatedMinutes * 8.2);

    onCreate({
      title: title.trim(),
      subtitle:
        subtitle.trim() ||
        `Custom ${category} routine with ${validExercises.length} exercises`,
      category,
      difficulty,
      estimatedMinutes,
      estimatedCalories,
      targetMuscles: ['Custom Split'],
      exercises: validExercises.map((e, idx) => ({
        ...e,
        id: `cx_${Date.now()}_${idx}`,
        name: e.name.trim(),
      })),
    });

    setTitle('');
    setSubtitle('');
    setErrorText('');
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Custom Workout Builder</Text>
            <Pressable onPress={onClose} hitSlop={10}>
              <X size={22} color={Colors.textSecondary} />
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.body}
          >
            <View style={styles.section}>
              <Text style={styles.label}>WORKOUT NAME</Text>
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder="e.g. Upper Body Power"
                placeholderTextColor={Colors.textMuted}
                style={styles.input}
              />
            </View>

            <View style={styles.section}>
              <Text style={styles.label}>DESCRIPTION (OPTIONAL)</Text>
              <TextInput
                value={subtitle}
                onChangeText={setSubtitle}
                placeholder="e.g. Push/pull superset focus"
                placeholderTextColor={Colors.textMuted}
                style={styles.input}
              />
            </View>

            <View style={styles.section}>
              <Text style={styles.label}>CATEGORY</Text>
              <View style={styles.chipWrap}>
                {CATEGORIES.map((c) => {
                  const meta = WorkoutCategoryMeta[c];
                  const active = category === c;
                  return (
                    <Pressable
                      key={c}
                      onPress={() => setCategory(c)}
                      style={[
                        styles.chip,
                        active && {
                          backgroundColor: meta.softBg,
                          borderColor: meta.color,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          active && { color: meta.color },
                        ]}
                      >
                        {meta.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.section}>
              <Text style={styles.label}>DIFFICULTY</Text>
              <View style={styles.chipWrap}>
                {DIFFICULTIES.map((d) => {
                  const active = difficulty === d;
                  return (
                    <Pressable
                      key={d}
                      onPress={() => setDifficulty(d)}
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          active && styles.chipTextActive,
                        ]}
                      >
                        {d.charAt(0).toUpperCase() + d.slice(1)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.section}>
              <View style={styles.exHeader}>
                <Text style={styles.label}>EXERCISES</Text>
                <Pressable onPress={addExerciseRow} style={styles.addExBtn}>
                  <Plus size={14} color={Colors.kineticCyanBright} />
                  <Text style={styles.addExText}>Add Exercise</Text>
                </Pressable>
              </View>

              {exercises.map((ex, idx) => (
                <View key={ex.id} style={styles.exCard}>
                  <View style={styles.exTopRow}>
                    <TextInput
                      value={ex.name}
                      onChangeText={(txt) => updateExercise(idx, { name: txt })}
                      placeholder={`Exercise ${idx + 1} name`}
                      placeholderTextColor={Colors.textMuted}
                      style={[styles.input, { flex: 1 }]}
                    />
                    <Pressable
                      onPress={() => removeExercise(idx)}
                      hitSlop={8}
                      style={styles.trashBtn}
                    >
                      <Trash2 size={16} color={Colors.electricCoral} />
                    </Pressable>
                  </View>

                  <View style={styles.exMetricsRow}>
                    <View style={styles.metricCol}>
                      <Text style={styles.miniLabel}>Sets</Text>
                      <TextInput
                        value={String(ex.sets)}
                        onChangeText={(t) =>
                          updateExercise(idx, {
                            sets: Math.max(1, Number(t) || 1),
                          })
                        }
                        keyboardType="numeric"
                        style={styles.input}
                      />
                    </View>
                    <View style={styles.metricCol}>
                      <Text style={styles.miniLabel}>Reps</Text>
                      <TextInput
                        value={ex.reps}
                        onChangeText={(t) => updateExercise(idx, { reps: t })}
                        style={styles.input}
                      />
                    </View>
                    <View style={styles.metricCol}>
                      <Text style={styles.miniLabel}>Kg</Text>
                      <TextInput
                        value={String(ex.weightKg ?? 0)}
                        onChangeText={(t) =>
                          updateExercise(idx, { weightKg: Number(t) || 0 })
                        }
                        keyboardType="numeric"
                        style={styles.input}
                      />
                    </View>
                    <View style={styles.metricCol}>
                      <Text style={styles.miniLabel}>Rest(s)</Text>
                      <TextInput
                        value={String(ex.restSeconds)}
                        onChangeText={(t) =>
                          updateExercise(idx, {
                            restSeconds: Math.max(10, Number(t) || 30),
                          })
                        }
                        keyboardType="numeric"
                        style={styles.input}
                      />
                    </View>
                  </View>
                </View>
              ))}
            </View>

            {errorText ? <Text style={styles.errorText}>{errorText}</Text> : null}

            <Pressable onPress={handleSave} style={styles.saveBtn}>
              <Text style={styles.saveBtnText}>Save Workout Routine</Text>
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.78)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.bgSurface,
    borderTopLeftRadius: Radii.xl,
    borderTopRightRadius: Radii.xl,
    maxHeight: '90%',
    borderTopWidth: 1,
    borderColor: Colors.borderSubtle,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.xl,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSubtle,
  },
  headerTitle: {
    color: Colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
  },
  body: {
    padding: Spacing.xl,
    gap: Spacing.lg,
    paddingBottom: Spacing.xxxl,
  },
  section: {
    gap: Spacing.sm,
  },
  label: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.9,
  },
  input: {
    backgroundColor: Colors.bgElevated,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 3,
    color: Colors.textPrimary,
    fontSize: 14,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  chip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radii.pill,
    backgroundColor: Colors.bgElevated,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
  },
  chipActive: {
    backgroundColor: Colors.pulseEmeraldSoft,
    borderColor: Colors.pulseEmerald,
  },
  chipText: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  chipTextActive: {
    color: Colors.pulseEmerald,
  },
  exHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  addExBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: 6,
    borderRadius: Radii.pill,
    backgroundColor: Colors.kineticCyanSoft,
  },
  addExText: {
    color: Colors.kineticCyanBright,
    fontSize: 12,
    fontWeight: '700',
  },
  exCard: {
    backgroundColor: Colors.bgElevated,
    borderRadius: Radii.md,
    padding: Spacing.md,
    gap: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
  },
  exTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  trashBtn: {
    padding: Spacing.sm,
  },
  exMetricsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  metricCol: {
    flex: 1,
    gap: 4,
  },
  miniLabel: {
    color: Colors.textMuted,
    fontSize: 11,
  },
  errorText: {
    color: Colors.electricCoral,
    fontSize: 13,
    fontWeight: '600',
  },
  saveBtn: {
    backgroundColor: Colors.electricCoral,
    borderRadius: Radii.md,
    paddingVertical: Spacing.md + 3,
    alignItems: 'center',
  },
  saveBtnText: {
    color: Colors.white,
    fontSize: 15,
    fontWeight: '800',
  },
});
