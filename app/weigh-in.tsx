import { router } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { kgToLb, lbToKg, todayISO } from '../src/lib/calories';
import { latestWeight, weightOnOrBefore } from '../src/lib/selectors';
import { useStore } from '../src/lib/store';
import { colors } from '../src/theme';
import { AppHeader } from '../src/ui/AppHeader';
import { DateNav } from '../src/ui/DateNav';
import { num } from '../src/ui/Field';
import { PillButton } from '../src/ui/PillButton';
import { Icon, Touch } from '../src/ui/Touch';
import { Txt } from '../src/ui/Txt';

export default function WeighIn() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const store = useStore();
  const imperial = store.profile?.units === 'imperial';
  const [dateISO, setDateISO] = useState(todayISO());
  const base = weightOnOrBefore(store, dateISO)?.weightKg ?? latestWeight(store)?.weightKg ?? store.profile?.weightKg ?? 70;
  const toDisp = (kg: number) => Math.round((imperial ? kgToLb(kg) : kg) * 10) / 10;
  const [value, setValue] = useState(String(toDisp(base)));
  const v = num(value);
  const step = (d: number) => setValue(String(Math.max(0, Math.round((v + d) * 10) / 10)));
  const valid = v > 20 && v < 700;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader title={t('weight.logWeighIn', 'Log Weigh-in')} />
      <View style={{ flex: 1, padding: 16 }}>
        <DateNav dateISO={dateISO} onChange={setDateISO} />
        <View style={styles.dial}>
          <Touch onPress={() => step(-0.1)} onLongPress={() => step(-1)} style={styles.stepBtn}>
            <Icon name="minus" size={34} color={colors.textPrimary} />
          </Touch>
          <View style={{ alignItems: 'center', flex: 1 }}>
            <TextInput value={value} onChangeText={setValue} keyboardType="decimal-pad" selectTextOnFocus style={styles.input} />
            <Txt size={20} color={colors.textSecondary}>
              {imperial ? 'lb' : 'kg'}
            </Txt>
          </View>
          <Touch onPress={() => step(0.1)} onLongPress={() => step(1)} style={styles.stepBtn}>
            <Icon name="plus" size={34} color={colors.textPrimary} />
          </Touch>
        </View>
        <Txt size={14} color={colors.textMuted} align="center" lh={20}>
          {t('weight.tip', 'Tip: weigh yourself in the morning, after the bathroom and before eating, for the most consistent trend. Long-press − or + to change by 1.')}
        </Txt>
      </View>
      <View style={[styles.bottom, { paddingBottom: insets.bottom + 12 }]}>
        <PillButton
          label={t('common.save')}
          variant="green"
          size="lg"
          flex
          disabled={!valid}
          onPress={() => {
            store.addWeightEntry(imperial ? lbToKg(v) : v, dateISO);
            router.back();
          }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  dial: { flexDirection: 'row', alignItems: 'center', marginVertical: 40 },
  stepBtn: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
  input: { color: colors.accent, fontSize: 56, fontWeight: '500', textAlign: 'center', minWidth: 160, padding: 0 },
  bottom: { flexDirection: 'row', paddingHorizontal: 16, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.divider },
});
