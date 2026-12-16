import React, { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Sparkles, X } from 'lucide-react-native';
import { Colors, Radii, Spacing } from '../../theme/tokens';
import {
  WorkoutEquipment,
  WorkoutGenerationRequest,
} from '../../types/models';

interface AiWorkoutModalProps {
  visible: boolean;
  onClose: () => void;
  onGenerate: (req: WorkoutGenerationRequest) => Promise<void>;
}

const FOCUS_OPTIONS: { key: WorkoutGenerationRequest['focus']; label: string }[] = [
  { key: 'fat_loss', label: 'Fat Burn' },
  { key: 'strength', label: 'Strength' },
  { key: 'hiit', label: 'HIIT' },
  { key: 'core', label: 'Core' },
  { key: 'cardio', label: 'Cardio' },
  { key: 'mobility', label: 'Mobility' },
];

const DURATION_OPTIONS: (15 | 25 | 40)[] = [15, 25, 40];

const EQUIPMENT_OPTIONS: { key: WorkoutEquipment; label: string }[] = [
  { key: 'bodyweight', label: 'Bodyweight' },
  { key: 'dumbbells', label: 'Dumbbells' },
  { key: 'full_gym', label: 'Full Gym' },
];

export const AiWorkoutModal: React.FC<AiWorkoutModalProps> = ({
  visible,
  onClose,
  onGenerate,
}) => {
  const [focus, setFocus] = useState<WorkoutGenerationRequest['focus']>('fat_loss');
  const [durationMinutes, setDurationMinutes] = useState<15 | 25 | 40>(25);
  const [equipment, setEquipment] = useState<WorkoutEquipment>('dumbbells');
  const [customNotes, setCustomNotes] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (loading) return;
    setLoading(true);
    try {
      await onGenerate({
        focus,
        durationMinutes,
        equipment,
        customNotes: customNotes.trim() || undefined,
      });
      setCustomNotes('');
      onClose();
    } finally {
      setLoading(false);
    }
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
            <View style={styles.titleRow}>
              <Sparkles size={18} color={Colors.kineticCyanBright} />
              <Text style={styles.headerTitle}>AI Workout Generator</Text>
            </View>
            <Pressable onPress={onClose} hitSlop={10}>
              <X size={22} color={Colors.textSecondary} />
            </Pressable>
          </View>

          <ScrollView
            contentContainerStyle={styles.body}
            showsVerticalScrollIndicator={false}
          >
            <Text style={styles.intro}>
              Adapts sets, rest intervals, and target muscles to your recent
              training log and readiness.
            </Text>

            <View style={styles.section}>
              <Text style={styles.label}>TRAINING FOCUS</Text>
              <View style={styles.chipWrap}>
                {FOCUS_OPTIONS.map((item) => {
                  const active = focus === item.key;
                  return (
                    <Pressable
                      key={item.key}
                      onPress={() => setFocus(item.key)}
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          active && styles.chipTextActive,
                        ]}
                      >
                        {item.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.section}>
              <Text style={styles.label}>DURATION</Text>
              <View style={styles.chipWrap}>
                {DURATION_OPTIONS.map((d) => {
                  const active = durationMinutes === d;
                  return (
                    <Pressable
                      key={d}
                      onPress={() => setDurationMinutes(d)}
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          active && styles.chipTextActive,
                        ]}
                      >
                        {d} min
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.section}>
              <Text style={styles.label}>EQUIPMENT</Text>
              <View style={styles.chipWrap}>
                {EQUIPMENT_OPTIONS.map((eq) => {
                  const active = equipment === eq.key;
                  return (
                    <Pressable
                      key={eq.key}
                      onPress={() => setEquipment(eq.key)}
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          active && styles.chipTextActive,
                        ]}
                      >
                        {eq.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.section}>
              <Text style={styles.label}>CUSTOM PREFERENCES (OPTIONAL)</Text>
              <TextInput
                value={customNotes}
                onChangeText={setCustomNotes}
                placeholder="e.g. Low impact on knees, extra shoulder work"
                placeholderTextColor={Colors.textMuted}
                style={styles.input}
              />
            </View>

            <Pressable
              onPress={handleSubmit}
              disabled={loading}
              style={[styles.generateBtn, loading && { opacity: 0.7 }]}
            >
              {loading ? (
                <ActivityIndicator size="small" color={Colors.bgCanvas} />
              ) : (
                <>
                  <Sparkles size={16} color={Colors.bgCanvas} />
                  <Text style={styles.generateText}>
                    Generate &amp; Launch Session
                  </Text>
                </>
              )}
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
    backgroundColor: 'rgba(2, 6, 23, 0.80)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.bgSurface,
    borderTopLeftRadius: Radii.xl,
    borderTopRightRadius: Radii.xl,
    borderTopWidth: 1,
    borderColor: Colors.borderSubtle,
    maxHeight: '86%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.xl,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSubtle,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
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
  intro: {
    color: Colors.textSecondary,
    fontSize: 13,
    lineHeight: 19,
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
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  chip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 1,
    borderRadius: Radii.pill,
    backgroundColor: Colors.bgElevated,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
  },
  chipActive: {
    backgroundColor: Colors.kineticCyanSoft,
    borderColor: Colors.kineticCyanBright,
  },
  chipText: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '700',
  },
  chipTextActive: {
    color: Colors.kineticCyanBright,
  },
  input: {
    backgroundColor: Colors.bgElevated,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    color: Colors.textPrimary,
    fontSize: 14,
  },
  generateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.kineticCyanBright,
    borderRadius: Radii.md,
    paddingVertical: Spacing.md + 3,
    marginTop: Spacing.xs,
  },
  generateText: {
    color: Colors.bgCanvas,
    fontSize: 15,
    fontWeight: '800',
  },
});
