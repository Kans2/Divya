import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';
import { HeatmapCell } from '../../services/analytics';
import { Colors, Spacing } from '../../theme/tokens';

interface HeatmapGridProps {
  matrix: HeatmapCell[][];
}

function getCellFill(cell: HeatmapCell): string {
  if (cell.isFuture || cell.scheduled === 0) return 'rgba(30, 41, 59, 0.38)';
  if (cell.ratio <= 0) return Colors.bgHighlight;
  if (cell.ratio < 0.4) return 'rgba(16, 185, 129, 0.30)';
  if (cell.ratio < 0.7) return 'rgba(16, 185, 129, 0.55)';
  if (cell.ratio < 0.95) return 'rgba(16, 185, 129, 0.80)';
  return Colors.pulseEmerald;
}

export const HeatmapGrid: React.FC<HeatmapGridProps> = ({ matrix }) => {
  const weeks = matrix.length;
  const cellSize = 15;
  const gap = 4;
  const width = weeks * (cellSize + gap) - gap;
  const height = 7 * (cellSize + gap) - gap;

  return (
    <View>
      <View style={styles.row}>
        <View style={styles.dayLabels}>
          <Text style={styles.dayText}>S</Text>
          <Text style={styles.dayText}>M</Text>
          <Text style={styles.dayText}>T</Text>
          <Text style={styles.dayText}>W</Text>
          <Text style={styles.dayText}>T</Text>
          <Text style={styles.dayText}>F</Text>
          <Text style={styles.dayText}>S</Text>
        </View>
        <Svg width={width} height={height}>
          {matrix.map((col, wIdx) =>
            col.map((cell, dIdx) => (
              <Rect
                key={`${wIdx}-${dIdx}`}
                x={wIdx * (cellSize + gap)}
                y={dIdx * (cellSize + gap)}
                width={cellSize}
                height={cellSize}
                rx={4}
                fill={getCellFill(cell)}
              />
            ))
          )}
        </Svg>
      </View>

      <View style={styles.legendRow}>
        <Text style={styles.legendText}>12-week consistency</Text>
        <View style={styles.legendSwatches}>
          <Text style={styles.legendText}>Less</Text>
          {[
            Colors.bgHighlight,
            'rgba(16, 185, 129, 0.30)',
            'rgba(16, 185, 129, 0.55)',
            'rgba(16, 185, 129, 0.80)',
            Colors.pulseEmerald,
          ].map((c, idx) => (
            <View key={idx} style={[styles.swatch, { backgroundColor: c }]} />
          ))}
          <Text style={styles.legendText}>More</Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dayLabels: {
    justifyContent: 'space-between',
    height: 7 * 15 + 6 * 4,
    marginRight: Spacing.sm,
    paddingVertical: 1,
  },
  dayText: {
    color: Colors.textMuted,
    fontSize: 10,
    fontWeight: '600',
    lineHeight: 14,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.md,
  },
  legendSwatches: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  swatch: {
    width: 10,
    height: 10,
    borderRadius: 3,
  },
  legendText: {
    color: Colors.textMuted,
    fontSize: 11,
  },
});
