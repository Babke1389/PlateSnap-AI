import { useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import { scaleFood } from '../src/data/foods';
import { FoodPicker } from '../src/food/FoodPicker';
import { foodName, servingName } from '../src/food/names';
import { fmtNum } from '../src/lib/format';
import { resolveFood } from '../src/lib/foodLog';
import { NUTRIENT_META } from '../src/lib/nutrients';
import { useStore } from '../src/lib/store';
import { FoodItem, MicroKey } from '../src/lib/types';
import { colors } from '../src/theme';
import { AppHeader } from '../src/ui/AppHeader';
import { Segment } from '../src/ui/Segment';
import { Touch } from '../src/ui/Touch';
import { Txt } from '../src/ui/Txt';

type Basis = 'serving' | 'g100';
const MICROS: MicroKey[] = ['fiberG', 'sugarG', 'saturatedFatG', 'sodiumMg', 'potassiumMg', 'calciumMg', 'ironMg', 'vitaminCMg'];
const LOWER_BETTER = new Set(['sugarG', 'saturatedFatG', 'sodiumMg']);

function values(f: FoodItem, basis: Basis) {
  const per100 = basis === 'g100' && f.serving.grams;
  const n = per100 ? scaleFood(f, { label: '100 g', grams: 100 }, 1) : scaleFood(f, f.serving, 1);
  return n;
}

export default function CompareScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ a?: string }>();
  const store = useStore();
  const [a, setA] = useState<FoodItem | undefined>(() => (params.a ? resolveFood(store, decodeURIComponent(params.a)) : undefined));
  const [b, setB] = useState<FoodItem | undefined>();
  const [picking, setPicking] = useState<'a' | 'b' | null>(a ? 'b' : 'a');
  const [basis, setBasis] = useState<Basis>('serving');

  const head = (f: FoodItem | undefined, side: 'a' | 'b') => (
    <Touch onPress={() => setPicking(side)} style={[styles.headCell, picking === side && { borderColor: colors.accent }]}>
      {f ? (
        <>
          <Txt size={30}>{f.emoji ?? '🍽️'}</Txt>
          <Txt size={15} weight="medium" align="center" numberOfLines={2}>
            {foodName(f)}
          </Txt>
          <Txt size={12} color={colors.textMuted} align="center">
            {basis === 'g100' && f.serving.grams ? '100 g' : servingName(f.serving.label)}
          </Txt>
        </>
      ) : (
        <Txt size={15} color={colors.accent} align="center">
          {t('compare.choose', 'Choose food')}
        </Txt>
      )}
    </Touch>
  );

  const rows: { key: string; label: string; unit: string; get: (n: ReturnType<typeof values>) => number | undefined }[] = [
    { key: 'calories', label: t('common.calories'), unit: '', get: (n) => n.calories },
    { key: 'proteinG', label: t('common.protein'), unit: 'g', get: (n) => n.proteinG },
    { key: 'carbsG', label: t('common.carbs'), unit: 'g', get: (n) => n.carbsG },
    { key: 'fatG', label: t('common.fat'), unit: 'g', get: (n) => n.fatG },
    ...MICROS.map((k) => ({ key: k, label: t(`nutrients.${k}`, NUTRIENT_META[k].label), unit: NUTRIENT_META[k].unit, get: (n: ReturnType<typeof values>) => n.micros[k] })),
  ];

  const va = a ? values(a, basis) : undefined;
  const vb = b ? values(b, basis) : undefined;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader title={t('compare.title', 'Compare Foods')} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 12, paddingBottom: 40 }}>
        <View style={{ flexDirection: 'row' }}>
          {head(a, 'a')}
          <View style={{ width: 10 }} />
          {head(b, 'b')}
        </View>
        {picking ? (
          <View style={{ marginTop: 12 }}>
            <FoodPicker
              maxHeight={300}
              onPick={(f) => {
                if (picking === 'a') setA(f);
                else setB(f);
                setPicking(null);
              }}
            />
          </View>
        ) : null}
        {va && vb ? (
          <>
            <Segment
              style={{ marginTop: 16 }}
              options={[
                { key: 'serving', label: t('compare.perServing', 'Per serving') },
                { key: 'g100', label: t('compare.per100', 'Per 100 g') },
              ]}
              value={basis}
              onChange={setBasis}
            />
            {rows.map((r) => {
              const x = r.get(va);
              const y = r.get(vb);
              if (x === undefined && y === undefined) return null;
              const better = x !== undefined && y !== undefined && x !== y ? (LOWER_BETTER.has(r.key) || r.key === 'calories' ? (x < y ? 'a' : 'b') : x > y ? 'a' : 'b') : null;
              return (
                <View key={r.key} style={styles.row}>
                  <Txt size={16} weight={better === 'a' ? 'bold' : 'regular'} color={better === 'a' ? colors.green : colors.textPrimary} style={styles.val}>
                    {x === undefined ? '—' : `${fmtNum(x, 1)}${r.unit ? ' ' + r.unit : ''}`}
                  </Txt>
                  <Txt size={14} color={colors.textMuted} align="center" style={{ flex: 1.2 }}>
                    {r.label}
                  </Txt>
                  <Txt size={16} weight={better === 'b' ? 'bold' : 'regular'} color={better === 'b' ? colors.green : colors.textPrimary} style={[styles.val, { textAlign: 'right' }]}>
                    {y === undefined ? '—' : `${fmtNum(y, 1)}${r.unit ? ' ' + r.unit : ''}`}
                  </Txt>
                </View>
              );
            })}
            <Txt size={12} color={colors.textFaint} style={{ marginTop: 10 }}>
              {t('compare.note', 'Green marks the better value: more protein, fiber, vitamins and minerals; fewer calories, sugar, saturated fat and sodium.')}
            </Txt>
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  headCell: { flex: 1, minHeight: 110, borderRadius: 12, borderWidth: 1.5, borderColor: '#3A3A3C', backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', padding: 10 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.divider },
  val: { flex: 1 },
});
