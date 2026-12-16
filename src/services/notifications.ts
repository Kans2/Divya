import { Platform } from 'react-native';
import { Habit } from '../types/models';

let NotificationsModule: typeof import('expo-notifications') | null = null;

function getNotifications(): typeof import('expo-notifications') | null {
  if (NotificationsModule) return NotificationsModule;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    NotificationsModule = require('expo-notifications');
    return NotificationsModule;
  } catch {
    return null;
  }
}

export const HABIT_CHANNEL_ID = 'habitpulse-reminders';

export async function configureAndroidNotifications(): Promise<boolean> {
  const Notifications = getNotifications();
  if (!Notifications) return false;

  try {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(HABIT_CHANNEL_ID, {
        name: 'Habit & Workout Reminders',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 180, 100, 180],
        lightColor: '#10B981',
      });
    }

    const { status: existing } = await Notifications.getPermissionsAsync();
    if (existing === 'granted') return true;
    const { status } = await Notifications.requestPermissionsAsync();
    return status === 'granted';
  } catch {
    return false;
  }
}

export async function syncHabitReminders(
  habits: Habit[],
  enabled: boolean
): Promise<number> {
  const Notifications = getNotifications();
  if (!Notifications) return 0;

  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (!enabled) return 0;

    const granted = await configureAndroidNotifications();
    if (!granted) return 0;

    let scheduledCount = 0;
    for (const habit of habits) {
      if (habit.archived || !habit.reminderEnabled || !habit.reminderTime) {
        continue;
      }
      const [hStr, mStr] = habit.reminderTime.split(':');
      const hour = Number(hStr);
      const minute = Number(mStr);
      if (Number.isNaN(hour) || Number.isNaN(minute)) continue;

      await Notifications.scheduleNotificationAsync({
        content: {
          title: `HabitPulse: ${habit.title}`,
          body: habit.description || 'Keep your streak alive with a quick check-in!',
          sound: true,
          ...(Platform.OS === 'android' ? { channelId: HABIT_CHANNEL_ID } : {}),
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          hour,
          minute,
        },
      });
      scheduledCount++;
    }
    return scheduledCount;
  } catch {
    return 0;
  }
}

export async function sendTestPulseNotification(): Promise<boolean> {
  const Notifications = getNotifications();
  if (!Notifications) return false;

  try {
    const granted = await configureAndroidNotifications();
    if (!granted) return false;

    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'HabitPulse Ready',
        body: 'Android habit & workout reminders are active on this device.',
        ...(Platform.OS === 'android' ? { channelId: HABIT_CHANNEL_ID } : {}),
      },
      trigger: null,
    });
    return true;
  } catch {
    return false;
  }
}
