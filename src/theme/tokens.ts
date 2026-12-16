import { HabitCategory, WorkoutCategory } from '../types/models';

export const Colors = {
  bgCanvas: '#090D16',
  bgSurface: '#111827',
  bgElevated: '#172033',
  bgHighlight: '#1E293B',
  borderSubtle: 'rgba(148, 163, 184, 0.14)',
  borderActive: 'rgba(56, 189, 248, 0.4)',

  pulseEmerald: '#10B981',
  pulseEmeraldSoft: 'rgba(16, 185, 129, 0.16)',
  kineticCyan: '#06B6D4',
  kineticCyanBright: '#22D3EE',
  kineticCyanSoft: 'rgba(6, 182, 212, 0.16)',
  solarAmber: '#F59E0B',
  solarAmberSoft: 'rgba(245, 158, 11, 0.16)',
  electricCoral: '#F43F5E',
  electricCoralSoft: 'rgba(244, 63, 94, 0.16)',
  violetPulse: '#8B5CF6',
  violetPulseSoft: 'rgba(139, 92, 246, 0.16)',

  textPrimary: '#F8FAFC',
  textSecondary: '#94A3B8',
  textMuted: '#64748B',
  white: '#FFFFFF',
  black: '#000000',
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const Radii = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 22,
  pill: 999,
} as const;

export const CategoryMeta: Record<
  HabitCategory,
  { label: string; color: string; softBg: string; iconName: string }
> = {
  fitness: {
    label: 'Fitness',
    color: Colors.electricCoral,
    softBg: Colors.electricCoralSoft,
    iconName: 'Dumbbell',
  },
  nutrition: {
    label: 'Nutrition',
    color: Colors.kineticCyanBright,
    softBg: Colors.kineticCyanSoft,
    iconName: 'Droplets',
  },
  mindfulness: {
    label: 'Mindfulness',
    color: Colors.violetPulse,
    softBg: Colors.violetPulseSoft,
    iconName: 'Brain',
  },
  sleep: {
    label: 'Sleep',
    color: Colors.solarAmber,
    softBg: Colors.solarAmberSoft,
    iconName: 'Moon',
  },
  productivity: {
    label: 'Focus',
    color: Colors.pulseEmerald,
    softBg: Colors.pulseEmeraldSoft,
    iconName: 'Sparkles',
  },
};

export const WorkoutCategoryMeta: Record<
  WorkoutCategory,
  { label: string; color: string; softBg: string }
> = {
  strength: {
    label: 'Strength',
    color: Colors.electricCoral,
    softBg: Colors.electricCoralSoft,
  },
  hiit: {
    label: 'HIIT',
    color: Colors.solarAmber,
    softBg: Colors.solarAmberSoft,
  },
  cardio: {
    label: 'Cardio',
    color: Colors.kineticCyanBright,
    softBg: Colors.kineticCyanSoft,
  },
  mobility: {
    label: 'Mobility',
    color: Colors.pulseEmerald,
    softBg: Colors.pulseEmeraldSoft,
  },
  core: {
    label: 'Core',
    color: Colors.violetPulse,
    softBg: Colors.violetPulseSoft,
  },
};
