import { Platform } from 'react-native';

type HapticImpact = 'light' | 'medium' | 'heavy';
type HapticNotice = 'success' | 'warning' | 'error';

let HapticsModule: typeof import('expo-haptics') | null = null;

function getHaptics(): typeof import('expo-haptics') | null {
  if (HapticsModule) return HapticsModule;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    HapticsModule = require('expo-haptics');
    return HapticsModule;
  } catch {
    return null;
  }
}

export function triggerImpact(style: HapticImpact = 'light'): void {
  if (Platform.OS === 'web') return;
  const Haptics = getHaptics();
  if (!Haptics) return;
  const map = {
    light: Haptics.ImpactFeedbackStyle.Light,
    medium: Haptics.ImpactFeedbackStyle.Medium,
    heavy: Haptics.ImpactFeedbackStyle.Heavy,
  };
  Haptics.impactAsync(map[style]).catch(() => undefined);
}

export function triggerNotificationHaptic(type: HapticNotice = 'success'): void {
  if (Platform.OS === 'web') return;
  const Haptics = getHaptics();
  if (!Haptics) return;
  const map = {
    success: Haptics.NotificationFeedbackType.Success,
    warning: Haptics.NotificationFeedbackType.Warning,
    error: Haptics.NotificationFeedbackType.Error,
  };
  Haptics.notificationAsync(map[type]).catch(() => undefined);
}
