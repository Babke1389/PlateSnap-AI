import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { currentLocaleTag } from '../lib/calories';
import { radius, spacing } from '../theme';
import { ITEM_HEIGHT, PICKER_HEIGHT, WheelColumn } from './WheelColumn';

export interface DateValue {
  year: number;
  month: number; // 1-12
  day: number;
}

interface Props {
  value: DateValue;
  onChange: (value: DateValue) => void;
}

// Short month names from the device's own locale data (matching the
// weekday-letter approach in WeekStrip/WorkoutWeekRow) rather than a
// hand-translated list — more accurate per-language abbreviations for free.
function monthNames(): string[] {
  const locale = currentLocaleTag();
  return Array.from({ length: 12 }, (_, m) =>
    new Date(2000, m, 1).toLocaleDateString(locale, { month: 'short' })
  );
}

// How many years before/after the current one the Year column offers —
// generous enough for "any past or future date" without an unbounded wheel.
const YEAR_SPAN = 1;

function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

function FadeMask({ position }: { position: 'top' | 'bottom' }) {
  const bands = [0.95, 0.82, 0.65, 0.45, 0.25, 0.1];
  return (
    <View
      style={[styles.fade, position === 'top' ? styles.fadeTop : styles.fadeBottom]}
      pointerEvents="none"
    >
      {bands.map((opacity, i) => (
        <View key={i} style={{ flex: 1, backgroundColor: `rgba(15,19,25,${opacity})` }} />
      ))}
    </View>
  );
}

export function InlineDatePicker({ value, onChange }: Props) {
  // Subscribes this component to i18next's language-change event, so the
  // locale-derived month names below re-render when the user switches
  // language elsewhere in the app (the `t` itself isn't used here).
  useTranslation();
  const months = monthNames();
  const thisYear = new Date().getFullYear();
  const years = Array.from({ length: YEAR_SPAN * 2 + 1 }, (_, i) => thisYear - YEAR_SPAN + i);
  const maxDay = daysInMonth(value.year, value.month);
  const days = Array.from({ length: maxDay }, (_, i) => String(i + 1));

  // Clamp the day when a Month/Year change lands on a shorter month (e.g.
  // day 31 while switching to February) instead of silently overflowing.
  const commit = (patch: Partial<DateValue>) => {
    const next = { ...value, ...patch };
    const clamp = daysInMonth(next.year, next.month);
    if (next.day > clamp) next.day = clamp;
    onChange(next);
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <View style={styles.pill} pointerEvents="none" />
        <WheelColumn
          items={months}
          selectedIndex={value.month - 1}
          onChange={(i) => commit({ month: i + 1 })}
        />
        {/* Remounts (via key) whenever the month/year changes the day count,
            since WheelColumn only syncs its scroll position on mount. */}
        <WheelColumn
          key={`${value.month}-${value.year}`}
          items={days}
          selectedIndex={value.day - 1}
          onChange={(i) => commit({ day: i + 1 })}
          width={56}
        />
        <WheelColumn
          items={years.map(String)}
          selectedIndex={years.indexOf(value.year)}
          onChange={(i) => commit({ year: years[i] })}
          width={76}
        />
        <FadeMask position="top" />
        <FadeMask position="bottom" />
      </View>
    </View>
  );
}

const FADE_HEIGHT = ITEM_HEIGHT * 1.5;

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: '#0F1319',
    borderRadius: radius.md,
    paddingHorizontal: spacing.sm,
    marginBottom: spacing.md,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: PICKER_HEIGHT,
  },
  pill: {
    position: 'absolute',
    left: spacing.xs,
    right: spacing.xs,
    top: PICKER_HEIGHT / 2 - ITEM_HEIGHT / 2,
    height: ITEM_HEIGHT,
    backgroundColor: 'rgba(198,255,61,0.10)',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: 'rgba(198,255,61,0.35)',
    borderRadius: 10,
  },
  fade: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: FADE_HEIGHT,
    flexDirection: 'column',
    zIndex: 2,
  },
  fadeTop: {
    top: 0,
  },
  fadeBottom: {
    bottom: 0,
    transform: [{ scaleY: -1 }],
  },
});
