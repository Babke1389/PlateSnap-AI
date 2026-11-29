import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { inferMealType } from '../lib/calories';
import { fmtNum } from '../lib/format';
import { useStore } from '../lib/store';
import { MealType } from '../lib/types';
import { colors } from '../theme';
import { Chip } from './Chip';
import { Field, num } from './Field';
import { PillButton } from './PillButton';
import { ProgressBar } from './ProgressBar';
import { Sheet } from './Sheet';
import { Icon, IconBtn, IconName, Touch } from './Touch';
import { Txt } from './Txt';

type Panel = 'main' | 'water' | 'calories';

export function ShortcutsSheet({
  visible,
  onClose,
  dateISO,
  mealType,
  initialPanel = 'main',
}: {
  visible: boolean;
  onClose: () => void;
  dateISO: string;
  mealType?: MealType;
  initialPanel?: Panel;
}) {
  const { t } = useTranslation();
  const [panel, setPanel] = useState<Panel>(initialPanel);

  useEffect(() => {
    if (visible) setPanel(initialPanel);
  }, [visible, initialPanel]);

  const go = (path: string) => {
    onClose();
    router.push(path as never);
  };
  const mt = mealType ?? inferMealType();
  const q = `date=${dateISO}&mealType=${mt}`;

  const circles: { icon: IconName; color: string; label: string; onPress: () => void }[] = [
    { icon: 'magnify', color: '#6EC7CD', label: t('shortcuts.search', 'Search'), onPress: () => go(`/food-search?${q}`) },
    { icon: 'barcode-scan', color: '#A5E89A', label: t('shortcuts.barcode', 'Barcode'), onPress: () => go(`/scan?mode=barcode&${q}`) },
    { icon: 'creation', color: '#C6ABFC', label: t('shortcuts.mealScan', 'Meal Scan'), onPress: () => go(`/scan?mode=meal&${q}`) },
    { icon: 'microphone', color: '#B6FF99', label: t('shortcuts.voice', 'Voice'), onPress: () => go(`/food-search?tab=describe&voice=1&${q}`) },
  ];
  const boxes: { icon: IconName; color: string; label: string; onPress: () => void }[] = [
    { icon: 'message-text-outline', color: '#B5FF9B', label: t('shortcuts.describe', 'Describe Food'), onPress: () => go(`/food-search?tab=describe&${q}`) },
    { icon: 'cup-water', color: '#9FF1FC', label: t('shortcuts.water', 'Water'), onPress: () => setPanel('water') },
    { icon: 'dumbbell', color: '#A5F5D0', label: t('shortcuts.exercise', 'Exercise'), onPress: () => go(`/exercise-search?date=${dateISO}`) },
    { icon: 'fire', color: '#FCD039', label: t('shortcuts.calories', 'Calories'), onPress: () => setPanel('calories') },
  ];

  const title = panel === 'water' ? t('shortcuts.water', 'Water') : panel === 'calories' ? t('shortcuts.quickCalories', 'Quick Calories') : t('shortcuts.title', 'Shortcuts');

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={title}
      right={
        panel === 'main' ? (
          <IconBtn name="cog-outline" color={colors.accent} size={28} onPress={() => go('/app-settings?section=logging')} />
        ) : (
          <IconBtn name="arrow-left" color={colors.accent} size={26} onPress={() => setPanel('main')} />
        )
      }
    >
      {panel === 'main' ? (
        <View style={{ paddingHorizontal: 12, paddingTop: 20, paddingBottom: 8 }}>
          <View style={styles.circleRow}>
            {circles.map((c) => (
              <Touch key={c.label} onPress={c.onPress} style={styles.circleItem}>
                <View style={styles.circle}>
                  <Icon name={c.icon} size={34} color={c.color} />
                </View>
                <Txt size={16} style={{ marginTop: 8 }} numberOfLines={1}>
                  {c.label}
                </Txt>
              </Touch>
            ))}
          </View>
          <View style={styles.grid}>
            {boxes.map((b) => (
              <Touch key={b.label} onPress={b.onPress} style={styles.box}>
                <Icon name={b.icon} size={30} color={b.color} />
                <Txt size={16} style={{ marginLeft: 14, flex: 1 }} numberOfLines={1}>
                  {b.label}
                </Txt>
              </Touch>
            ))}
          </View>
        </View>
      ) : panel === 'water' ? (
        <WaterPanel dateISO={dateISO} onDone={onClose} />
      ) : (
        <CaloriesPanel dateISO={dateISO} mealType={mt} onDone={onClose} />
      )}
    </Sheet>
  );
}

