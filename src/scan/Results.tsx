import { router } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { fmtNum } from '../lib/format';
import { rememberFood } from '../lib/foodLog';
import { LabelData, MenuDish, MenuResult } from '../lib/recognize';
import { MealType } from '../lib/types';
import { colors } from '../theme';
import { Touch } from '../ui/Touch';
import { Txt } from '../ui/Txt';

const FIT_COLOR: Record<MenuDish['fit'], string> = { best: colors.green, good: colors.accent, limit: colors.orange };

export function MenuResults({ result, dateISO, mealType }: { result: MenuResult; dateISO: string; mealType: MealType }) {
  const { t } = useTranslation();
  const fitLabel = (f: MenuDish['fit']) =>
    f === 'best' ? t('menu.best', 'Best choice') : f === 'good' ? t('menu.good', 'Good with tweaks') : t('menu.limit', 'Heavy');
  return (
    <View style={{ padding: 16 }}>
      {result.restaurant ? (
        <Txt size={20} weight="semibold">
          {result.restaurant}
        </Txt>
      ) : null}
      {result.summary ? (
        <View style={styles.summary}>
          <Txt size={15} color={colors.textSecondary} lh={21}>
            {result.summary}
          </Txt>
        </View>
      ) : null}
      {result.dishes.map((d, i) => (
        <Touch
          key={`${d.name}-${i}`}
          feedback="ripple"
          onPress={() => {
            const id = `menu:${Date.now()}:${i}`;
            rememberFood({
              id,
              name: d.name,
              emoji: '🍽️',
              serving: { label: t('menu.portion', '1 restaurant portion') },
              calories: d.calories,
              proteinG: d.proteinG,
              carbsG: d.carbsG,
              fatG: d.fatG,
              micros: {},
            });
            router.push(`/food/${encodeURIComponent(id)}?date=${dateISO}&mealType=${mealType}&source=menu`);
          }}
          style={styles.dish}
        >
          <View style={[styles.fitBar, { backgroundColor: FIT_COLOR[d.fit] }]} />
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Txt size={17} weight="medium">
              {d.name}
            </Txt>
            {d.description ? (
              <Txt size={13} color={colors.textMuted} numberOfLines={2} style={{ marginTop: 2 }}>
                {d.description}
              </Txt>
            ) : null}
            <Txt size={13} color={FIT_COLOR[d.fit]} style={{ marginTop: 4 }}>
              {fitLabel(d.fit)}
              {d.tip ? <Txt size={13} color={colors.textSecondary}>{` · ${d.tip}`}</Txt> : null}
            </Txt>
          </View>
          <View style={{ alignItems: 'flex-end', marginLeft: 8 }}>
            <Txt size={17} color={colors.green}>
              {fmtNum(d.calories)}
            </Txt>
            <Txt size={12} color={colors.textMuted}>
              P{d.proteinG} C{d.carbsG} F{d.fatG}
            </Txt>
          </View>
        </Touch>
      ))}
    </View>
  );
}

const LABEL_ROWS: { key: keyof LabelData; label: string; unit: string; indent?: boolean; big?: boolean }[] = [
  { key: 'servingLabel', label: 'Serving size', unit: '' },
  { key: 'calories', label: 'Calories', unit: '', big: true },
  { key: 'fatG', label: 'Total Fat', unit: 'g' },
  { key: 'saturatedFatG', label: 'Saturated Fat', unit: 'g', indent: true },
  { key: 'transFatG', label: 'Trans Fat', unit: 'g', indent: true },
  { key: 'cholesterolMg', label: 'Cholesterol', unit: 'mg' },
  { key: 'sodiumMg', label: 'Sodium', unit: 'mg' },
  { key: 'carbsG', label: 'Total Carbs', unit: 'g' },
  { key: 'fiberG', label: 'Dietary Fiber', unit: 'g', indent: true },
  { key: 'sugarG', label: 'Total Sugars', unit: 'g', indent: true },
  { key: 'proteinG', label: 'Protein', unit: 'g' },
];

// The label template; dashes until a label has been read.
export function LabelTable({ data }: { data: LabelData | null }) {
  const { t } = useTranslation();
  return (
    <View>
      {LABEL_ROWS.map((r) => {
        const v = data ? data[r.key] : undefined;
        const text = v === undefined || v === '' ? '—' : typeof v === 'number' ? `${fmtNum(v, 1)}${r.unit ? ' ' + r.unit : ''}` : String(v);
        return (
          <View key={r.key} style={[styles.lrow, r.big && styles.lbig, r.key === 'servingLabel' && styles.lserving]}>
            <Txt size={r.big ? 26 : 17} weight={r.indent ? 'regular' : 'bold'} style={{ flex: 1, marginLeft: r.indent ? 22 : 0 }}>
              {t(`custom.field.${r.key}`, r.label)}
            </Txt>
            <Txt size={r.big ? 24 : 17} weight={r.big ? 'bold' : 'regular'}>
              {text}
            </Txt>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  summary: { backgroundColor: colors.surface, borderRadius: 12, padding: 14, marginTop: 10, marginBottom: 6 },
  dish: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.divider },
  fitBar: { width: 4, alignSelf: 'stretch', borderRadius: 2 },
  lrow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#3A3A3C' },
  lbig: { borderBottomWidth: 5, borderBottomColor: '#BDBDBD', paddingVertical: 10 },
  lserving: { borderBottomWidth: 10, borderBottomColor: '#BDBDBD' },
});
