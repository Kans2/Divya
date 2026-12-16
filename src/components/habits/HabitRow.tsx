import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Check, Flame, Minus, Plus } from 'lucide-react-native';
import { CategoryMeta, Colors, Radii, Spacing } from '../../theme/tokens';
import { Habit } from '../../types/models';
import { CategoryIcon } from '../common/CategoryIcon';

interface HabitRowProps {
  habit: Habit;
  progress: number;
  streakDays: number;
  onToggle: () => void;
  onIncrement?: (delta: number) => void;
  onPressDetail?: () => void;
}

export const HabitRow: React.FC<HabitRowProps> = ({
  habit,
  progress,
  streakDays,
  onToggle,
  onIncrement,
  onPressDetail,
}) => {
  const meta = CategoryMeta[habit.category];
  const completed = progress >= habit.targetValue;
  const ratio = Math.min(1, Math.max(0, progress / Math.max(1, habit.targetValue)));

  return (
    <Pressable
      onPress={onPressDetail ?? onToggle}
      android_ripple={{ color: 'rgba(255, 255, 255, 0.06)' }}
      style={[
        styles.container,
        completed && styles.containerCompleted,
      ]}
      testID={`habit-row-${habit.id}`}
    >
      <View style={styles.topRow}>
        <View style={[styles.iconBox, { backgroundColor: meta.softBg }]}>
          <CategoryIcon name={meta.iconName} size={18} color={meta.color} />
        </View>

        <View style={styles.content}>
          <View style={styles.titleLine}>
            <Text
              style={[styles.title, completed && styles.titleCompleted]}
              numberOfLines={1}
            >
              {habit.title}
            </Text>
          </View>

          <View style={styles.metaLine}>
            <Text style={[styles.categoryLabel, { color: meta.color }]}>
              {meta.label}
            </Text>
            <Text style={styles.dot}>•</Text>
            <Text style={styles.timeLabel}>
              {habit.targetType === 'count'
                ? `${progress.toLocaleString()} / ${habit.targetValue.toLocaleString()} ${habit.unit}`
                : habit.timeOfDay.charAt(0).toUpperCase() + habit.timeOfDay.slice(1)}
            </Text>
            {streakDays > 0 ? (
              <View style={styles.streakBadge}>
                <Flame size={11} color={Colors.solarAmber} />
                <Text style={styles.streakText}>{streakDays}d</Text>
              </View>
            ) : null}
          </View>
        </View>

        {habit.targetType === 'count' && onIncrement ? (
          <View style={styles.stepper}>
            <Pressable
              onPress={() => onIncrement(-habit.stepAmount)}
              style={styles.stepBtn}
              hitSlop={6}
              accessibilityLabel={`Decrease ${habit.title}`}
            >
              <Minus size={14} color={Colors.textSecondary} />
            </Pressable>
            <Pressable
              onPress={() => onIncrement(habit.stepAmount)}
              style={[
                styles.stepBtn,
                completed ? styles.stepBtnDone : styles.stepBtnPlus,
              ]}
              hitSlop={6}
              accessibilityLabel={`Increase ${habit.title}`}
            >
              {completed ? (
                <Check size={14} color={Colors.bgCanvas} strokeWidth={3} />
              ) : (
                <Plus size={14} color={Colors.bgCanvas} strokeWidth={2.8} />
              )}
            </Pressable>
          </View>
        ) : (
          <Pressable
            onPress={onToggle}
            hitSlop={8}
            accessibilityLabel={`Toggle ${habit.title}`}
            testID={`habit-toggle-${habit.id}`}
            style={[
              styles.checkBtn,
              completed && {
                backgroundColor: Colors.pulseEmerald,
                borderColor: Colors.pulseEmerald,
              },
            ]}
          >
            {completed ? (
              <Check size={16} color={Colors.bgCanvas} strokeWidth={3} />
            ) : null}
          </Pressable>
        )}
      </View>

      {habit.targetType === 'count' ? (
        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              {
                width: `${Math.round(ratio * 100)}%`,
                backgroundColor: completed ? Colors.pulseEmerald : meta.color,
              },
            ]}
          />
        </View>
      ) : null}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.bgSurface,
    borderRadius: Radii.md,
    padding: Spacing.md + 2,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    marginBottom: Spacing.sm + 2,
  },
  containerCompleted: {
    borderColor: 'rgba(16, 185, 129, 0.30)',
    backgroundColor: 'rgba(16, 185, 129, 0.05)',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: Radii.sm + 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    gap: 3,
  },
  titleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  title: {
    color: Colors.textPrimary,
    fontSize: 15,
    fontWeight: '600',
  },
  titleCompleted: {
    color: Colors.textPrimary,
  },
  metaLine: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 5,
  },
  categoryLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  dot: {
    color: Colors.textMuted,
    fontSize: 12,
  },
  timeLabel: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: Colors.solarAmberSoft,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: Radii.pill,
  },
  streakText: {
    color: Colors.solarAmber,
    fontSize: 11,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  checkBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: Colors.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stepBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: Colors.bgHighlight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnPlus: {
    backgroundColor: Colors.kineticCyanBright,
  },
  stepBtnDone: {
    backgroundColor: Colors.pulseEmerald,
  },
  progressTrack: {
    height: 5,
    borderRadius: 3,
    backgroundColor: Colors.bgHighlight,
    marginTop: Spacing.sm + 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
});
