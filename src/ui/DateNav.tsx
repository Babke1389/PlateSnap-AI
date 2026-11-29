import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { addDaysISO } from '../lib/calories';
import { dayTitle } from '../lib/format';
import { CalendarModal } from './CalendarModal';
import { IconBtn, Touch } from './Touch';
import { Txt } from './Txt';

// "< 📅 Today >" — inline in the Dashboard header, or as its own centered row
// under the title on Meals / Exercise.
export function DateNav({
  dateISO,
  onChange,
  variant = 'row',
}: {
  dateISO: string;
  onChange: (d: string) => void;
  variant?: 'row' | 'inline';
}) {
  const [open, setOpen] = useState(false);
  const title = dayTitle(dateISO);
  const twoLine = title.includes('\n');
  const inline = variant === 'inline';
  const box = inline ? 36 : 40;

  return (
    <View style={inline ? styles.inline : styles.row}>
      <IconBtn name="chevron-left" size={32} box={box} onPress={() => onChange(addDaysISO(dateISO, -1))} />
      <IconBtn name="calendar-month-outline" size={26} box={box} onPress={() => setOpen(true)} />
      <Touch onPress={() => setOpen(true)} style={inline ? styles.inlineTitle : styles.rowTitle}>
        <Txt size={twoLine ? 17 : 19} weight="bold" align="center" lh={twoLine ? 21 : undefined} numberOfLines={2}>
          {title}
        </Txt>
      </Touch>
      <IconBtn name="chevron-right" size={32} box={box} onPress={() => onChange(addDaysISO(dateISO, 1))} />
      <CalendarModal
        visible={open}
        value={dateISO}
        onClose={() => setOpen(false)}
        onSelect={(d) => {
          setOpen(false);
          onChange(d);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  inline: { flex: 1, flexDirection: 'row', alignItems: 'center', paddingLeft: 2 },
  inlineTitle: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 48 },
  row: { height: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  rowTitle: { width: 140, alignItems: 'center', justifyContent: 'center', minHeight: 48 },
});
