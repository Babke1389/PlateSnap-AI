import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Line } from 'react-native-svg';
import { todayISO } from '../lib/calories';
import { weekdayShort } from '../lib/format';
import { colors } from '../theme';
import { Touch } from '../ui/Touch';
import { Txt } from '../ui/Txt';

const CHART_H = 84;

// Seven days around the selected one (4 before, 2 after) with eaten
// calories as bars against a dashed budget line.
export function WeekBars({
  dates,
  selected,
  values,
  budgets,
  onSelect,
}: {
  dates: string[];
  selected: string;
  values: number[];
  budgets: number[];
  onSelect: (d: string) => void;
}) {
  const today = todayISO();
  const maxBudget = Math.max(...budgets, 1);
  const max = Math.max(...values, maxBudget) * 1.2;
  const budgetY = CHART_H - (maxBudget / max) * CHART_H;
  return (
    <View>
      <View style={{ height: CHART_H }}>
        <View style={[StyleSheet.absoluteFill, styles.row]}>
          {dates.map((d, i) => {
            const v = values[i];
            const h = Math.max((v / max) * CHART_H, v > 0 ? 3 : 0);
            const over = v > budgets[i];
            return (
              <Touch key={d} feedback="none" onPress={() => onSelect(d)} style={[styles.col, d === selected && styles.colSel]}>
                <View style={{ flex: 1, justifyContent: 'flex-end', alignItems: 'center' }}>
                  {h > 0 ? <View style={[styles.bar, { height: h, backgroundColor: over ? colors.orange : colors.green }]} /> : null}
                </View>
              </Touch>
            );
          })}
        </View>
        <Svg width="100%" height={CHART_H} style={StyleSheet.absoluteFill} pointerEvents="none">
          <Line x1="0" x2="100%" y1={budgetY} y2={budgetY} stroke="#5A5A5E" strokeWidth={1.5} strokeDasharray="7 6" />
        </Svg>
      </View>
      <View style={styles.row}>
        {dates.map((d) => {
          const sel = d === selected;
          const color = sel ? colors.textPrimary : d === today ? colors.accent : '#D0D0D3';
          return (
            <Touch key={d} feedback="none" onPress={() => onSelect(d)} style={[styles.col, { paddingTop: 8 }]}>
              <Txt size={15} weight={sel ? 'bold' : 'regular'} color={color} align="center">
                {weekdayShort(d)}
              </Txt>
              <Txt size={15} weight={sel ? 'bold' : 'regular'} color={color} align="center">
                {Number(d.slice(8))}
              </Txt>
              <View style={[styles.tri, { opacity: sel ? 1 : 0 }]} />
            </Touch>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  col: { flex: 1, alignItems: 'center' },
  colSel: { backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: 6 },
  bar: { width: 16, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  tri: {
    width: 0,
    height: 0,
    marginTop: 4,
    borderLeftWidth: 8,
    borderRightWidth: 8,
    borderBottomWidth: 11,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: colors.accent,
  },
});
