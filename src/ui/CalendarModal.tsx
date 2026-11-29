import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, StyleSheet, View } from 'react-native';
import { currentLocaleTag, todayISO } from '../lib/calories';
import { monthYear } from '../lib/format';
import { colors } from '../theme';
import { ModalRoot } from './ModalRoot';
import { IconBtn, Link, Touch } from './Touch';
import { Txt } from './Txt';

function shiftMonth(ym: string, delta: number): string {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

// Monday-first grid of ISO dates (null = padding cell).
export function monthGrid(ym: string): (string | null)[][] {
  const [y, m] = ym.split('-').map(Number);
  const first = new Date(y, m - 1, 1);
  const lead = (first.getDay() + 6) % 7;
  const days = new Date(y, m, 0).getDate();
  const cells: (string | null)[] = Array.from({ length: lead }, () => null);
  for (let d = 1; d <= days; d++) cells.push(`${ym}-${String(d).padStart(2, '0')}`);
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: (string | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

export function weekdayLetters(): string[] {
  // 2024-01-01 was a Monday.
  return Array.from({ length: 7 }, (_, i) =>
    new Date(2024, 0, 1 + i).toLocaleDateString(currentLocaleTag(), { weekday: 'narrow' })
  );
}

function headerLabel(dateISO: string): string {
  return new Date(dateISO + 'T00:00:00').toLocaleDateString(currentLocaleTag(), {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function CalendarModal({
  visible,
  value,
  onClose,
  onSelect,
}: {
  visible: boolean;
  value: string;
  onClose: () => void;
  onSelect: (dateISO: string) => void;
}) {
  const { t } = useTranslation();
  const [month, setMonth] = useState(value.slice(0, 7));
  const [sel, setSel] = useState(value);

  useEffect(() => {
    if (visible) {
      setMonth(value.slice(0, 7));
      setSel(value);
    }
  }, [visible, value]);

  const weeks = useMemo(() => monthGrid(month), [month]);
  const letters = useMemo(() => weekdayLetters(), [visible]);
  const today = todayISO();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <ModalRoot>
        <Touch feedback="none" onPress={onClose} style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }]} />
        <View style={styles.center} pointerEvents="box-none">
          <View style={styles.dialog}>
            <Txt size={14} color={colors.textMuted}>
              {t('calendar.selectDate', 'Select date')}
            </Txt>
            <Txt size={28} style={{ marginTop: 6, marginBottom: 12 }}>
              {headerLabel(sel)}
            </Txt>
            <View style={styles.divider} />
            <View style={styles.monthRow}>
              <Txt size={15} weight="semibold" style={{ flex: 1, textTransform: 'capitalize' }}>
                {monthYear(month + '-01')}
              </Txt>
              <IconBtn name="chevron-left" onPress={() => setMonth(shiftMonth(month, -1))} />
              <IconBtn name="chevron-right" onPress={() => setMonth(shiftMonth(month, 1))} />
            </View>
            <View style={styles.week}>
              {letters.map((l, i) => (
                <View key={i} style={styles.cell}>
                  <Txt size={13} color={colors.textMuted}>
                    {l}
                  </Txt>
                </View>
              ))}
            </View>
            {weeks.map((w, wi) => (
              <View key={wi} style={styles.week}>
                {w.map((d, di) => {
                  if (!d) return <View key={di} style={styles.cell} />;
                  const isSel = d === sel;
                  const isToday = d === today;
                  return (
                    <Touch key={di} feedback="none" onPress={() => setSel(d)} style={styles.cell}>
                      <View style={[styles.day, isSel && styles.daySel, !isSel && isToday && styles.dayToday]}>
                        <Txt size={14} color={isSel ? '#06202E' : isToday ? colors.accent : colors.textPrimary} weight={isSel ? 'semibold' : 'regular'}>
                          {Number(d.slice(8))}
                        </Txt>
                      </View>
                    </Touch>
                  );
                })}
              </View>
            ))}
            <View style={styles.actions}>
              <Link
                label={t('common.today')}
                onPress={() => {
                  setSel(today);
                  setMonth(today.slice(0, 7));
                }}
              />
              <View style={{ flex: 1 }} />
              <Link label={t('common.cancel')} onPress={onClose} />
              <Link label="OK" onPress={() => onSelect(sel)} style={{ marginLeft: 28 }} />
            </View>
          </View>
        </View>
      </ModalRoot>
    </Modal>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 },
  dialog: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: colors.surfaceAlt,
    borderRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 12,
  },
  divider: { height: 1, backgroundColor: colors.surfaceHigh, marginHorizontal: -20 },
  monthRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
  week: { flexDirection: 'row' },
  cell: { flex: 1, height: 42, alignItems: 'center', justifyContent: 'center' },
  day: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  daySel: { backgroundColor: colors.accent },
  dayToday: { borderWidth: 1, borderColor: colors.accent },
  actions: { flexDirection: 'row', alignItems: 'center', marginTop: 12, paddingVertical: 8 },
});
