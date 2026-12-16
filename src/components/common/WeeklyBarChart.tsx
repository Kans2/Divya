import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Line, Rect, Text as SvgText } from 'react-native-svg';
import { Colors, Spacing } from '../../theme/tokens';

export interface BarChartDatum {
  label: string;
  value: number;
}

interface WeeklyBarChartProps {
  data: BarChartDatum[];
  maxValue?: number;
  barColor: string;
  unit?: string;
  height?: number;
}

export const WeeklyBarChart: React.FC<WeeklyBarChartProps> = ({
  data,
  maxValue,
  barColor,
  unit = '',
  height = 140,
}) => {
  const chartWidth = 310;
  const chartHeight = height;
  const topPad = 18;
  const bottomPad = 24;
  const plotHeight = chartHeight - topPad - bottomPad;

  const computedMax =
    maxValue ?? Math.max(10, ...data.map((d) => d.value));

  const count = Math.max(1, data.length);
  const slotWidth = chartWidth / count;
  const barWidth = Math.min(26, Math.max(8, slotWidth * 0.56));

  // Show fewer x-axis labels cleanly when plotting 30+ bars
  const labelStride = count > 14 ? 5 : count > 8 ? 2 : 1;

  return (
    <View style={styles.wrapper}>
      <Svg
        width="100%"
        height={chartHeight}
        viewBox={`0 0 ${chartWidth} ${chartHeight}`}
      >
        {[0.5, 1].map((fraction, idx) => {
          const y = topPad + plotHeight * (1 - fraction);
          return (
            <Line
              key={idx}
              x1={0}
              x2={chartWidth}
              y1={y}
              y2={y}
              stroke={Colors.borderSubtle}
              strokeDasharray="4 4"
              strokeWidth={1}
            />
          );
        })}

        {data.map((item, idx) => {
          const ratio = Math.min(1, Math.max(0, item.value / computedMax));
          const h = Math.max(item.value > 0 ? 5 : 2, ratio * plotHeight);
          const x = idx * slotWidth + (slotWidth - barWidth) / 2;
          const y = topPad + plotHeight - h;
          const showLabel = idx % labelStride === 0 || idx === count - 1;

          return (
            <React.Fragment key={idx}>
              <Rect
                x={x}
                y={topPad}
                width={barWidth}
                height={plotHeight}
                rx={barWidth / 2}
                fill="rgba(30, 41, 59, 0.35)"
              />
              <Rect
                x={x}
                y={y}
                width={barWidth}
                height={h}
                rx={barWidth / 2}
                fill={item.value > 0 ? barColor : Colors.bgHighlight}
              />
              {showLabel ? (
                <SvgText
                  x={x + barWidth / 2}
                  y={chartHeight - 6}
                  fill={Colors.textMuted}
                  fontSize="10"
                  fontWeight="600"
                  textAnchor="middle"
                >
                  {item.label}
                </SvgText>
              ) : null}
            </React.Fragment>
          );
        })}
      </Svg>
      {unit ? (
        <View style={styles.footer}>
          <Text style={styles.footerText}>Peak: {Math.max(0, ...data.map((d) => d.value))}{unit}</Text>
          <Text style={styles.footerText}>
            Avg:{' '}
            {Math.round(
              data.reduce((s, d) => s + d.value, 0) / Math.max(1, data.length)
            )}
            {unit}
          </Text>
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: Spacing.xs,
  },
  footerText: {
    color: Colors.textMuted,
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
});
