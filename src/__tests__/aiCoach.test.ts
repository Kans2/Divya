import {
  generateAiWorkoutRoutine,
  generateCoachInsights,
  generateDailyBriefing,
  generateSmartCoachInsights,
  getAiKeySource,
  getConfiguredApiKey,
  respondToCoachPrompt,
} from '../services/aiCoach';
import { buildSeedState } from '../storage/seedData';

describe('Pulse AI Coach Engine', () => {
  const refDate = '2026-12-16';
  const originalEnvKey = process.env.EXPO_PUBLIC_GEMINI_API_KEY;
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    process.env.EXPO_PUBLIC_GEMINI_API_KEY = originalEnvKey;
    globalThis.fetch = originalFetch;
  });

  it('resolves Gemini API key priority (profile override > .env > local)', () => {
    const state = buildSeedState(refDate);
    delete process.env.EXPO_PUBLIC_GEMINI_API_KEY;
    state.profile.geminiApiKey = '';
    expect(getAiKeySource(state.profile)).toBe('local');
    expect(getConfiguredApiKey(state.profile)).toBe('');

    process.env.EXPO_PUBLIC_GEMINI_API_KEY = 'env-test-key';
    expect(getAiKeySource(state.profile)).toBe('env');
    expect(getConfiguredApiKey(state.profile)).toBe('env-test-key');

    state.profile.geminiApiKey = 'profile-override-key';
    expect(getAiKeySource(state.profile)).toBe('profile');
    expect(getConfiguredApiKey(state.profile)).toBe('profile-override-key');
  });

  it('generates daily briefing with recommended workout template', () => {
    const state = buildSeedState(refDate);
    const briefing = generateDailyBriefing(state, refDate);
    expect(briefing.headline.length).toBeGreaterThan(4);
    expect(briefing.body.length).toBeGreaterThan(10);
    expect(briefing.recommendedTemplate).not.toBeNull();
  });

  it('detects actionable patterns in user logs', () => {
    const state = buildSeedState(refDate);
    const insights = generateCoachInsights(state, refDate);
    expect(insights.length).toBeGreaterThanOrEqual(2);
    const hasActionable = insights.some((i) => Boolean(i.action));
    expect(hasActionable).toBe(true);
  });

  it('synthesizes local custom workouts and biometric audits offline', async () => {
    delete process.env.EXPO_PUBLIC_GEMINI_API_KEY;
    const state = buildSeedState(refDate);

    const auditReply = await respondToCoachPrompt(
      'Analyze my week',
      state,
      refDate
    );
    expect(auditReply.role).toBe('assistant');
    expect(auditReply.source).toBe('local_ai');
    expect(auditReply.text).toContain('7-Day Biometric Audit');

    const buildWorkoutReply = await respondToCoachPrompt(
      'Build a 25m dumbbell fat loss workout',
      state,
      refDate
    );
    expect(buildWorkoutReply.action?.type).toBe('create_workout');
    expect(buildWorkoutReply.action?.workout?.exercises.length).toBeGreaterThanOrEqual(3);

    const routine = await generateAiWorkoutRoutine(
      { focus: 'strength', durationMinutes: 25, equipment: 'dumbbells' },
      state,
      refDate
    );
    expect(routine.source).toBe('local_ai');
    expect(routine.template.exercises.length).toBeGreaterThanOrEqual(3);
  });

  it('parses structured Gemini JSON actions when .env API key is present', async () => {
    process.env.EXPO_PUBLIC_GEMINI_API_KEY = 'fake-env-key';
    const state = buildSeedState(refDate);

    globalThis.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: JSON.stringify({
                    reply: 'Here is a custom 15-minute core finisher tailored to your readiness.',
                    actionType: 'create_workout',
                    actionLabel: 'Save & Start Core Finisher',
                    workout: {
                      title: 'AI Core Finisher',
                      subtitle: 'Quick anti-rotation core block',
                      category: 'core',
                      difficulty: 'intermediate',
                      estimatedMinutes: 15,
                      estimatedCalories: 115,
                      targetMuscles: ['Core'],
                      exercises: [
                        {
                          name: 'Hollow Hold',
                          muscleGroup: 'core',
                          sets: 3,
                          reps: '30s',
                          weightKg: 0,
                          restSeconds: 25,
                        },
                      ],
                    },
                  }),
                },
              ],
            },
          },
        ],
      }),
    }) as unknown as typeof fetch;

    const msg = await respondToCoachPrompt(
      'Create a 15m core finisher',
      state,
      refDate
    );
    expect(msg.source).toBe('gemini_ai');
    expect(msg.action?.type).toBe('create_workout');
    expect(msg.action?.workout?.title).toBe('AI Core Finisher');

    const audit = await generateSmartCoachInsights(state, refDate);
    expect(audit.insights.length).toBeGreaterThanOrEqual(1);
  });
});
