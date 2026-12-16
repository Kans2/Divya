import React from 'react';
import {
  Award,
  Brain,
  Droplets,
  Dumbbell,
  Flame,
  Moon,
  Sparkles,
  TrendingUp,
  Zap,
} from 'lucide-react-native';
import { Colors } from '../../theme/tokens';

interface CategoryIconProps {
  name: string;
  size?: number;
  color?: string;
}

export const CategoryIcon: React.FC<CategoryIconProps> = ({
  name,
  size = 18,
  color = Colors.textPrimary,
}) => {
  switch (name) {
    case 'Dumbbell':
      return <Dumbbell size={size} color={color} />;
    case 'Droplets':
      return <Droplets size={size} color={color} />;
    case 'Brain':
      return <Brain size={size} color={color} />;
    case 'Moon':
      return <Moon size={size} color={color} />;
    case 'Sparkles':
      return <Sparkles size={size} color={color} />;
    case 'Flame':
      return <Flame size={size} color={color} />;
    case 'Award':
      return <Award size={size} color={color} />;
    case 'TrendingUp':
      return <TrendingUp size={size} color={color} />;
    case 'Zap':
    default:
      return <Zap size={size} color={color} />;
  }
};
