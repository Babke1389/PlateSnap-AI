import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { MacroPie, macroPercents } from '../food/MacroPie';
import { DEFAULT_MACRO_SPLIT } from '../lib/calories';
import { fmtNum } from '../lib/format';
import { getEffectiveTargets } from '../lib/nutrients';
import { useStore } from '../lib/store';
import { MacroSplit } from '../lib/types';
import { colors } from '../theme';
import { Chip } from '../ui/Chip';
import { Field, num } from '../ui/Field';
import { PillButton } from '../ui/PillButton';
import { Touch } from '../ui/Touch';
import { Txt } from '../ui/Txt';
import { PlanSection, Stepper } from './parts';
import { MacroLine } from './PlanOverview';

const PRESETS: { key: string; label: string; split: MacroSplit }[] = [
  { key: 'balanced', label: 'Balanced', split: DEFAULT_MACRO_SPLIT },
  { key: 'highProtein', label: 'High Protein', split: { carbsPct: 35, proteinPct: 35, fatPct: 30 } },
  { key: 'lowCarb', label: 'Low Carb', split: { carbsPct: 25, proteinPct: 30, fatPct: 45 } },
  { key: 'keto', label: 'Keto', split: { carbsPct: 5, proteinPct: 20, fatPct: 75 } },
  { key: 'lowFat', label: 'Low Fat', split: { carbsPct: 60, proteinPct: 20, fatPct: 20 } },
];

export function PlanMacros() {
  const { t } = useTranslation();
  const store = useStore();
  const targets = store.targets!;
  const split = store.plan.macroSplit ?? DEFAULT_MACRO_SPLIT;
  const [draft, setDraft] = useState<MacroSplit>(split);
  const eff = getEffectiveTargets(targets, store.customGoals);
  const pct = macroPercents(eff.carbsG, eff.proteinG, eff.fatG);
  const sum = draft.carbsPct + draft.proteinPct + draft.fatPct;
  const [grams, setGrams] = useState({
    p: store.customGoals?.proteinG ? String(store.customGoals.proteinG) : '',
    c: store.customGoals?.carbsG ? String(store.customGoals.carbsG) : '',
    f: store.customGoals?.fatG ? String(store.customGoals.fatG) : '',
  });

  const bump = (k: keyof MacroSplit, d: number) => setDraft((s) => ({ ...s, [k]: Math.min(90, Math.max(0, s[k] + d)) }));
  const same = (a: MacroSplit, b: MacroSplit) => a.carbsPct === b.carbsPct && a.proteinPct === b.proteinPct && a.fatPct === b.fatPct;

  return (
    <View>
      <PlanSection icon="chart-pie" iconColor={colors.fat} title={t('plan.avgMacros', 'Average Macros')}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ paddingHorizontal: 16 }}>
            <MacroPie carbsG={eff.carbsG} proteinG={eff.proteinG} fatG={eff.fatG} size={120} />
          </View>
          <View style={{ flex: 1 }}>
            <MacroLine color={colors.carbs} label={t('dash.tCarbs', 'T. Carbs')} g={eff.carbsG} pct={pct.carbs} />
            <MacroLine color={colors.protein} label={t('common.protein')} g={eff.proteinG} pct={pct.protein} />
            <MacroLine color={colors.fat} label={t('common.fat')} g={eff.fatG} pct={pct.fat} />
          </View>
        </View>
        <Txt size={14} color={colors.textMuted} style={{ marginTop: 10 }}>
          {t('plan.perDayOf', 'Per day, out of {{n}} calories', { n: fmtNum(eff.calories) })}
        </Txt>
      </PlanSection>

      <PlanSection title={t('plan.macroPresets', 'Macro Presets')}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {PRESETS.map((p) => (
            <Chip
              key={p.key}
              label={`${t(`plan.preset.${p.key}`, p.label)} ${p.split.carbsPct}/${p.split.proteinPct}/${p.split.fatPct}`}
              selected={same(split, p.split)}
              onPress={() => {
                setDraft(p.split);
                store.updatePlan({ macroSplit: p.key === 'balanced' ? null : p.split });
              }}
            />
          ))}
        </View>
      </PlanSection>

      <PlanSection title={t('plan.customSplit', 'Custom % of Calories')}>
        {(
          [
            ['carbsPct', t('dash.tCarbs', 'T. Carbs'), colors.carbs],
            ['proteinPct', t('common.protein'), colors.protein],
            ['fatPct', t('common.fat'), colors.fat],
          ] as [keyof MacroSplit, string, string][]
        ).map(([k, label, color]) => (
          <View key={k} style={{ flexDirection: 'row', alignItems: 'center', marginVertical: 6 }}>
            <Txt size={17} color={color} style={{ flex: 1 }}>
              {label}
            </Txt>
            <Stepper value={`${draft[k]}%`} onMinus={() => bump(k, -5)} onPlus={() => bump(k, 5)} />
          </View>
        ))}
        <Txt size={14} color={sum === 100 ? colors.textMuted : colors.orange} style={{ marginTop: 6 }}>
          {t('plan.sum', 'Total: {{n}}% (must be 100%)', { n: sum })}
        </Txt>
        <PillButton
          label={t('plan.applySplit', 'Apply Split')}
          disabled={sum !== 100 || same(draft, split)}
          style={{ marginTop: 12 }}
          onPress={() => store.updatePlan({ macroSplit: draft })}
        />
      </PlanSection>

      <PlanSection title={t('plan.gramTargets', 'Set Grams Manually')} divider={false}>
        <Txt size={14} color={colors.textMuted} lh={19}>
          {t('plan.gramHelp', 'Optional. Fixed gram targets override the percentages above.')}
        </Txt>
        <View style={{ flexDirection: 'row', marginTop: 8 }}>
          <Field label={t('common.protein')} value={grams.p} onChangeText={(v) => setGrams((g) => ({ ...g, p: v }))} keyboardType="number-pad" suffix="g" style={{ flex: 1, marginRight: 6 }} />
          <Field label={t('common.carbs')} value={grams.c} onChangeText={(v) => setGrams((g) => ({ ...g, c: v }))} keyboardType="number-pad" suffix="g" style={{ flex: 1, marginHorizontal: 3 }} />
          <Field label={t('common.fat')} value={grams.f} onChangeText={(v) => setGrams((g) => ({ ...g, f: v }))} keyboardType="number-pad" suffix="g" style={{ flex: 1, marginLeft: 6 }} />
        </View>
        <PillButton
          label={t('common.save')}
          style={{ marginTop: 12 }}
          onPress={() =>
            store.updateCustomGoals({
              proteinG: num(grams.p) > 0 ? Math.round(num(grams.p)) : undefined,
              carbsG: num(grams.c) > 0 ? Math.round(num(grams.c)) : undefined,
              fatG: num(grams.f) > 0 ? Math.round(num(grams.f)) : undefined,
            })
          }
        />
        {store.customGoals?.proteinG || store.customGoals?.carbsG || store.customGoals?.fatG ? (
          <Touch
            onPress={() => {
              store.updateCustomGoals({ proteinG: undefined, carbsG: undefined, fatG: undefined });
              setGrams({ p: '', c: '', f: '' });
            }}
            style={{ marginTop: 12 }}
          >
            <Txt size={15} color={colors.accent}>
              {t('plan.clearGrams', 'Clear gram targets')}
            </Txt>
          </Touch>
        ) : null}
      </PlanSection>
    </View>
  );
}
