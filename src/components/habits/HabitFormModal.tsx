import React, { useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Bell, Sparkles, X } from 'lucide-react-native';
import { HABIT_TEMPLATES } from '../../storage/seedData';
import { CategoryMeta, Colors, Radii, Spacing } from '../../theme/tokens';
import {
  Habit,
  HabitCategory,
  HabitTargetType,
  HabitTimeOfDay,
} from '../../types/models';
import { getWeekdayShort } from '../../utils/date';

interface HabitFormModalProps {
  visible: boolean;
  initialHabit?: Habit | null;
  onClose: () => void;
  onSave: (draft: Omit<Habit, 'id' | 'createdAt'>, existingId?: string) => void;
}

const CATEGORIES: HabitCategory[] = [
  'fitness',
  'nutrition',
  'mindfulness',
  'sleep',
  'productivity',
];

const TIMES: HabitTimeOfDay[] = ['morning', 'afternoon', 'evening', 'anytime'];
const REMINDER_PRESETS = ['07:15', '09:00', '13:30', '18:00', '21:30'];

export const HabitFormModal: React.FC<HabitFormModalProps> = ({
  visible,
  initialHabit,
  onClose,
  onSave,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<HabitCategory>('fitness');
  const [timeOfDay, setTimeOfDay] = useState<HabitTimeOfDay>('morning');
  const [targetType, setTargetType] = useState<HabitTargetType>('binary');
  const [targetValue, setTargetValue] = useState('1');
  const [stepAmount, setStepAmount] = useState('1');
  const [unit, setUnit] = useState('done');
  const [frequencyDays, setFrequencyDays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [reminderTime, setReminderTime] = useState('08:00');
  const [errorText, setErrorText] = useState('');

  useEffect(() => {
    if (!visible) return;
    setErrorText('');
    if (initialHabit) {
      setTitle(initialHabit.title);
      setDescription(initialHabit.description ?? '');
      setCategory(initialHabit.category);
      setTimeOfDay(initialHabit.timeOfDay);
      setTargetType(initialHabit.targetType);
      setTargetValue(String(initialHabit.targetValue));
      setStepAmount(String(initialHabit.stepAmount));
      setUnit(initialHabit.unit);
      setFrequencyDays(initialHabit.frequencyDays);
      setReminderEnabled(initialHabit.reminderEnabled);
      setReminderTime(initialHabit.reminderTime ?? '08:00');
    } else {
      setTitle('');
      setDescription('');
      setCategory('fitness');
      setTimeOfDay('morning');
      setTargetType('binary');
      setTargetValue('1');
      setStepAmount('1');
      setUnit('done');
      setFrequencyDays([0, 1, 2, 3, 4, 5, 6]);
      setReminderEnabled(false);
      setReminderTime('08:00');
    }
  }, [visible, initialHabit]);

  const applyTemplate = (tpl: (typeof HABIT_TEMPLATES)[number]) => {
    setTitle(tpl.title);
    setDescription(tpl.description ?? '');
    setCategory(tpl.category);
    setTimeOfDay(tpl.timeOfDay);
    setTargetType(tpl.targetType);
    setTargetValue(String(tpl.targetValue));
    setStepAmount(String(tpl.stepAmount));
    setUnit(tpl.unit);
    setFrequencyDays(tpl.frequencyDays);
    setReminderEnabled(tpl.reminderEnabled);
    setReminderTime(tpl.reminderTime ?? '08:00');
    setErrorText('');
  };

  const toggleDay = (day: number) => {
    setFrequencyDays((prev) =>
      prev.includes(day)
        ? prev.length > 1
          ? prev.filter((d) => d !== day)
          : prev
        : [...prev, day].sort((a, b) => a - b)
    );
  };

  const handleSubmit = () => {
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setErrorText('Give your habit a short, clear title.');
      return;
    }

    const parsedTarget = Math.max(1, Number(targetValue) || 1);
    const parsedStep = Math.max(1, Number(stepAmount) || 1);

    onSave(
      {
        title: cleanTitle,
        description: description.trim() || undefined,
        category,
        timeOfDay,
        targetType,
        targetValue: targetType === 'binary' ? 1 : parsedTarget,
        stepAmount: targetType === 'binary' ? 1 : parsedStep,
        unit: targetType === 'binary' ? 'done' : unit.trim() || 'reps',
        frequencyDays,
        reminderEnabled,
        reminderTime: reminderEnabled ? reminderTime : undefined,
      },
      initialHabit?.id
    );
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
            <Text style={styles.headerTitle}>
              {initialHabit ? 'Edit Habit' : 'New Habit'}
            </Text>
            <Pressable onPress={onClose} hitSlop={10}>
              <X size={22} color={Colors.textSecondary} />
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollBody}
          >
            {!initialHabit ? (
              <View style={styles.section}>
                <View style={styles.labelRow}>
                  <Sparkles size={13} color={Colors.kineticCyanBright} />
                  <Text style={styles.sectionLabel}>QUICK TEMPLATES</Text>
                </View>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.templateRow}
                >
                  {HABIT_TEMPLATES.map((tpl, idx) => (
                    <Pressable
                      key={idx}
                      onPress={() => applyTemplate(tpl)}
                      style={styles.templateChip}
                    >
                      <Text style={styles.templateText}>{tpl.title}</Text>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
            ) : null}

            <View style={styles.section}>
              <Text style={styles.sectionLabel}>HABIT NAME</Text>
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder="e.g. 20m Zone 2 Cardio"
                placeholderTextColor={Colors.textMuted}
                style={styles.input}
              />
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionLabel}>WHY / CUE (OPTIONAL)</Text>
              <TextInput
                value={description}
                onChangeText={setDescription}
                placeholder="e.g. Right after morning coffee"
                placeholderTextColor={Colors.textMuted}
                style={styles.input}
              />
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionLabel}>CATEGORY</Text>
              <View style={styles.chipWrap}>
                {CATEGORIES.map((cat) => {
                  const meta = CategoryMeta[cat];
                  const active = category === cat;
                  return (
                    <Pressable
                      key={cat}
                      onPress={() => setCategory(cat)}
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
              <Text style={styles.sectionLabel}>TIME OF DAY</Text>
              <View style={styles.chipWrap}>
                {TIMES.map((t) => {
                  const active = timeOfDay === t;
                  return (
                    <Pressable
                      key={t}
                      onPress={() => setTimeOfDay(t)}
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          active && styles.chipTextActive,
                        ]}
                      >
                        {t.charAt(0).toUpperCase() + t.slice(1)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionLabel}>TRACKING STYLE</Text>
              <View style={styles.segmentRow}>
                <Pressable
                  onPress={() => setTargetType('binary')}
                  style={[
                    styles.segmentBtn,
                    targetType === 'binary' && styles.segmentActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.segmentText,
                      targetType === 'binary' && styles.segmentTextActive,
                    ]}
                  >
                    Done / Not Done
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setTargetType('count');
                    if (unit === 'done') setUnit('min');
                    if (targetValue === '1') setTargetValue('20');
                    if (stepAmount === '1') setStepAmount('5');
                  }}
                  style={[
                    styles.segmentBtn,
                    targetType === 'count' && styles.segmentActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.segmentText,
                      targetType === 'count' && styles.segmentTextActive,
                    ]}
                  >
                    Measurable Target
                  </Text>
                </Pressable>
              </View>

              {targetType === 'count' ? (
                <View style={styles.countRow}>
                  <View style={styles.countCol}>
                    <Text style={styles.miniLabel}>Target</Text>
                    <TextInput
                      value={targetValue}
                      onChangeText={setTargetValue}
                      keyboardType="numeric"
                      style={styles.input}
                    />
                  </View>
                  <View style={styles.countCol}>
                    <Text style={styles.miniLabel}>Step +</Text>
                    <TextInput
                      value={stepAmount}
                      onChangeText={setStepAmount}
                      keyboardType="numeric"
                      style={styles.input}
                    />
                  </View>
                  <View style={styles.countCol}>
                    <Text style={styles.miniLabel}>Unit</Text>
                    <TextInput
                      value={unit}
                      onChangeText={setUnit}
                      placeholder="min / ml"
                      placeholderTextColor={Colors.textMuted}
                      style={styles.input}
                    />
                  </View>
                </View>
              ) : null}
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionLabel}>SCHEDULE DAYS</Text>
              <View style={styles.daysRow}>
                {[0, 1, 2, 3, 4, 5, 6].map((day) => {
                  const active = frequencyDays.includes(day);
                  return (
                    <Pressable
                      key={day}
                      onPress={() => toggleDay(day)}
                      style={[
                        styles.dayBubble,
                        active && styles.dayBubbleActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.dayBubbleText,
                          active && styles.dayBubbleTextActive,
                        ]}
                      >
                        {getWeekdayShort(day).slice(0, 2)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.reminderCard}>
              <View style={styles.reminderHeader}>
                <View style={styles.labelRow}>
                  <Bell size={16} color={Colors.pulseEmerald} />
                  <Text style={styles.reminderTitle}>Android Reminder</Text>
                </View>
                <Switch
                  value={reminderEnabled}
                  onValueChange={setReminderEnabled}
                  trackColor={{
                    false: Colors.bgHighlight,
                    true: Colors.pulseEmeraldSoft,
                  }}
                  thumbColor={
                    reminderEnabled ? Colors.pulseEmerald : Colors.textSecondary
                  }
                />
              </View>

              {reminderEnabled ? (
                <View style={styles.chipWrap}>
                  {REMINDER_PRESETS.map((preset) => (
                    <Pressable
                      key={preset}
                      onPress={() => setReminderTime(preset)}
                      style={[
                        styles.chip,
                        reminderTime === preset && styles.chipActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          reminderTime === preset && styles.chipTextActive,
                        ]}
                      >
                        {preset}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              ) : null}
            </View>

            {errorText ? <Text style={styles.errorText}>{errorText}</Text> : null}

            <Pressable onPress={handleSubmit} style={styles.saveBtn}>
              <Text style={styles.saveBtnText}>
                {initialHabit ? 'Save Changes' : 'Create Habit'}
              </Text>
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
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSubtle,
  },
  headerTitle: {
    color: Colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
  },
  scrollBody: {
    padding: Spacing.xl,
    paddingBottom: Spacing.xxxl,
    gap: Spacing.lg,
  },
  section: {
    gap: Spacing.sm,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionLabel: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.9,
  },
  templateRow: {
    gap: Spacing.sm,
  },
  templateChip: {
    backgroundColor: Colors.bgElevated,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radii.pill,
  },
  templateText: {
    color: Colors.kineticCyanBright,
    fontSize: 12,
    fontWeight: '600',
  },
  input: {
    backgroundColor: Colors.bgElevated,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    color: Colors.textPrimary,
    fontSize: 15,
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
  segmentRow: {
    flexDirection: 'row',
    backgroundColor: Colors.bgElevated,
    borderRadius: Radii.md,
    padding: 4,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: Spacing.sm + 2,
    borderRadius: Radii.sm,
    alignItems: 'center',
  },
  segmentActive: {
    backgroundColor: Colors.bgHighlight,
  },
  segmentText: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  segmentTextActive: {
    color: Colors.textPrimary,
  },
  countRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.xs,
  },
  countCol: {
    flex: 1,
    gap: 4,
  },
  miniLabel: {
    color: Colors.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  daysRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
  },
  dayBubble: {
    flex: 1,
    height: 38,
    borderRadius: Radii.sm,
    backgroundColor: Colors.bgElevated,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayBubbleActive: {
    backgroundColor: Colors.pulseEmeraldSoft,
    borderColor: Colors.pulseEmerald,
  },
  dayBubbleText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  dayBubbleTextActive: {
    color: Colors.pulseEmerald,
  },
  reminderCard: {
    backgroundColor: Colors.bgElevated,
    borderRadius: Radii.md,
    padding: Spacing.md,
    gap: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
  },
  reminderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  reminderTitle: {
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: '600',
  },
  errorText: {
    color: Colors.electricCoral,
    fontSize: 13,
    fontWeight: '600',
  },
  saveBtn: {
    backgroundColor: Colors.pulseEmerald,
    borderRadius: Radii.md,
    paddingVertical: Spacing.md + 3,
    alignItems: 'center',
    marginTop: Spacing.xs,
  },
  saveBtnText: {
    color: Colors.bgCanvas,
    fontSize: 15,
    fontWeight: '800',
  },
});
