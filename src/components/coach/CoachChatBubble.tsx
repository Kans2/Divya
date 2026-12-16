import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Bot, CheckCircle2, Dumbbell, Sparkles } from 'lucide-react-native';
import { Colors, Radii, Spacing } from '../../theme/tokens';
import { CoachActionPayload, CoachMessage } from '../../types/models';

interface CoachChatBubbleProps {
  message: CoachMessage;
  appliedActionIds: string[];
  onApplyAction: (actionId: string, payload: CoachActionPayload) => void;
}

function renderFormattedText(text: string, isUser: boolean) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <Text style={isUser ? styles.textUser : styles.textAssistant}>
      {parts.map((part, idx) => {
        if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
          return (
            <Text key={idx} style={styles.boldText}>
              {part.slice(2, -2)}
            </Text>
          );
        }
        return part;
      })}
    </Text>
  );
}

export const CoachChatBubble: React.FC<CoachChatBubbleProps> = ({
  message,
  appliedActionIds,
  onApplyAction,
}) => {
  const isUser = message.role === 'user';
  const applied = appliedActionIds.includes(message.id);
  const canRepeat = message.action?.type === 'start_workout';

  return (
    <View
      style={[
        styles.wrapper,
        isUser ? styles.wrapperUser : styles.wrapperAssistant,
      ]}
    >
      {!isUser ? (
        <View style={styles.avatarRow}>
          <View style={styles.avatar}>
            <Bot size={14} color={Colors.bgCanvas} />
          </View>
          <Text style={styles.senderLabel}>
            {message.source === 'gemini_ai' ? 'Pulse AI • Gemini' : 'Pulse AI'}
          </Text>
        </View>
      ) : null}

      <View
        style={[
          styles.bubble,
          isUser ? styles.bubbleUser : styles.bubbleAssistant,
        ]}
      >
        {renderFormattedText(message.text, isUser)}

        {message.action?.type === 'create_workout' && message.action.workout ? (
          <View style={styles.previewBox}>
            <View style={styles.previewHeader}>
              <Dumbbell size={13} color={Colors.electricCoral} />
              <Text style={styles.previewTitle} numberOfLines={1}>
                {message.action.workout.title}
              </Text>
            </View>
            <Text style={styles.previewMeta}>
              {message.action.workout.exercises.length} exercises •{' '}
              {message.action.workout.estimatedMinutes}m • ~
              {message.action.workout.estimatedCalories} kcal
            </Text>
          </View>
        ) : null}

        {message.action?.type === 'add_habit' && message.action.habit ? (
          <View style={styles.previewBox}>
            <Text style={styles.previewTitle} numberOfLines={1}>
              Habit: {message.action.habit.title}
            </Text>
            <Text style={styles.previewMeta}>
              {message.action.habit.category.toUpperCase()} •{' '}
              {message.action.habit.timeOfDay}
              {message.action.habit.reminderEnabled &&
              message.action.habit.reminderTime
                ? ` • ${message.action.habit.reminderTime}`
                : ''}
            </Text>
          </View>
        ) : null}

        {message.action ? (
          <Pressable
            onPress={() => onApplyAction(message.id, message.action!)}
            disabled={applied && !canRepeat}
            style={[
              styles.actionBtn,
              applied && !canRepeat && styles.actionBtnDone,
            ]}
          >
            {applied && !canRepeat ? (
              <>
                <CheckCircle2 size={14} color={Colors.pulseEmerald} />
                <Text style={styles.appliedText}>Applied</Text>
              </>
            ) : (
              <>
                <Sparkles size={14} color={Colors.bgCanvas} />
                <Text style={styles.actionText}>{message.action.label}</Text>
              </>
            )}
          </Pressable>
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: Spacing.md,
    maxWidth: '90%',
  },
  wrapperUser: {
    alignSelf: 'flex-end',
  },
  wrapperAssistant: {
    alignSelf: 'flex-start',
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  avatar: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.kineticCyanBright,
    alignItems: 'center',
    justifyContent: 'center',
  },
  senderLabel: {
    color: Colors.kineticCyanBright,
    fontSize: 11,
    fontWeight: '700',
  },
  bubble: {
    borderRadius: Radii.lg,
    paddingHorizontal: Spacing.md + 2,
    paddingVertical: Spacing.md,
  },
  bubbleUser: {
    backgroundColor: Colors.pulseEmerald,
    borderBottomRightRadius: 4,
  },
  bubbleAssistant: {
    backgroundColor: Colors.bgSurface,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    borderBottomLeftRadius: 4,
  },
  textUser: {
    color: Colors.bgCanvas,
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
  },
  textAssistant: {
    color: Colors.textPrimary,
    fontSize: 14,
    lineHeight: 20,
  },
  boldText: {
    fontWeight: '800',
  },
  previewBox: {
    marginTop: Spacing.sm + 2,
    backgroundColor: Colors.bgElevated,
    borderRadius: Radii.md,
    padding: Spacing.sm + 2,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    gap: 2,
  },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  previewTitle: {
    color: Colors.textPrimary,
    fontSize: 12,
    fontWeight: '700',
    flex: 1,
  },
  previewMeta: {
    color: Colors.textSecondary,
    fontSize: 11,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.kineticCyanBright,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radii.pill,
    alignSelf: 'flex-start',
    marginTop: Spacing.sm + 2,
  },
  actionBtnDone: {
    backgroundColor: Colors.pulseEmeraldSoft,
    borderWidth: 1,
    borderColor: Colors.pulseEmerald,
  },
  actionText: {
    color: Colors.bgCanvas,
    fontSize: 12,
    fontWeight: '800',
  },
  appliedText: {
    color: Colors.pulseEmerald,
    fontSize: 12,
    fontWeight: '800',
  },
});
