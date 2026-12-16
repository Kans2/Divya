import { HabitTimeOfDay } from '../types/models';

const WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

export function toDateISO(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateISO(dateISO: string): Date {
  const [y, m, d] = dateISO.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

export function addDays(dateISO: string, delta: number): string {
  const d = parseDateISO(dateISO);
  d.setDate(d.getDate() + delta);
  return toDateISO(d);
}

export function getRecentDateRange(days: number, endDateISO: string = toDateISO()): string[] {
  const result: string[] = [];
  for (let i = days - 1; i >= 0; i--) {
    result.push(addDays(endDateISO, -i));
  }
  return result;
}

export function getWeekdayIndex(dateISO: string): number {
  return parseDateISO(dateISO).getDay();
}

export function getWeekdayShort(dayIndex: number): string {
  return WEEKDAYS_SHORT[((dayIndex % 7) + 7) % 7];
}

export function formatDisplayDate(dateISO: string): string {
  const d = parseDateISO(dateISO);
  return `${WEEKDAYS_SHORT[d.getDay()]}, ${MONTHS_SHORT[d.getMonth()]} ${d.getDate()}`;
}

export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${hrs}h ${String(mins).padStart(2, '0')}m`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatMinutes(totalSeconds: number): string {
  return `${Math.max(1, Math.round(totalSeconds / 60))}m`;
}

export function getTimeOfDayBucket(date: Date = new Date()): Exclude<HabitTimeOfDay, 'anytime'> {
  const hour = date.getHours();
  if (hour < 12) return 'morning';
  if (hour < 17) return 'afternoon';
  return 'evening';
}

export function getGreeting(date: Date = new Date()): string {
  const bucket = getTimeOfDayBucket(date);
  if (bucket === 'morning') return 'Good morning';
  if (bucket === 'afternoon') return 'Good afternoon';
  return 'Good evening';
}
