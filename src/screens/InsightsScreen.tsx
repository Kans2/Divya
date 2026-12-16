import React, { useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Bell, Database, KeyRound, RotateCcw, Trash2, X } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CategoryIcon } from '../components/common/CategoryIcon';
import { PulseCard } from '../components/common/PulseCard';
import { WeeklyBarChart } from '../components/common/WeeklyBarChart';
import { useApp } from '../context/AppContext';
import {
  buildDailyChartSeries,
  evaluateAchievements,
} from '../services/analytics';
import { sendTestPulseNotification } from '../services/notifications';
import { serializeBackupJson } from '../storage/repository';
import { Colors, Radii, Spacing } from '../theme/tokens';
import { FitnessGoal } from '../types/models';

const GOALS: { key: FitnessGoal; label: string }[] = [
  { key: 'fat_loss', label: 'Fat Loss' },
  { key: 'muscle_gain', label: 'Muscle Gain' },
  { key: 'endurance', label: 'Endurance' },
  { key: 'consistency', label: 'Consistency' },
];

export const InsightsScreen: React.FC = () => {
  const {
    state,
    todayISO,
    aiKeySource,
    updateProfile,
    resetToDemoData,
    clearAllData,
  } = useApp();

  const [rangeDays, setRangeDays] = useState<7 | 30>(7);
  const [backupJson, setBackupJson] = useState<string | null>(null);
  const [showKey, setShowKey] = useState(false);

  const series = useMemo(
    () => buildDailyChartSeries(state, rangeDays, todayISO),
    [state, rangeDays, todayISO]
  );

  const achievements = useMemo(
    () => evaluateAchievements(state, todayISO),
    [state, todayISO]
  );

  const handleTestNotification = async () => {
    const ok = await sendTestPulseNotification();
    if (!ok) {
      Alert.alert(
        'Reminders Configured',
        'Android notifications are enabled in profile preferences. On physical Android devices with notification permission granted, daily reminders trigger at your scheduled habit times.'
      );
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.kicker}>ANALYTICS & SETTINGS</Text>
            <Text style={styles.title}>Insights &amp; Profile</Text>
          </View>

          <View style={styles.rangeSwitch}>
            {[7, 30].map((d) => (
              <Pressable
                key={d}
                onPress={() => setRangeDays(d as 7 | 30)}
                style={[
                  styles.rangeBtn,
                  rangeDays === d && styles.rangeBtnActive,
                ]}
              >
                <Text
                  style={[
                    styles.rangeText,
                    rangeDays === d && styles.rangeTextActive,
                  ]}
                >
                  {d}D
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <PulseCard style={styles.chartCard}>
          <Text style={styles.cardTitle}>
            Habit Completion Rate ({rangeDays} Days)
          </Text>
          <WeeklyBarChart
            data={series.map((p) => ({
              label: p.label,
              value: p.habitPercent,
            }))}
            maxValue={100}
            barColor={Colors.pulseEmerald}
            unit="%"
          />
        </PulseCard>

        <PulseCard style={styles.chartCard}>
          <Text style={styles.cardTitle}>
            Daily Active Burn ({rangeDays} Days)
          </Text>
          <WeeklyBarChart
            data={series.map((p) => ({
              label: p.label,
              value: p.calories,
            }))}
            barColor={Colors.electricCoral}
            unit=" kcal"
          />
        </PulseCard>

        <Text style={styles.sectionTitle}>Milestones &amp; Badges</Text>
        <View style={styles.badgeGrid}>
          {achievements.map((ach) => (
            <PulseCard
              key={ach.id}
              style={[
                styles.achCard,
                ach.unlocked && {
                  borderColor: ach.accent,
                  backgroundColor: Colors.bgElevated,
                },
              ]}
            >
              <View style={styles.achTop}>
                <View
                  style={[
                    styles.achIcon,
                    {
                      backgroundColor: ach.unlocked
                        ? 'rgba(16, 185, 129, 0.16)'
                        : Colors.bgHighlight,
                    },
                  ]}
                >
                  <CategoryIcon
                    name={ach.icon}
                    size={16}
                    color={ach.unlocked ? ach.accent : Colors.textMuted}
                  />
                </View>
                <Text
                  style={[
                    styles.achProgress,
                    ach.unlocked && { color: ach.accent },
                  ]}
                >
                  {ach.progressLabel}
                </Text>
              </View>

              <Text style={styles.achTitle}>{ach.title}</Text>
              <Text style={styles.achDesc} numberOfLines={2}>
                {ach.description}
              </Text>

              <View style={styles.achTrack}>
                <View
                  style={[
                    styles.achFill,
                    {
                      width: `${Math.round(ach.progress * 100)}%`,
                      backgroundColor: ach.unlocked
                        ? ach.accent
                        : Colors.textMuted,
                    },
                  ]}
                />
              </View>
            </PulseCard>
          ))}
        </View>

        <Text style={styles.sectionTitle}>Athlete Profile &amp; Targets</Text>
        <PulseCard style={styles.settingsCard}>
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>DISPLAY NAME</Text>
            <TextInput
              value={state.profile.name}
              onChangeText={(txt) => updateProfile({ name: txt })}
              placeholder="Your name"
              placeholderTextColor={Colors.textMuted}
              style={styles.input}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.fieldLabel}>PRIMARY FITNESS GOAL</Text>
            <View style={styles.chipWrap}>
              {GOALS.map((g) => {
                const active = state.profile.goal === g.key;
                return (
                  <Pressable
                    key={g.key}
                    onPress={() => updateProfile({ goal: g.key })}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        active && styles.chipTextActive,
                      ]}
                    >
                      {g.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.rowFields}>
            <View style={styles.halfField}>
              <Text style={styles.fieldLabel}>WATER GOAL (ML)</Text>
              <TextInput
                value={String(state.profile.dailyWaterGoalMl)}
                onChangeText={(v) =>
                  updateProfile({
                    dailyWaterGoalMl: Math.max(500, Number(v) || 2500),
                  })
                }
                keyboardType="numeric"
                style={styles.input}
              />
            </View>
            <View style={styles.halfField}>
              <Text style={styles.fieldLabel}>STEP GOAL</Text>
              <TextInput
                value={String(state.profile.dailyStepGoal)}
                onChangeText={(v) =>
                  updateProfile({
                    dailyStepGoal: Math.max(1000, Number(v) || 8000),
                  })
                }
                keyboardType="numeric"
                style={styles.input}
              />
            </View>
          </View>

          <View style={styles.rowFields}>
            <View style={styles.halfField}>
              <Text style={styles.fieldLabel}>WEIGHT UNIT</Text>
              <View style={styles.unitToggle}>
                {(['kg', 'lb'] as const).map((u) => (
                  <Pressable
                    key={u}
                    onPress={() => updateProfile({ weightUnit: u })}
                    style={[
                      styles.unitBtn,
                      state.profile.weightUnit === u && styles.unitBtnActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.unitText,
                        state.profile.weightUnit === u && styles.unitTextActive,
                      ]}
                    >
                      {u.toUpperCase()}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={styles.halfField}>
              <Text style={styles.fieldLabel}>WORKOUTS / WEEK</Text>
              <TextInput
                value={String(state.profile.weeklyWorkoutGoal)}
                onChangeText={(v) =>
                  updateProfile({
                    weeklyWorkoutGoal: Math.min(7, Math.max(1, Number(v) || 4)),
                  })
                }
                keyboardType="numeric"
                style={styles.input}
              />
            </View>
          </View>
        </PulseCard>

        <Text style={styles.sectionTitle}>Android Reminders &amp; AI Key</Text>
        <PulseCard style={styles.settingsCard}>
          <View style={styles.switchRow}>
            <View style={styles.switchLabelWrap}>
              <Bell size={17} color={Colors.pulseEmerald} />
              <View style={{ flex: 1 }}>
                <Text style={styles.switchTitle}>Habit Reminder Channel</Text>
                <Text style={styles.switchSub}>
                  Schedules daily Android notifications for enabled habits
                </Text>
              </View>
            </View>
            <Switch
              value={state.profile.notificationsEnabled}
              onValueChange={(v) => updateProfile({ notificationsEnabled: v })}
              trackColor={{
                false: Colors.bgHighlight,
                true: Colors.pulseEmeraldSoft,
              }}
              thumbColor={
                state.profile.notificationsEnabled
                  ? Colors.pulseEmerald
                  : Colors.textSecondary
              }
            />
          </View>

          <Pressable onPress={handleTestNotification} style={styles.secondaryBtn}>
            <Bell size={15} color={Colors.kineticCyanBright} />
            <Text style={styles.secondaryBtnText}>Trigger Test Notification</Text>
          </Pressable>

          <View style={styles.field}>
            <View style={styles.keyHeader}>
              <View style={styles.keyLabelRow}>
                <KeyRound size={13} color={Colors.kineticCyanBright} />
                <Text style={styles.fieldLabel}>
                  GEMINI API KEY (
                  {aiKeySource === 'env'
                    ? 'ACTIVE FROM .ENV'
                    : aiKeySource === 'profile'
                    ? 'CUSTOM OVERRIDE'
                    : 'OFFLINE AI'}
                  )
                </Text>
              </View>
              <Pressable onPress={() => setShowKey((s) => !s)}>
                <Text style={styles.toggleLink}>
                  {showKey ? 'Hide' : 'Show'}
                </Text>
              </Pressable>
            </View>
            <TextInput
              value={state.profile.geminiApiKey ?? ''}
              onChangeText={(txt) => updateProfile({ geminiApiKey: txt.trim() })}
              placeholder={
                aiKeySource === 'env'
                  ? 'Using EXPO_PUBLIC_GEMINI_API_KEY from .env (optional override)'
                  : 'Set in .env or paste key here for live Gemini AI'
              }
              placeholderTextColor={Colors.textMuted}
              secureTextEntry={!showKey}
              autoCapitalize="none"
              style={styles.input}
            />
          </View>
        </PulseCard>

        <Text style={styles.sectionTitle}>Data Management</Text>
        <PulseCard style={styles.settingsCard}>
          <Pressable
            onPress={() => setBackupJson(serializeBackupJson(state))}
            style={styles.secondaryBtn}
          >
            <Database size={15} color={Colors.kineticCyanBright} />
            <Text style={styles.secondaryBtnText}>Preview JSON Backup</Text>
          </Pressable>

          <View style={styles.dangerRow}>
            <Pressable
              onPress={() =>
                Alert.alert(
                  'Restore Demo Data',
                  'Reload 21-day demo habits, workouts, and biometric metrics?',
                  [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Restore', onPress: resetToDemoData },
                  ]
                )
              }
              style={styles.resetBtn}
            >
              <RotateCcw size={15} color={Colors.solarAmber} />
              <Text style={styles.resetText}>Restore Demo</Text>
            </Pressable>

            <Pressable
              onPress={() =>
                Alert.alert(
                  'Clear All Data',
                  'Start completely fresh with zero habits and sessions?',
                  [
                    { text: 'Cancel', style: 'cancel' },
                    {
                      text: 'Clear All',
                      style: 'destructive',
                      onPress: clearAllData,
                    },
                  ]
                )
              }
              style={styles.clearBtn}
            >
              <Trash2 size={15} color={Colors.electricCoral} />
              <Text style={styles.clearText}>Start Fresh</Text>
            </Pressable>
          </View>
        </PulseCard>
      </ScrollView>

      <Modal
        visible={Boolean(backupJson)}
        animationType="slide"
        transparent
        onRequestClose={() => setBackupJson(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>HabitPulse JSON Export</Text>
              <Pressable onPress={() => setBackupJson(null)} hitSlop={8}>
                <X size={20} color={Colors.textSecondary} />
              </Pressable>
            </View>
            <ScrollView style={styles.jsonScroll}>
              <Text style={styles.jsonText} selectable>
                {backupJson}
              </Text>
            </ScrollView>
          </View>
        </View>
      </Modal>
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
    color: Colors.violetPulse,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
  },
  title: {
    color: Colors.textPrimary,
    fontSize: 24,
    fontWeight: '800',
  },
  rangeSwitch: {
    flexDirection: 'row',
    backgroundColor: Colors.bgSurface,
    padding: 3,
    borderRadius: Radii.pill,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
  },
  rangeBtn: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radii.pill,
  },
  rangeBtnActive: {
    backgroundColor: Colors.violetPulse,
  },
  rangeText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  rangeTextActive: {
    color: Colors.white,
  },
  chartCard: {
    marginBottom: Spacing.md,
    gap: Spacing.sm,
  },
  cardTitle: {
    color: Colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  sectionTitle: {
    color: Colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
    marginTop: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  badgeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  achCard: {
    width: '48.5%',
    padding: Spacing.md,
    gap: 6,
  },
  achTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  achIcon: {
    width: 30,
    height: 30,
    borderRadius: Radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  achProgress: {
    color: Colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  achTitle: {
    color: Colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  achDesc: {
    color: Colors.textSecondary,
    fontSize: 11,
    lineHeight: 15,
    minHeight: 30,
  },
  achTrack: {
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.bgHighlight,
    overflow: 'hidden',
    marginTop: 2,
  },
  achFill: {
    height: '100%',
  },
  settingsCard: {
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  field: {
    gap: 6,
  },
  fieldLabel: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.7,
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
    fontSize: 12,
    fontWeight: '700',
  },
  chipTextActive: {
    color: Colors.pulseEmerald,
  },
  rowFields: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  halfField: {
    flex: 1,
    gap: 6,
  },
  unitToggle: {
    flexDirection: 'row',
    backgroundColor: Colors.bgElevated,
    borderRadius: Radii.md,
    padding: 3,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
  },
  unitBtn: {
    flex: 1,
    paddingVertical: Spacing.sm + 1,
    alignItems: 'center',
    borderRadius: Radii.sm,
  },
  unitBtnActive: {
    backgroundColor: Colors.pulseEmerald,
  },
  unitText: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '700',
  },
  unitTextActive: {
    color: Colors.bgCanvas,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  switchLabelWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm + 2,
    flex: 1,
  },
  switchTitle: {
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  switchSub: {
    color: Colors.textSecondary,
    fontSize: 12,
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.bgElevated,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    paddingVertical: Spacing.md,
    borderRadius: Radii.md,
  },
  secondaryBtnText: {
    color: Colors.kineticCyanBright,
    fontSize: 13,
    fontWeight: '700',
  },
  keyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  keyLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  toggleLink: {
    color: Colors.kineticCyanBright,
    fontSize: 12,
    fontWeight: '700',
  },
  dangerRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  resetBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.solarAmberSoft,
    paddingVertical: Spacing.md,
    borderRadius: Radii.md,
  },
  resetText: {
    color: Colors.solarAmber,
    fontSize: 13,
    fontWeight: '700',
  },
  clearBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.electricCoralSoft,
    paddingVertical: Spacing.md,
    borderRadius: Radii.md,
  },
  clearText: {
    color: Colors.electricCoral,
    fontSize: 13,
    fontWeight: '700',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.85)',
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  modalCard: {
    backgroundColor: Colors.bgSurface,
    borderRadius: Radii.lg,
    maxHeight: '78%',
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSubtle,
  },
  modalTitle: {
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  jsonScroll: {
    padding: Spacing.lg,
  },
  jsonText: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontFamily: 'monospace',
  },
});
