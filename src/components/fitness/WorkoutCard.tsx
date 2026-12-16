import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Clock, Flame, Play, Trash2 } from 'lucide-react-native';
import { Colors, Radii, Spacing, WorkoutCategoryMeta } from '../../theme/tokens';
import { WorkoutTemplate } from '../../types/models';
import { BadgePill } from '../common/BadgePill';

interface WorkoutCardProps {
  template: WorkoutTemplate;
  onStart: (templateId: string) => void;
  onDelete?: (templateId: string) => void;
  compact?: boolean;
}

export const WorkoutCard: React.FC<WorkoutCardProps> = ({
  template,
  onStart,
  onDelete,
  compact = false,
}) => {
  const catMeta = WorkoutCategoryMeta[template.category];

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <View style={styles.badges}>
          <BadgePill
            label={catMeta.label}
            color={catMeta.color}
            backgroundColor={catMeta.softBg}
          />
          <BadgePill
            label={template.difficulty}
            color={Colors.textSecondary}
            backgroundColor={Colors.bgHighlight}
          />
        </View>
        {template.isCustom && onDelete ? (
          <Pressable onPress={() => onDelete(template.id)} hitSlop={8}>
            <Trash2 size={16} color={Colors.textMuted} />
          </Pressable>
        ) : null}
      </View>

      <Text style={styles.title}>{template.title}</Text>
      {!compact ? (
        <Text style={styles.subtitle} numberOfLines={2}>
          {template.subtitle}
        </Text>
      ) : null}

      <View style={styles.metaRow}>
        <View style={styles.metaItem}>
          <Clock size={14} color={Colors.kineticCyanBright} />
          <Text style={styles.metaText}>{template.estimatedMinutes} min</Text>
        </View>
        <View style={styles.metaItem}>
          <Flame size={14} color={Colors.solarAmber} />
          <Text style={styles.metaText}>~{template.estimatedCalories} kcal</Text>
        </View>
        <Text style={styles.exerciseCount}>
          {template.exercises.length} exercises
        </Text>
      </View>

      <View style={styles.bottomRow}>
        <View style={styles.musclesWrap}>
          {template.targetMuscles.slice(0, 3).map((m, idx) => (
            <Text key={idx} style={styles.muscleTag}>
              {m}
            </Text>
          ))}
        </View>

        <Pressable
          onPress={() => onStart(template.id)}
          android_ripple={{ color: 'rgba(0,0,0,0.2)' }}
          style={[styles.startBtn, { backgroundColor: catMeta.color }]}
          testID={`start-workout-${template.id}`}
        >
          <Play size={14} color={Colors.bgCanvas} fill={Colors.bgCanvas} />
          <Text style={styles.startText}>Start</Text>
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.bgSurface,
    borderRadius: Radii.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    gap: Spacing.sm + 2,
    marginBottom: Spacing.md,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  badges: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  title: {
    color: Colors.textPrimary,
    fontSize: 17,
    fontWeight: '700',
  },
  subtitle: {
    color: Colors.textSecondary,
    fontSize: 13,
    lineHeight: 18,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  metaText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  exerciseCount: {
    color: Colors.textMuted,
    fontSize: 12,
    marginLeft: 'auto',
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.xs,
    gap: Spacing.sm,
  },
  musclesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    flex: 1,
  },
  muscleTag: {
    color: Colors.textMuted,
    fontSize: 11,
    backgroundColor: Colors.bgElevated,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radii.sm,
  },
  startBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm + 2,
    borderRadius: Radii.pill,
  },
  startText: {
    color: Colors.bgCanvas,
    fontSize: 13,
    fontWeight: '800',
  },
});
