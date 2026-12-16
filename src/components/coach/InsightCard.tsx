import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AlertTriangle, CheckCircle2, Sparkles, TrendingUp } from 'lucide-react-native';
import { Colors, Radii, Spacing } from '../../theme/tokens';
import { CoachActionPayload, CoachInsight } from '../../types/models';

interface InsightCardProps {
  insight: CoachInsight;
  applied: boolean;
  onApplyAction: (insightId: string, action: CoachActionPayload) => void;
}

export const InsightCard: React.FC<InsightCardProps> = ({
  insight,
  applied,
  onApplyAction,
}) => {
  const accent =
    insight.severity === 'warning'
      ? Colors.solarAmber
      : insight.severity === 'positive'
      ? Colors.pulseEmerald
      : Colors.kineticCyanBright;

  const soft =
    insight.severity === 'warning'
      ? Colors.solarAmberSoft
      : insight.severity === 'positive'
      ? Colors.pulseEmeraldSoft
      : Colors.kineticCyanSoft;

  const renderIcon = () => {
    if (insight.severity === 'warning') {
      return <AlertTriangle size={17} color={accent} />;
    }
    if (insight.severity === 'positive') {
      return <TrendingUp size={17} color={accent} />;
    }
    return <Sparkles size={17} color={accent} />;
  };

  return (
    <View style={[styles.card, { borderLeftColor: accent, borderLeftWidth: 3 }]}>
      <View style={styles.header}>
        <View style={[styles.iconBox, { backgroundColor: soft }]}>
          {renderIcon()}
        </View>
        <Text style={styles.title}>{insight.title}</Text>
      </View>

      <Text style={styles.summary}>{insight.summary}</Text>
      <Text style={styles.rationale}>{insight.rationale}</Text>

      {insight.action ? (
        <Pressable
          onPress={() => onApplyAction(insight.id, insight.action!)}
          disabled={applied && insight.action.type === 'add_habit'}
          style={[
            styles.actionBtn,
            { backgroundColor: applied && insight.action.type === 'add_habit' ? Colors.bgHighlight : soft },
          ]}
        >
          {applied && insight.action.type === 'add_habit' ? (
            <>
              <CheckCircle2 size={15} color={Colors.pulseEmerald} />
              <Text style={[styles.actionText, { color: Colors.pulseEmerald }]}>
                Added to Routine
              </Text>
            </>
          ) : (
            <Text style={[styles.actionText, { color: accent }]}>
              {insight.action.label}
            </Text>
          )}
        </Pressable>
      ) : null}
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
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm + 2,
  },
  iconBox: {
    width: 32,
    height: 32,
    borderRadius: Radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    color: Colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
    flex: 1,
  },
  summary: {
    color: Colors.textPrimary,
    fontSize: 13,
    lineHeight: 19,
  },
  rationale: {
    color: Colors.textSecondary,
    fontSize: 12,
    lineHeight: 17,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: Spacing.sm + 2,
    paddingHorizontal: Spacing.md,
    borderRadius: Radii.md,
    marginTop: Spacing.xs,
    alignSelf: 'flex-start',
  },
  actionText: {
    fontSize: 12,
    fontWeight: '800',
  },
});
