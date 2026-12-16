import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { Colors, Radii, Spacing } from '../../theme/tokens';

interface PulseCardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  elevated?: boolean;
  accentColor?: string;
}

export const PulseCard: React.FC<PulseCardProps> = ({
  children,
  style,
  elevated = false,
  accentColor,
}) => {
  return (
    <View
      style={[
        styles.card,
        elevated && styles.elevated,
        accentColor ? { borderColor: accentColor } : null,
        style,
      ]}
    >
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.bgSurface,
    borderRadius: Radii.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
  },
  elevated: {
    backgroundColor: Colors.bgElevated,
  },
});