export function WaterPanel({ dateISO, onDone }: { dateISO: string; onDone: () => void }) {
  const { t } = useTranslation();
  const { waterForDate, addWater, settings, plan } = useStore();
  const ml = waterForDate(dateISO);
  const glass = settings.glassMl || 250;
  const glasses = ml / glass;
  return (
    <View style={{ padding: 20 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center' }}>
        <Txt size={44} weight="medium" color={colors.accent}>
          {fmtNum(glasses, 1)}
        </Txt>
        <Txt size={18} color={colors.textSecondary} style={{ marginLeft: 8, marginBottom: 8 }}>
          {t('water.glasses', 'glasses')} · {fmtNum(ml)} ml
        </Txt>
      </View>
      <ProgressBar value={ml} max={plan.waterGoalMl} height={8} style={{ marginTop: 12 }} />
      <Txt size={14} color={colors.textMuted} align="center" style={{ marginTop: 8 }}>
        {t('water.goal', 'Goal: {{ml}} ml', { ml: fmtNum(plan.waterGoalMl) })}
      </Txt>
      <View style={styles.waterRow}>
        <Touch onPress={() => addWater(-glass, dateISO)} style={styles.waterBtn}>
          <Icon name="minus" size={30} color={colors.textPrimary} />
        </Touch>
        <View style={{ alignItems: 'center' }}>
          <Icon name="cup-water" size={56} color="#9FF1FC" />
          <Txt size={14} color={colors.textMuted}>
            {fmtNum(glass)} ml
          </Txt>
        </View>
        <Touch onPress={() => addWater(glass, dateISO)} style={[styles.waterBtn, { backgroundColor: colors.accent }]}>
          <Icon name="plus" size={30} color="#FFFFFF" />
        </Touch>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', marginTop: 8 }}>
        {[100, 330, 500, 750].map((v) => (
          <Chip key={v} label={`+${v} ml`} onPress={() => addWater(v, dateISO)} />
        ))}
      </View>
      <PillButton label={t('common.done', 'Done')} onPress={onDone} style={{ marginTop: 12 }} />
    </View>
  );
}

function CaloriesPanel({ dateISO, mealType, onDone }: { dateISO: string; mealType: MealType; onDone: () => void }) {
  const { t } = useTranslation();
  const { addMeal } = useStore();
  const [cals, setCals] = useState('');
  const [name, setName] = useState('');
  const [p, setP] = useState('');
  const [c, setC] = useState('');
  const [f, setF] = useState('');
  const [type, setType] = useState<MealType>(mealType);
  const types: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack'];
  const valid = num(cals) > 0;
  return (
    <View style={{ padding: 16 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {types.map((mt) => (
          <Chip key={mt} label={t(`mealType.${mt}`)} selected={type === mt} onPress={() => setType(mt)} />
        ))}
      </View>
      <Field label={t('quick.calories', 'Calories')} value={cals} onChangeText={setCals} keyboardType="numeric" suffix="cals" autoFocus notchBg={colors.surface} />
      <Field label={t('quick.name', 'Name (optional)')} value={name} onChangeText={setName} notchBg={colors.surface} style={{ marginTop: 8 }} />
      <View style={{ flexDirection: 'row', marginTop: 8 }}>
        <Field label={t('common.protein')} value={p} onChangeText={setP} keyboardType="numeric" suffix="g" notchBg={colors.surface} style={{ flex: 1, marginRight: 6 }} />
        <Field label={t('common.carbs')} value={c} onChangeText={setC} keyboardType="numeric" suffix="g" notchBg={colors.surface} style={{ flex: 1, marginHorizontal: 3 }} />
        <Field label={t('common.fat')} value={f} onChangeText={setF} keyboardType="numeric" suffix="g" notchBg={colors.surface} style={{ flex: 1, marginLeft: 6 }} />
      </View>
      <PillButton
        label={t('quick.log', 'Log Calories')}
        disabled={!valid}
        style={{ marginTop: 16 }}
        onPress={() => {
          addMeal({
            source: 'quick',
            description: name.trim() || t('quick.defaultName', 'Quick calories'),
            calories: Math.round(num(cals)),
            proteinG: num(p),
            carbsG: num(c),
            fatG: num(f),
            mealType: type,
            dateISO,
          });
          onDone();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  circleRow: { flexDirection: 'row', justifyContent: 'space-between' },
  circleItem: { flex: 1, alignItems: 'center' },
  circle: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: '#252326',
    borderWidth: 1,
    borderColor: '#3A3A3C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: 24 },
  box: {
    width: '48.5%',
    height: 50,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#48484A',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 14,
  },
  waterRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', marginVertical: 20 },
  waterBtn: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
