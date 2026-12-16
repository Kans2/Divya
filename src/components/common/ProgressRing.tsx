import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Colors } from '../../theme/tokens';

interface TriplePulseRingsProps {
  size?: number;
  pulseScore: number;
  habitRatio: number;
  moveRatio: number;
  hydrationRatio: number;
}

export const TriplePulseRings: React.FC<TriplePulseRingsProps> = ({
  size = 154,
  pulseScore,
  habitRatio,
  moveRatio,
  hydrationRatio,
}) => {
  const center = size / 2;
  const strokeWidth = 10;
  const gap = 4;

  const r1 = center - strokeWidth / 2 - 2;
  const r2 = r1 - strokeWidth - gap;
  const r3 = r2 - strokeWidth - gap;

  const rings = [
    { radius: r1, ratio: habitRatio, color: Colors.pulseEmerald, track: 'rgba(16, 185, 129, 0.16)' },
    { radius: r2, ratio: moveRatio, color: Colors.electricCoral, track: 'rgba(244, 63, 94, 0.16)' },
    { radius: r3, ratio: hydrationRatio, color: Colors.kineticCyanBright, track: 'rgba(34, 211, 238, 0.16)' },
  ];

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Svg width={size} height={size}>
        {rings.map((ring, idx) => {
          const circumference = 2 * Math.PI * ring.radius;
          const clamped = Math.min(1, Math.max(0.03, ring.ratio));
          const dashOffset = circumference * (1 - clamped);
          return (
            <React.Fragment key={idx}>
              <Circle
                cx={center}
                cy={center}
                r={ring.radius}
                stroke={ring.track}
                strokeWidth={strokeWidth}
                fill="none"
              />
              <Circle
                cx={center}
                cy={center}
                r={ring.radius}
                stroke={ring.color}
                strokeWidth={strokeWidth}
                strokeDasharray={`${circumference} ${circumference}`}
                strokeDashoffset={dashOffset}
                strokeLinecap="round"
                fill="none"
                rotation="-90"
                origin={`${center}, ${center}`}
              />
            </React.Fragment>
          );
        })}
      </Svg>
      <View style={styles.centerContent}>
        <Text style={styles.scoreText}>{pulseScore}</Text>
        <Text style={styles.scoreLabel}>PULSE</Text>
      </View>
    </View>
  );
};

interface SingleRingProps {
  size?: number;
  strokeWidth?: number;
  ratio: number;
  color: string;
  label?: string;
}

export const SingleRing: React.FC<SingleRingProps> = ({
  size = 54,
  strokeWidth = 5,
  ratio,
  color,
  label,
}) => {
  const center = size / 2;
  const radius = center - strokeWidth / 2 - 1;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(1, Math.max(0, ratio));
  const dashOffset = circumference * (1 - clamped);

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Svg width={size} height={size}>
        <Circle
          cx={center}
          cy={center}
          r={radius}
          stroke={Colors.bgHighlight}
          strokeWidth={strokeWidth}
          fill="none"
        />
        <Circle
          cx={center}
          cy={center}
          r={radius}
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={dashOffset}
          strokeLinecap="round"
          fill="none"
          rotation="-90"
          origin={`${center}, ${center}`}
        />
      </Svg>
      {label ? (
        <View style={styles.centerContent}>
          <Text style={styles.smallLabel}>{label}</Text>
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerContent: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreText: {
    color: Colors.textPrimary,
    fontSize: 28,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    lineHeight: 32,
  },
  scoreLabel: {
    color: Colors.textSecondary,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.5,
  },
  smallLabel: {
    color: Colors.textPrimary,
    fontSize: 11,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
});
