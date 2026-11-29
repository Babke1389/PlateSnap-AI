import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { fmtNum } from '../lib/format';
import { NUTRIENT_META, RDA_DEFAULTS } from '../lib/nutrients';
import { MicroKey, MicronutrientValues } from '../lib/types';
import { colors } from '../theme';
import { Txt } from '../ui/Txt';

const ORDER: { key: MicroKey | 'calories' | 'fatG' | 'carbsG' | 'proteinG'; indent?: boolean }[] = [
  { key: 'calories' },
  { key: 'fatG' },
  { key: 'saturatedFatG', indent: true },
  { key: 'transFatG', indent: true },
  { key: 'polyunsaturatedFatG', indent: true },
  { key: 'monounsaturatedFatG', indent: true },
  { key: 'cholesterolMg' },
  { key: 'sodiumMg' },
  { key: 'carbsG' },
  { key: 'fiberG', indent: true },
  { key: 'sugarG', indent: true },
  { key: 'proteinG' },
  { key: 'vitaminDMcg' },
  { key: 'calciumMg' },
  { key: 'ironMg' },
  { key: 'potassiumMg' },
  { key: 'magnesiumMg' },
  { key: 'zincMg' },
  { key: 'phosphorusMg' },
  { key: 'vitaminAMcg' },
  { key: 'vitaminCMg' },
  { key: 'vitaminEMg' },
  { key: 'vitaminKMcg' },
  { key: 'vitaminB1Mg' },
  { key: 'vitaminB2Mg' },
  { key: 'vitaminB3Mg' },
  { key: 'vitaminB6Mg' },
  { key: 'vitaminB9Mcg' },
  { key: 'vitaminB12Mcg' },
];

const DV_MACRO = { fatG: 78, carbsG: 275, proteinG: 50 };

// Label-style nutrition facts for an amount of food, with % Daily Value.
export function NutritionTable({
  calories,
  fatG,
  carbsG,
  proteinG,
  micros,
}: {
  calories: number;
  fatG: number;
  carbsG: number;
  proteinG: number;
  micros: MicronutrientValues;
}) {
  const { t } = useTranslation();
  const rows = ORDER.map((r) => {
    let value: number | undefined;
    let unit = 'g';
    let label = '';
    let dv: number | undefined;
    if (r.key === 'calories') {
      value = calories;
      unit = '';
      label = t('common.calories');
    } else if (r.key === 'fatG' || r.key === 'carbsG' || r.key === 'proteinG') {
      value = r.key === 'fatG' ? fatG : r.key === 'carbsG' ? carbsG : proteinG;
      label = r.key === 'fatG' ? t('nutrition.totalFat', 'Total Fat') : r.key === 'carbsG' ? t('nutrition.totalCarbs', 'Total Carbs') : t('common.protein');
      dv = DV_MACRO[r.key];
    } else {
      value = micros[r.key];
      unit = NUTRIENT_META[r.key].unit;
      label = t(`nutrients.${r.key}`, NUTRIENT_META[r.key].label);
      dv = RDA_DEFAULTS[r.key] || undefined;
    }
    return { ...r, value, unit, label, dv };
  }).filter((r) => r.value !== undefined);

  return (
    <View style={styles.wrap}>
      <View style={styles.headRow}>
        <Txt size={20} weight="bold" style={{ flex: 1 }}>
          {t('nutrition.facts', 'Nutrition Facts')}
        </Txt>
        <Txt size={13} color={colors.textMuted}>
          {t('nutrition.dv', '% Daily Value')}
        </Txt>
      </View>
      {rows.map((r) => (
        <View key={r.key} style={[styles.row, r.key === 'calories' && styles.calRow]}>
          <Txt size={r.key === 'calories' ? 18 : 15} weight={r.indent ? 'regular' : 'semibold'} style={{ flex: 1, marginLeft: r.indent ? 16 : 0 }}>
            {r.label}
            <Txt size={15} weight="regular" color={colors.textSecondary}>
              {'  '}
              {fmtNum(r.value!, r.unit === 'g' ? 1 : r.unit === '' ? 0 : 1)}
              {r.unit}
            </Txt>
          </Txt>
          {r.dv ? (
            <Txt size={15} weight="semibold">
              {Math.round(((r.value ?? 0) / r.dv) * 100)}%
            </Txt>
          ) : null}
        </View>
      ))}
      <Txt size={12} color={colors.textFaint} style={{ marginTop: 10 }} lh={16}>
        {t('nutrition.note', 'Values for this amount. Daily Values are based on a 2,000-calorie diet; missing nutrients mean no data, not zero.')}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { margin: 12, padding: 14, borderRadius: 12, backgroundColor: colors.surface },
  headRow: { flexDirection: 'row', alignItems: 'flex-end', paddingBottom: 8, borderBottomWidth: 6, borderBottomColor: colors.textPrimary },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: colors.divider },
  calRow: { borderBottomWidth: 3, borderBottomColor: colors.textPrimary, paddingVertical: 8 },
});
