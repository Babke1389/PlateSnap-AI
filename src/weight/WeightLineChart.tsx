import React, { useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, G, Line, Polyline, Text as SvgText } from 'react-native-svg';
import { shortDate } from '../lib/format';
import { colors } from '../theme';

export interface Point {
  dateISO: string;
  value: number;
}

const H = 230;
const PAD_T = 34;
const PAD_B = 28;
const PAD_X = 22;

function dayNum(iso: string): number {
  return Math.round(new Date(iso + 'T00:00:00').getTime() / 86400000);
}

// Weight over a date window: dots joined by a line, dashed goal line, and the
// latest value labelled.
export function WeightLineChart({
  points,
  fromISO,
  toISO,
  goal,
  unit,
}: {
  points: Point[];
  fromISO: string;
  toISO: string;
  goal?: number;
  unit: string;
}) {
  const [w, setW] = useState(0);
  const inRange = points.filter((p) => p.dateISO >= fromISO && p.dateISO <= toISO);
  const vals = inRange.map((p) => p.value).concat(goal !== undefined ? [goal] : []);
  const min = vals.length ? Math.min(...vals) : 0;
  const max = vals.length ? Math.max(...vals) : 1;
  const span = Math.max(max - min, 2);
  const lo = min - span * 0.15;
  const hi = max + span * 0.15;
  const d0 = dayNum(fromISO);
  const d1 = Math.max(dayNum(toISO), d0 + 1);
  const x = (iso: string) => PAD_X + ((dayNum(iso) - d0) / (d1 - d0)) * (w - PAD_X * 2);
  const y = (v: number) => PAD_T + (1 - (v - lo) / (hi - lo)) * (H - PAD_T - PAD_B);
  const last = inRange[inRange.length - 1];
  const fmt = (v: number) => (Math.round(v * 10) / 10).toString();

  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height: H }}>
      {w > 0 ? (
        <Svg width={w} height={H}>
          {goal !== undefined ? (
            <G>
              <Line x1={PAD_X} x2={w - PAD_X} y1={y(goal)} y2={y(goal)} stroke={colors.green} strokeWidth={1.5} strokeDasharray="6 6" />
              <SvgText x={PAD_X} y={y(goal) - 6} fill={colors.green} fontSize={12}>
                {`🏁 ${fmt(goal)} ${unit}`}
              </SvgText>
            </G>
          ) : null}
          {inRange.length > 1 ? (
            <Polyline points={inRange.map((p) => `${x(p.dateISO)},${y(p.value)}`).join(' ')} fill="none" stroke={colors.accent} strokeWidth={2.5} />
          ) : null}
          {inRange.map((p) => (
            <Circle key={p.dateISO} cx={x(p.dateISO)} cy={y(p.value)} r={5} fill={colors.accent} />
          ))}
          {last ? (
            <SvgText
              x={Math.min(Math.max(x(last.dateISO), 30), w - 30)}
              y={y(last.value) - 12}
              fill={colors.textPrimary}
              fontSize={15}
              fontWeight="600"
              textAnchor="middle"
            >
              {`${fmt(last.value)} ${unit}`}
            </SvgText>
          ) : null}
          <SvgText x={PAD_X} y={H - 8} fill={colors.textMuted} fontSize={12}>
            {shortDate(fromISO)}
          </SvgText>
          <SvgText x={w - PAD_X} y={H - 8} fill={colors.textMuted} fontSize={12} textAnchor="end">
            {shortDate(toISO)}
          </SvgText>
        </Svg>
      ) : null}
    </View>
  );
}
