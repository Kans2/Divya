import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Bot, RefreshCw, RotateCcw, Send, Sparkles } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CoachChatBubble } from '../components/coach/CoachChatBubble';
import { InsightCard } from '../components/coach/InsightCard';
import { PulseCard } from '../components/common/PulseCard';
import { useApp } from '../context/AppContext';
import {
  generateCoachInsights,
  generateSmartCoachInsights,
} from '../services/aiCoach';
import { Colors, Radii, Spacing } from '../theme/tokens';
import { CoachActionPayload, CoachInsight } from '../types/models';

type CoachTab = 'insights' | 'chat';

const QUICK_PROMPTS = [
  'Build 20m dumbbell fat burn',
  'Analyze my week',
  'Why am I breaking streaks?',
  'Suggest a recovery workout',
];

export const CoachScreen: React.FC = () => {
  const {
    state,
    todayISO,
    aiKeySource,
    isCoachTyping,
    sendCoachMessage,
    clearCoachChat,
    applyCoachAction,
  } = useApp();

  const [tab, setTab] = useState<CoachTab>('insights');
  const [input, setInput] = useState('');
  const [toast, setToast] = useState('');
  const [isAuditing, setIsAuditing] = useState(false);
  const [auditedInsights, setAuditedInsights] = useState<CoachInsight[] | null>(
    null
  );
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const localInsights = useMemo(
    () => generateCoachInsights(state, todayISO),
    [state, todayISO]
  );

  // Clear stale deep audit cache whenever underlying habits/sessions change significantly
  useEffect(() => {
    setAuditedInsights(null);
  }, [state.habits.length, state.workoutSessions.length, aiKeySource]);

  const displayedInsights = auditedInsights ?? localInsights;

  const modeBadgeLabel =
    aiKeySource === 'env'
      ? 'Gemini • .env'
      : aiKeySource === 'profile'
      ? 'Gemini • Key'
      : 'On-Device AI';

  const handleAction = (id: string, payload: CoachActionPayload) => {
    const msg = applyCoachAction(id, payload);
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const handleDeepAudit = async () => {
    if (isAuditing) return;
    setIsAuditing(true);
    try {
      const res = await generateSmartCoachInsights(state, todayISO);
      setAuditedInsights(res.insights);
      setToast(
        res.source === 'gemini_ai'
          ? 'Gemini deep audit complete'
          : 'Biometric audit refreshed'
      );
      setTimeout(() => setToast(''), 2500);
    } finally {
      setIsAuditing(false);
    }
  };

  const handleSend = async (textOverride?: string) => {
    const query = (textOverride ?? input).trim();
    if (!query || isCoachTyping) return;
    if (!textOverride) setInput('');
    setTab('chat');
    await sendCoachMessage(query);
    setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 100);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.kicker}>ADAPTIVE INTELLIGENCE</Text>
          <Text style={styles.title}>Pulse AI Coach</Text>
        </View>

        <View style={styles.headerRight}>
          {tab === 'chat' ? (
            <Pressable
              onPress={clearCoachChat}
              style={styles.resetIconBtn}
              accessibilityLabel="Clear chat"
              hitSlop={6}
            >
              <RotateCcw size={15} color={Colors.textSecondary} />
            </Pressable>
          ) : null}
          <View style={styles.modePill}>
            <Bot size={13} color={Colors.kineticCyanBright} />
            <Text style={styles.modeText}>{modeBadgeLabel}</Text>
          </View>
        </View>
      </View>

      <View style={styles.segmentContainer}>
        <Pressable
          onPress={() => setTab('insights')}
          style={[styles.segmentBtn, tab === 'insights' && styles.segmentActive]}
        >
          <Text
            style={[
              styles.segmentText,
              tab === 'insights' && styles.segmentTextActive,
            ]}
          >
            Smart Insights ({displayedInsights.length})
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setTab('chat')}
          style={[styles.segmentBtn, tab === 'chat' && styles.segmentActive]}
        >
          <Text
            style={[
              styles.segmentText,
              tab === 'chat' && styles.segmentTextActive,
            ]}
          >
            Coach Chat
          </Text>
        </Pressable>
      </View>

      {toast ? (
        <View style={styles.toast}>
          <Sparkles size={14} color={Colors.pulseEmerald} />
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      ) : null}

      {tab === 'insights' ? (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <PulseCard elevated style={styles.bannerCard}>
            <View style={styles.bannerTop}>
              <Text style={styles.bannerTitle}>Biometric Pattern Engine</Text>
              <Pressable
                onPress={handleDeepAudit}
                disabled={isAuditing}
                style={styles.auditBtn}
              >
                {isAuditing ? (
                  <ActivityIndicator size="small" color={Colors.kineticCyanBright} />
                ) : (
                  <RefreshCw size={12} color={Colors.kineticCyanBright} />
                )}
                <Text style={styles.auditBtnText}>
                  {isAuditing ? 'Auditing...' : 'AI Audit'}
                </Text>
              </Pressable>
            </View>
            <Text style={styles.bannerSub}>
              Detects weekday/weekend consistency drops, hydration deficits, and
              recovery gaps with one-tap routine &amp; workout actions.
            </Text>
          </PulseCard>

          {displayedInsights.map((ins) => (
            <InsightCard
              key={ins.id}
              insight={ins}
              applied={state.appliedActionIds.includes(ins.id)}
              onApplyAction={handleAction}
            />
          ))}

          <Pressable
            onPress={() => setTab('chat')}
            style={styles.chatPromptCta}
          >
            <Sparkles size={16} color={Colors.bgCanvas} />
            <Text style={styles.chatPromptText}>Ask Pulse AI Anything</Text>
          </Pressable>
        </ScrollView>
      ) : (
        <KeyboardAvoidingView
          style={styles.chatContainer}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={Platform.OS === 'android' ? 16 : 0}
        >
          <ScrollView
            ref={scrollRef}
            style={styles.chatScroll}
            contentContainerStyle={styles.chatContent}
            showsVerticalScrollIndicator={false}
            onContentSizeChange={() =>
              scrollRef.current?.scrollToEnd({ animated: true })
            }
          >
            {state.coachMessages.map((m) => (
              <CoachChatBubble
                key={m.id}
                message={m}
                appliedActionIds={state.appliedActionIds}
                onApplyAction={handleAction}
              />
            ))}

            {isCoachTyping ? (
              <View style={styles.typingRow}>
                <ActivityIndicator size="small" color={Colors.kineticCyanBright} />
                <Text style={styles.typingText}>Pulse AI is analyzing your logs...</Text>
              </View>
            ) : null}
          </ScrollView>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.quickPromptsBar}
            contentContainerStyle={styles.quickPromptsContent}
          >
            {QUICK_PROMPTS.map((q) => (
              <Pressable
                key={q}
                onPress={() => handleSend(q)}
                style={styles.promptChip}
              >
                <Text style={styles.promptChipText}>{q}</Text>
              </Pressable>
            ))}
          </ScrollView>

          <View style={styles.composerRow}>
            <TextInput
              value={input}
              onChangeText={setInput}
              placeholder="Ask for workouts, habit stacks, or recovery..."
              placeholderTextColor={Colors.textMuted}
              style={styles.composerInput}
              onSubmitEditing={() => handleSend()}
              returnKeyType="send"
            />
            <Pressable
              onPress={() => handleSend()}
              disabled={!input.trim() || isCoachTyping}
              style={[
                styles.sendBtn,
                (!input.trim() || isCoachTyping) && styles.sendBtnDisabled,
              ]}
              accessibilityLabel="Send message"
            >
              <Send size={17} color={Colors.bgCanvas} />
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.bgCanvas,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  resetIconBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.bgSurface,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kicker: {
    color: Colors.kineticCyanBright,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
  },
  title: {
    color: Colors.textPrimary,
    fontSize: 24,
    fontWeight: '800',
  },
  modePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.kineticCyanSoft,
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radii.pill,
  },
  modeText: {
    color: Colors.kineticCyanBright,
    fontSize: 11,
    fontWeight: '700',
  },
  segmentContainer: {
    flexDirection: 'row',
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.md,
    backgroundColor: Colors.bgSurface,
    padding: 4,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: Spacing.sm + 2,
    borderRadius: Radii.sm,
    alignItems: 'center',
  },
  segmentActive: {
    backgroundColor: Colors.bgElevated,
  },
  segmentText: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '700',
  },
  segmentTextActive: {
    color: Colors.textPrimary,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.sm,
    backgroundColor: Colors.pulseEmeraldSoft,
    borderColor: Colors.pulseEmerald,
    borderWidth: 1,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  toastText: {
    color: Colors.pulseEmerald,
    fontSize: 12,
    fontWeight: '700',
  },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xxxl,
  },
  bannerCard: {
    marginBottom: Spacing.md,
    gap: 6,
  },
  bannerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  bannerTitle: {
    color: Colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  auditBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.kineticCyanSoft,
    paddingHorizontal: Spacing.sm + 4,
    paddingVertical: 5,
    borderRadius: Radii.pill,
  },
  auditBtnText: {
    color: Colors.kineticCyanBright,
    fontSize: 11,
    fontWeight: '800',
  },
  bannerSub: {
    color: Colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
  },
  chatPromptCta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.kineticCyanBright,
    paddingVertical: Spacing.md + 2,
    borderRadius: Radii.md,
    marginTop: Spacing.xs,
  },
  chatPromptText: {
    color: Colors.bgCanvas,
    fontSize: 14,
    fontWeight: '800',
  },
  chatContainer: {
    flex: 1,
  },
  chatScroll: {
    flex: 1,
  },
  chatContent: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
  },
  typingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.sm,
  },
  typingText: {
    color: Colors.textSecondary,
    fontSize: 12,
  },
  quickPromptsBar: {
    maxHeight: 44,
    marginBottom: Spacing.sm,
  },
  quickPromptsContent: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.sm,
    alignItems: 'center',
  },
  promptChip: {
    backgroundColor: Colors.bgSurface,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    paddingHorizontal: Spacing.md,
    paddingVertical: 7,
    borderRadius: Radii.pill,
  },
  promptChipText: {
    color: Colors.kineticCyanBright,
    fontSize: 12,
    fontWeight: '600',
  },
  composerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
    paddingTop: Spacing.xs,
  },
  composerInput: {
    flex: 1,
    backgroundColor: Colors.bgSurface,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    borderRadius: Radii.pill,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    color: Colors.textPrimary,
    fontSize: 14,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.pulseEmerald,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: {
    opacity: 0.45,
  },
});
