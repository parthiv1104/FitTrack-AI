import React from "react";
import { StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Polyline, Rect } from "react-native-svg";

import { COLORS, SPACING } from "../../constants/theme";

interface LinePoint {
  label: string;
  value: number;
}

export function LineTrendChart({
  data,
  unit = "",
  color = COLORS.primary,
  height = 140,
}: {
  data: LinePoint[];
  unit?: string;
  color?: string;
  height?: number;
}) {
  if (!data.length) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyText}>Not enough data yet to plot trend</Text>
      </View>
    );
  }

  const width = 280;
  const pad = 16;
  const values = data.map((d) => d.value);
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const range = maxVal - minVal || 1;

  const coords = data.map((d, i) => {
    const x =
      data.length === 1
        ? width / 2
        : pad + (i / (data.length - 1)) * (width - pad * 2);
    const y =
      height - pad - ((d.value - minVal) / range) * (height - pad * 2);
    return { x, y, ...d };
  });

  const pointsAttr = coords.map((c) => `${c.x},${c.y}`).join(" ");

  return (
    <View>
      <View style={styles.chartBox}>
        <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
          <Polyline
            fill="none"
            stroke={color}
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={pointsAttr}
          />
          {coords.map((c, idx) => (
            <Circle key={idx} cx={c.x} cy={c.y} r="4.5" fill={color} />
          ))}
        </Svg>
      </View>
      <View style={styles.axisRow}>
        <Text style={styles.axisLabel}>{data[0].label}</Text>
        <Text style={[styles.axisValue, { color }]}>
          Latest: {data[data.length - 1].value} {unit}
        </Text>
        <Text style={styles.axisLabel}>{data[data.length - 1].label}</Text>
      </View>
    </View>
  );
}

export function BarTrendChart({
  data,
  unit = "",
  color = COLORS.primary,
  height = 130,
}: {
  data: LinePoint[];
  unit?: string;
  color?: string;
  height?: number;
}) {
  if (!data.length) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyText}>Log workouts or meals to see bars</Text>
      </View>
    );
  }

  const width = 280;
  const pad = 12;
  const maxVal = Math.max(...data.map((d) => d.value), 1);
  const slotWidth = (width - pad * 2) / data.length;
  const barWidth = Math.max(10, Math.min(28, slotWidth * 0.6));

  return (
    <View>
      <View style={styles.chartBox}>
        <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
          {data.map((d, idx) => {
            const barH = Math.max(4, (d.value / maxVal) * (height - pad * 2));
            const x = pad + idx * slotWidth + (slotWidth - barWidth) / 2;
            const y = height - pad - barH;
            return (
              <Rect
                key={idx}
                x={x}
                y={y}
                width={barWidth}
                height={barH}
                rx={4}
                fill={color}
              />
            );
          })}
        </Svg>
      </View>
      <View style={styles.axisRow}>
        <Text style={styles.axisLabel}>{data[0].label}</Text>
        <Text style={[styles.axisValue, { color }]}>
          Peak: {Math.round(maxVal)} {unit}
        </Text>
        <Text style={styles.axisLabel}>{data[data.length - 1].label}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  chartBox: {
    alignItems: "center",
    justifyContent: "center",
  },
  axisRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: SPACING.xs,
  },
  axisLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
  },
  axisValue: {
    fontSize: 12,
    fontWeight: "700",
  },
  empty: {
    height: 90,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyText: {
    color: COLORS.textMuted,
    fontSize: 13,
  },
});
