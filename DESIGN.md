# HabitPulse Design & Architecture

## Visual System ("Biometric Pulse Dark")
- **Canvas**: `#090D16` (Obsidian OLED dark surface)
- **Elevated Cards**: `#111827` / `#172033` with `1px` `rgba(148, 163, 184, 0.14)` hairlines
- **Pulse Accents**:
  - Emerald (`#10B981`): Habit completion & streaks
  - Cyan (`#22D3EE`): AI Coach, hydration & recovery
  - Coral (`#F43F5E`): Active calories & strength/HIIT output
  - Amber (`#F59E0B`): Streak flames & intensity metrics
  - Violet (`#8B5CF6`): Sleep & long-horizon analytics

## Architecture
- `src/types/models.ts`: Typed domain contracts for habits, daily metrics, workout templates/sessions, AI insights, and user profile.
- `src/storage/`: AsyncStorage persistence (`habitpulse_state_v1`) + deterministic 21-day seed generator (`buildSeedState`).
- `src/services/analytics.ts`: Timezone-safe streak engine, Pulse Score weighting (`45% habits + 30% move + 15% hydration + 10% sleep`), 12-week heatmap matrix, and milestone evaluator.
- `src/services/aiCoach.ts`: Local pattern analyzer + conversational coaching engine with optional Gemini 2.5 Flash upgrade when an API key is configured in Profile settings.
- `src/services/notifications.ts`: Android high-importance notification channel (`habitpulse-reminders`) and daily reminder scheduler.
- `src/context/AppContext.tsx`: Unified reactive state provider syncing hydration/step habits with biometric cards and global active workout player modal.
