import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ITEM_HEIGHT, PICKER_HEIGHT, WheelColumn } from '../components/WheelColumn';
import { colors } from '../theme';
import { Txt } from './Txt';

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const MINUTES = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, '0'));

// 24-hour wheel picker (minutes in 5-minute steps) for reminders.
export function TimePicker({ hour, minute, onChange }: { hour: number; minute: number; onChange: (h: number, m: number) => void }) {
  return (
    <View style={styles.wrap}>
      <View style={styles.pill} pointerEvents="none" />
      <WheelColumn items={HOURS} selectedIndex={hour} onChange={(i) => onChange(i, minute)} width={80} />
      <Txt size={26} style={{ marginHorizontal: 6 }}>
        :
      </Txt>
      <WheelColumn items={MINUTES} selectedIndex={Math.round(minute / 5) % 12} onChange={(i) => onChange(hour, i * 5)} width={80} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', height: PICKER_HEIGHT },
  pill: {
    position: 'absolute',
    left: 40,
    right: 40,
    top: (PICKER_HEIGHT - ITEM_HEIGHT) / 2,
    height: ITEM_HEIGHT,
    borderRadius: 12,
    backgroundColor: colors.surfaceAlt,
  },
});
