import React from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Bell, Calendar, Edit3, Flame, Trash2, Trophy, X } from 'lucide-react-native';
import {
  calculateHabitStreak,
  isHabitCompleted,
  isHabitScheduledOn,
} from '../../services/analytics';
import { CategoryMeta, Colors, Radii, Spacing } from '../../theme/tokens';
import { Habit, HabitLogMap } from '../../types/models';
import { getRecentDateRange, parseDateISO, toDateISO } from '../../utils/date';
import { BadgePill } from '../common/BadgePill';
import { CategoryIcon } from '../common/CategoryIcon';

interface HabitDetailModalProps {
  habit: Habit | null;
  habitLogs: HabitLogMap;
  onClose: () => void;
  onToggleDate: (habitId: string, dateISO: string) => void;
  onEdit: (habit: Habit) => void;
  onDelete: (habitId: string) => void;
}

export const HabitDetailModal: React.FC<HabitDetailModalProps> = ({
  habit,
  habitLogs,
  onClose,
  onToggleDate,
  onEdit,
  onDelete,
}) => {
  if (!habit) return null;

  const meta = CategoryMeta[habit.category];
  const today = toDateISO();
  const streak = calculateHabitStreak(habit, habitLogs, today);
  const last28 = getRecentDateRange(28, today);

  const handleDelete = () => {
    Alert.alert(
      'Delete Habit',
      `Remove "${habit.title}" and stop tracking future check-ins?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            onDelete(habit.id);
            onClose();
          },
        },
      ]
    );
  };

  return (
    <Modal
      visible={Boolean(habit)}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View style={[styles.iconBox, { backgroundColor: meta.softBg }]}>
                <CategoryIcon name={meta.iconName} size={20} color={meta.color} />
              </View>
              <View style={styles.titleWrap}>
                <Text style={styles.title} numberOfLines={1}>
                  {habit.title}
                </Text>
                <BadgePill
                  label={meta.label}
                  color={meta.color}
                  backgroundColor={meta.softBg}
                />
              </View>
            </View>
            <Pressable onPress={onClose} hitSlop={10}>
              <X size={22} color={Colors.textSecondary} />
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.body}
          >
            {habit.description ? (
              <Text style={styles.description}>{habit.description}</Text>
            ) : null}

            <View style={styles.statsGrid}>
              <View style={styles.statCard}>
                <Flame size={18} color={Colors.solarAmber} />
                <Text style={styles.statValue}>{streak.current}d</Text>
                <Text style={styles.statLabel}>Current Streak</Text>
              </View>
              <View style={styles.statCard}>
                <Trophy size={18} color={Colors.pulseEmerald} />
                <Text style={styles.statValue}>{streak.best}d</Text>
                <Text style={styles.statLabel}>Best Streak</Text>
              </View>
              <View style={styles.statCard}>
                <Calendar size={18} color={Colors.kineticCyanBright} />
                <Text style={styles.statValue}>{streak.totalCompletions}</Text>
                <Text style={styles.statLabel}>Completions</Text>
              </View>
            </View>

            <View style={styles.calendarBox}>
              <View style={styles.calendarHeader}>
                <Text style={styles.sectionTitle}>28-Day Check-In Matrix</Text>
                <Text style={styles.calendarHint}>Tap any day to toggle</Text>
              </View>
              <View style={styles.matrixGrid}>
                {last28.map((dateISO) => {
                  const done = isHabitCompleted(habit, habitLogs, dateISO);
                  const scheduled = isHabitScheduledOn(habit, dateISO);
                  const dayNum = parseDateISO(dateISO).getDate();
                  const isToday = dateISO === today;

                  return (
                    <Pressable
                      key={dateISO}
                      onPress={() => onToggleDate(habit.id, dateISO)}
                      style={[
                        styles.dayCell,
                        done && styles.dayCellDone,
                        !scheduled && !done && styles.dayCellOff,
                        isToday && styles.dayCellToday,
                      ]}
                    >
                      <Text
                        style={[
                          styles.dayCellText,
                          done && styles.dayCellTextDone,
                        ]}
                      >
                        {dayNum}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.infoRow}>
              <Bell size={16} color={Colors.textSecondary} />
              <Text style={styles.infoText}>
                {habit.reminderEnabled && habit.reminderTime
                  ? `Daily Android reminder scheduled at ${habit.reminderTime}`
                  : 'Notifications disabled for this habit'}
              </Text>
            </View>

            <View style={styles.actionsRow}>
              <Pressable
                onPress={() => {
                  onClose();
                  onEdit(habit);
                }}
                style={styles.editBtn}
              >
                <Edit3 size={16} color={Colors.textPrimary} />
                <Text style={styles.editBtnText}>Edit Habit</Text>
              </Pressable>
              <Pressable onPress={handleDelete} style={styles.deleteBtn}>
                <Trash2 size={16} color={Colors.electricCoral} />
                <Text style={styles.deleteBtnText}>Delete</Text>
              </Pressable>
            </View>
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
    maxHeight: '86%',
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
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    flex: 1,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleWrap: {
    flex: 1,
    gap: 4,
  },
  title: {
    color: Colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
  },
  body: {
    padding: Spacing.xl,
    gap: Spacing.lg,
    paddingBottom: Spacing.xxxl,
  },
  description: {
    color: Colors.textSecondary,
    fontSize: 14,
    lineHeight: 20,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.bgElevated,
    borderRadius: Radii.md,
    padding: Spacing.md,
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
  },
  statValue: {
    color: Colors.textPrimary,
    fontSize: 20,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  statLabel: {
    color: Colors.textSecondary,
    fontSize: 11,
  },
  calendarBox: {
    backgroundColor: Colors.bgElevated,
    borderRadius: Radii.md,
    padding: Spacing.lg,
    gap: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
  },
  calendarHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  calendarHint: {
    color: Colors.textMuted,
    fontSize: 11,
  },
  matrixGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  dayCell: {
    width: '12%',
    aspectRatio: 1,
    borderRadius: Radii.sm,
    backgroundColor: Colors.bgHighlight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCellDone: {
    backgroundColor: Colors.pulseEmerald,
  },
  dayCellOff: {
    opacity: 0.45,
  },
  dayCellToday: {
    borderWidth: 1.5,
    borderColor: Colors.kineticCyanBright,
  },
  dayCellText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  dayCellTextDone: {
    color: Colors.bgCanvas,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.bgElevated,
    padding: Spacing.md,
    borderRadius: Radii.md,
  },
  infoText: {
    color: Colors.textSecondary,
    fontSize: 13,
    flex: 1,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  editBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.bgHighlight,
    paddingVertical: Spacing.md + 2,
    borderRadius: Radii.md,
  },
  editBtnText: {
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.electricCoralSoft,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md + 2,
    borderRadius: Radii.md,
  },
  deleteBtnText: {
    color: Colors.electricCoral,
    fontSize: 14,
    fontWeight: '700',
  },
});
