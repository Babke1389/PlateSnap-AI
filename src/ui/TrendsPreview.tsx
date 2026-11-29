import { router } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { fmtNum, shortDate } from '../lib/format';
import { useStore } from '../lib/store';
import { recentWeeks } from '../lib/trends';
import { colors } from '../theme';
import { MCard } from './Card';
import { Touch } from './Touch';
import { Txt } from './Txt';

// Last four weeks: average eaten vs budget, as horizontal bars.
export function TrendsPreview() {
  const { t } = useTranslation();
  const store = useStore();
  const weeks = recentWeeks(store, 4).reverse();
  const max = Math.max(...weeks.map((w) => Math.max(w.avgCalories, w.avgBudget)), 1);
  return (
    <MCard onPress={() => router.push('/trends')}>
      {weeks.map((w) => (
        <Touch key={w.startISO} feedback="none" onPress={() => router.push(`/trends?week=${w.startISO}`)} style={styles.row}>
          <Txt size={13} color={colors.textMuted} style={{ width: 92 }}>
            {shortDate(w.startISO)} – {shortDate(w.endISO)}
          </Txt>
          <View style={{ flex: 1 }}>
            <View style={[styles.budget, { width: `${(w.avgBudget / max) * 100}%` }]} />
            <View
              style={[
                styles.eaten,
                {
                  width: `${(w.avgCalories / max) * 100}%`,
                  backgroundColor: w.status === 'over' ? colors.orange : w.status === 'under' ? colors.accent : colors.green,
                },
              ]}
            />
          </View>
          <Txt size={13} style={{ width: 54, textAlign: 'right' }}>
            {w.daysLogged ? fmtNum(w.avgCalories) : '—'}
          </Txt>
        </Touch>
      ))}
      <Txt size={13} color={colors.textMuted} style={{ marginTop: 8 }}>
        {t('trends.previewNote', 'Average calories per logged day vs. your budget (gray).')}
      </Txt>
    </MCard>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 7 },
  budget: { height: 14, borderRadius: 7, backgroundColor: '#3A3A3C' },
  eaten: { position: 'absolute', top: 3, height: 8, borderRadius: 4 },
});
