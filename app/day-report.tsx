import { useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { foodName } from '../src/food/names';
import { getErrorMessage } from '../src/lib/errors';
import { fmtNum } from '../src/lib/format';
import { shareReportPdf } from '../src/lib/report';
import { useSelectedDate } from '../src/lib/selectedDate';
import { dayTotals, MEAL_TYPES, mealsOn } from '../src/lib/selectors';
import { useStore } from '../src/lib/store';
import { colors } from '../src/theme';
import { AppHeader } from '../src/ui/AppHeader';
import { Chip } from '../src/ui/Chip';
import { DateNav } from '../src/ui/DateNav';
import { EmptyState } from '../src/ui/EmptyState';
import { MealIcon } from '../src/ui/MealIcon';
import { PillButton } from '../src/ui/PillButton';
import { Txt } from '../src/ui/Txt';

export default function DayReport() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ date?: string; share?: string }>();
  const store = useStore();
  const { dateISO: selected } = useSelectedDate();
  const [dateISO, setDateISO] = useState(params.date ?? selected);
  const [days, setDays] = useState(params.share ? 7 : 1);
  const [busy, setBusy] = useState(false);
  const meals = mealsOn(store, dateISO);
  const tot = dayTotals(store, dateISO);

  const share = async () => {
    setBusy(true);
    try {
      await shareReportPdf(store, dateISO, days);
    } catch (e) {
      Alert.alert(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader title={params.share ? t('me.proConnect', 'Professional Connect') : t('meals.dayReport', 'Day Food Report')} below={<DateNav dateISO={dateISO} onChange={setDateISO} />} />
      <ScrollView contentContainerStyle={{ paddingBottom: 120 }}>
        {params.share ? (
          <Txt size={15} color={colors.textSecondary} lh={21} style={{ padding: 16 }}>
            {t('report.proText', 'Create a PDF of your food log to send to your dietitian, doctor or coach by email or any messaging app.')}
          </Txt>
        ) : null}
        <View style={styles.totals}>
          <Total label={t('common.calories')} value={fmtNum(tot.calories)} color={colors.green} />
          <Total label={t('common.protein')} value={`${fmtNum(tot.proteinG)}g`} color={colors.protein} />
          <Total label={t('common.carbs')} value={`${fmtNum(tot.carbsG)}g`} color={colors.carbs} />
          <Total label={t('common.fat')} value={`${fmtNum(tot.fatG)}g`} color={colors.fat} />
        </View>
        {meals.length ? (
          MEAL_TYPES.map((mt) => {
            const items = meals.filter((m) => (m.mealType ?? 'snack') === mt);
            if (!items.length) return null;
            const kcal = items.reduce((a, m) => a + m.calories, 0);
            return (
              <View key={mt} style={styles.meal}>
                <View style={styles.mealHead}>
                  <MealIcon type={mt} size={30} />
                  <Txt size={17} weight="medium" style={{ flex: 1, marginLeft: 14 }}>
                    {mt === 'snack' ? t('dash.snacks', 'Snacks') : t(`mealType.${mt}`)}
                  </Txt>
                  <Txt size={16} color={colors.accent}>
                    {fmtNum(kcal)}
                  </Txt>
                </View>
                {items.map((m) => (
                  <View key={m.id} style={styles.item}>
                    <View style={{ flex: 1 }}>
                      <Txt size={15}>{foodName({ id: m.foodId ?? m.id, name: m.description })}</Txt>
                      <Txt size={12} color={colors.textMuted}>
                        P {fmtNum(m.proteinG, 1)} · C {fmtNum(m.carbsG, 1)} · F {fmtNum(m.fatG, 1)}
                        {m.servingLabel ? ` · ${fmtNum(m.servings ?? 1, 2)} × ${m.servingLabel}` : ''}
                      </Txt>
                    </View>
                    <Txt size={15}>{fmtNum(m.calories)}</Txt>
                  </View>
                ))}
              </View>
            );
          })
        ) : (
          <EmptyState icon="clipboard-text-outline" text={t('report.noFood', 'No food logged.')} />
        )}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 16, marginTop: 16 }}>
          {[1, 7, 30].map((n) => (
            <Chip
              key={n}
              label={n === 1 ? t('report.thisDay', 'This day') : t('report.lastDays', 'Last {{n}} days', { n })}
              selected={days === n}
              onPress={() => setDays(n)}
            />
          ))}
        </View>
      </ScrollView>
      <View style={[styles.bottom, { paddingBottom: insets.bottom + 12 }]}>
        <PillButton label={t('report.sharePdf', 'Share PDF Report')} icon="file-pdf-box" size="lg" flex loading={busy} onPress={share} />
      </View>
    </View>
  );
}

function Total({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Txt size={20} weight="semibold" color={color}>
        {value}
      </Txt>
      <Txt size={12} color={colors.textMuted}>
        {label}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  totals: { flexDirection: 'row', margin: 12, padding: 14, borderRadius: 12, backgroundColor: colors.surface },
  meal: { marginHorizontal: 12, marginBottom: 10, borderRadius: 12, backgroundColor: colors.surface, paddingVertical: 6 },
  mealHead: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 8 },
  item: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 7, borderTopWidth: 1, borderTopColor: colors.divider },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', paddingHorizontal: 16, paddingTop: 12, backgroundColor: colors.bg, borderTopWidth: 1, borderTopColor: colors.divider },
});
