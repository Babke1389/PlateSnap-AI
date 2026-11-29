import { router } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, FlatList, StyleSheet, View } from 'react-native';
import { fmtNum, kgToDisplay, longDate } from '../src/lib/format';
import { useStore } from '../src/lib/store';
import { colors } from '../src/theme';
import { AppHeader } from '../src/ui/AppHeader';
import { EmptyState } from '../src/ui/EmptyState';
import { IconBtn, Touch } from '../src/ui/Touch';
import { Txt } from '../src/ui/Txt';

export default function WeightHistory() {
  const { t } = useTranslation();
  const store = useStore();
  const units = store.profile?.units ?? 'metric';
  const rows = [...store.weightLog].reverse();
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader title={t('weight.historyTitle', 'Weight History')} right={<IconBtn name="plus" size={28} onPress={() => router.push('/weigh-in')} />} />
      <FlatList
        data={rows}
        keyExtractor={(w) => w.id}
        ListEmptyComponent={<EmptyState icon="scale-bathroom" text={t('weight.none', 'No weigh-ins yet')} action={{ label: t('weight.logWeighIn', 'Log Weigh-in'), onPress: () => router.push('/weigh-in') }} />}
        renderItem={({ item, index }) => {
          const prev = rows[index + 1];
          const d = kgToDisplay(item.weightKg, units);
          const diff = prev ? kgToDisplay(item.weightKg - prev.weightKg, units).value : 0;
          return (
            <Touch
              feedback="ripple"
              style={styles.row}
              onLongPress={() =>
                Alert.alert(t('weight.deleteQ', 'Delete this weigh-in?'), longDate(item.dateISO), [
                  { text: t('common.cancel'), style: 'cancel' },
                  { text: t('common.remove'), style: 'destructive', onPress: () => store.removeWeightEntry(item.id) },
                ])
              }
            >
              <Txt size={16} style={{ flex: 1, textTransform: 'capitalize' }}>
                {longDate(item.dateISO)}
              </Txt>
              {prev ? (
                <Txt size={14} color={diff < 0 ? colors.green : diff > 0 ? colors.orange : colors.textMuted} style={{ marginRight: 14 }}>
                  {diff > 0 ? '+' : ''}
                  {fmtNum(diff, 1)}
                </Txt>
              ) : null}
              <Txt size={17} color={colors.accent}>
                {fmtNum(d.value, 1)} {d.unit}
              </Txt>
            </Touch>
          );
        }}
        ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: colors.divider }} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, minHeight: 58 },
});
