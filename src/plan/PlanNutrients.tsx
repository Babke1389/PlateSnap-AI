import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { fmtNum } from '../lib/format';
import { getEffectiveTargets, NUTRIENT_META, nutrientKeysByGroup, NutrientGroup, RDA_DEFAULTS } from '../lib/nutrients';
import { useStore } from '../lib/store';
import { MicroKey } from '../lib/types';
import { colors } from '../theme';
import { Checkbox } from '../ui/Checkbox';
import { Field, num } from '../ui/Field';
import { PillButton } from '../ui/PillButton';
import { Sheet } from '../ui/Sheet';
import { Touch } from '../ui/Touch';
import { Txt } from '../ui/Txt';
import { PlanSection } from './parts';

const GROUPS: { id: NutrientGroup; label: string }[] = [
  { id: 'fat', label: 'Fats' },
  { id: 'other', label: 'Fiber, Sugar & Cholesterol' },
  { id: 'mineral', label: 'Minerals' },
  { id: 'vitamin', label: 'Vitamins' },
];

// Nutrition Strategy: which nutrients to track on the dashboard/analysis and
// their daily targets (RDA by default, overridable).
export function PlanNutrients() {
  const { t } = useTranslation();
  const store = useStore();
  const eff = getEffectiveTargets(store.targets, store.customGoals);
  const tracked = new Set(store.plan.trackedNutrients);
  const [editing, setEditing] = useState<MicroKey | null>(null);
  const [value, setValue] = useState('');

  const toggle = (k: MicroKey) => {
    const next = tracked.has(k) ? store.plan.trackedNutrients.filter((x) => x !== k) : [...store.plan.trackedNutrients, k];
    store.updatePlan({ trackedNutrients: next });
  };

  return (
    <View>
      <PlanSection>
        <Txt size={16} color={colors.textSecondary} lh={22}>
          {t('plan.nutrientsIntro', 'Check the nutrients you want to follow in Analysis. Tap a target to change it; defaults are the official Daily Values.')}
        </Txt>
      </PlanSection>
      {GROUPS.map((g) => (
        <PlanSection key={g.id} title={t(`plan.group.${g.id}`, g.label)}>
          {nutrientKeysByGroup(g.id).map((k) => {
            const custom = store.customGoals?.micros?.[k] !== undefined;
            return (
              <View key={k} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 46 }}>
                <Checkbox checked={tracked.has(k)} onChange={() => toggle(k)} />
                <Txt size={16} style={{ flex: 1, marginLeft: 14 }}>
                  {t(`nutrients.${k}`, NUTRIENT_META[k].label)}
                </Txt>
                <Touch
                  onPress={() => {
                    setEditing(k);
                    setValue(String(eff.micros[k] || ''));
                  }}
                  hitSlop={8}
                >
                  <Txt size={16} color={custom ? colors.orange : colors.accent}>
                    {eff.micros[k] ? `${fmtNum(eff.micros[k], 1)} ${NUTRIENT_META[k].unit}` : t('plan.noTarget', 'no target')}
                  </Txt>
                </Touch>
              </View>
            );
          })}
        </PlanSection>
      ))}
      <Sheet visible={editing !== null} onClose={() => setEditing(null)} title={editing ? t(`nutrients.${editing}`, NUTRIENT_META[editing].label) : ''}>
        {editing ? (
          <View style={{ padding: 16 }}>
            <Field
              label={t('plan.dailyTarget', 'Daily target')}
              value={value}
              onChangeText={setValue}
              keyboardType="decimal-pad"
              suffix={NUTRIENT_META[editing].unit}
              autoFocus
              notchBg={colors.surface}
            />
            <Txt size={14} color={colors.textMuted} style={{ marginTop: 8 }}>
              {t('plan.dvDefault', 'Daily Value: {{n}} {{u}}', { n: fmtNum(RDA_DEFAULTS[editing], 1), u: NUTRIENT_META[editing].unit })}
            </Txt>
            <View style={{ flexDirection: 'row', marginTop: 16 }}>
              <PillButton
                label={t('plan.resetDefault', 'Reset to Default')}
                variant="tonal"
                flex
                onPress={() => {
                  store.updateCustomMicro(editing, undefined);
                  setEditing(null);
                }}
              />
              <View style={{ width: 12 }} />
              <PillButton
                label={t('common.save')}
                flex
                disabled={!(num(value) >= 0) || value === ''}
                onPress={() => {
                  store.updateCustomMicro(editing, num(value));
                  setEditing(null);
                }}
              />
            </View>
          </View>
        ) : null}
      </Sheet>
    </View>
  );
}
