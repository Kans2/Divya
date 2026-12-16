# HabitPulse – AI-Powered Habit & Fitness Tracker (Android)

HabitPulse is a production-ready, Android-first React Native application built with TypeScript, custom SVG biometric charts, structured Gemini AI coaching with `.env` configuration, an AI Workout Generator, and a live workout timer player.

## Environment Configuration (`.env`)
Add your Google Gemini API key to `.env` in the project root (excluded from Git via `.gitignore`, template provided in `.env.example`):

```dotenv
EXPO_PUBLIC_GEMINI_API_KEY=your_gemini_api_key_here
EXPO_PUBLIC_GEMINI_MODEL=gemini-2.5-flash
```

- When `EXPO_PUBLIC_GEMINI_API_KEY` is set (or overridden inside **Insights -> Gemini API Key**), Pulse AI uses **multi-turn Gemini 2.5 Flash structured JSON actions** to audit logs, generate custom workouts, and create habits in one tap.
- When no key is configured or offline, Pulse AI runs via its built-in **On-Device Biometric Engine** seamlessly.

## Features
- **Pulse Readiness Dashboard (`Today`)**: Triple concentric SVG progress rings (Habits %, Active Burn kcal, Hydration %), quick `+250ml Water` / `+1k Steps` / Sleep toggles, AI Daily Briefing, and one-tap habit check-ins.
- **Habits & Consistency Matrix (`Habits`)**: 12-week SVG completion heatmap, category filtering, 28-day interactive habit detail sheet, streak tracking, and template-assisted habit builder.
- **Fitness Studio & AI Workout Generator (`Fitness`)**: One-tap AI routine builder (focus, duration, equipment, custom notes), custom workout builder, live elapsed workout clock, automatic rest countdown timer with haptic cues, and set-by-set tracking.
- **Pulse AI Coach (`AI Coach`)**: Structured deep biometric audit (`AI Audit`) and multi-turn conversational coach that outputs one-tap *"Add Habit"* and *"Save & Start Workout"* action cards.
- **Insights & Android Controls (`Insights`)**: 7D/30D habit & calorie bar charts, dynamically unlocked achievement badges, Android daily notification channel scheduling, and JSON backup preview.

## Running & Production Builds (Android)
```bash
# 1. Install dependencies
npm install

# 2. Start Metro bundler (Expo Go on phone or emulator)
npm start

# 3. Build & run natively on Android emulator or USB device
npm run android

# 4. Production Release APK / AAB (local Gradle with R8 & resource shrinking)
npm run android:apk
npm run android:aab

# Or build in the cloud with EAS (see eas.json)
npx eas build --platform android --profile preview     # APK
npx eas build --platform android --profile production  # Play Store AAB
```

## Verification
```bash
npm run typecheck
npm test
npm run export:android
```
