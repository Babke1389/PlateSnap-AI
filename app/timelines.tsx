import { router } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { uid, useStore } from '../src/lib/store';
import { allMetrics, metricLabel } from '../src/lib/timelineMetrics';
import { colors } from '../src/theme';
import { AppHeader } from '../src/ui/AppHeader';
import { Checkbox } from '../src/ui/Checkbox';
import { Divider } from '../src/ui/Divider';
import { Field } from '../src/ui/Field';
import { PillButton } from '../src/ui/PillButton';
import { Sheet } from '../src/ui/Sheet';
import { Icon, IconBtn, IconName, Touch } from '../src/ui/Touch';
import { Txt } from '../src/ui/Txt';

export default function TimelinesScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const store = useStore();
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [metrics, setMetrics] = useState<Set<string>>(new Set(['calories', 'weight']));

  const row = (key: string, icon: IconName, color: string, title: string, onLongPress?: () => void) => (
    <View key={key}>
      <Touch feedback="ripple" onPress={() => router.push(`/timeline/${key}`)} onLongPress={onLongPress} style={styles.row}>
        <View style={[styles.circle, { borderColor: color }]}>
          <Icon name={icon} size={24} color={color} />
        </View>
        <Txt size={17} style={{ flex: 1, marginLeft: 18 }}>
          {title}
        </Txt>
      </Touch>
      <Divider />
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader left="menu" title={t('drawer.timelines', 'Timelines')} right={<IconBtn name="cog" size={26} onPress={() => router.push('/app-settings?section=display')} />} />
      <ScrollView contentContainerStyle={{ paddingBottom: 120 }}>
        <Txt size={17} weight="medium" style={styles.section}>
          {t('timeline.suggested', 'Suggested Timelines')}
        </Txt>
        {row('dashboard', 'scale-bathroom', '#7FB0F0', t('timeline.dashboard', 'Dashboard Timeline'))}
        {row('nutrients', 'fruit-grapes', colors.purple, t('timeline.nutrients', 'My Nutrients Timeline'))}
        {row('health', 'heart-pulse', colors.green, t('timeline.health', 'My Health Timeline'))}
        {store.customTimelines.length ? (
          <Txt size={17} weight="medium" style={styles.section}>
            {t('timeline.mine', 'My Timelines')}
          </Txt>
        ) : null}
        {store.customTimelines.map((c) =>
          row(c.id, 'chart-timeline-variant', colors.accent, c.name, () =>
            Alert.alert(c.name, undefined, [
              { text: t('common.cancel'), style: 'cancel' },
              {
                text: t('common.remove'),
                style: 'destructive',
                onPress: () => store.update((s) => ({ ...s, customTimelines: s.customTimelines.filter((x) => x.id !== c.id) })),
              },
            ])
          )
        )}
      </ScrollView>
      <View style={[styles.fab, { bottom: insets.bottom + 18 }]}>
        <PillButton label={t('timeline.add', 'Add Timeline')} icon="plus" size="lg" onPress={() => setAdding(true)} />
      </View>
      <Sheet visible={adding} onClose={() => setAdding(false)} title={t('timeline.add', 'Add Timeline')}>
        <View style={{ padding: 16 }}>
          <Field label={t('timeline.name', 'Timeline name')} value={name} onChangeText={setName} notchBg={colors.surface} />
          <ScrollView style={{ maxHeight: 320, marginTop: 12 }}>
            {allMetrics().map((m) => (
              <Touch
                key={m}
                feedback="none"
                onPress={() =>
                  setMetrics((s) => {
                    const n = new Set(s);
                    if (n.has(m)) n.delete(m);
                    else n.add(m);
                    return n;
                  })
                }
                style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 9 }}
              >
                <Checkbox checked={metrics.has(m)} />
                <Txt size={16} style={{ marginLeft: 14 }}>
                  {metricLabel(m)}
                </Txt>
              </Touch>
            ))}
          </ScrollView>
          <PillButton
            label={t('common.save')}
            style={{ marginTop: 14 }}
            disabled={!name.trim() || metrics.size === 0}
            onPress={() => {
              const tl = { id: uid(), name: name.trim(), metrics: Array.from(metrics) };
              store.update((s) => ({ ...s, customTimelines: [...s.customTimelines, tl] }));
              setAdding(false);
              setName('');
            }}
          />
        </View>
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { paddingHorizontal: 16, paddingTop: 22, paddingBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, minHeight: 64 },
  circle: { width: 44, height: 44, borderRadius: 22, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  fab: { position: 'absolute', right: 16 },
});
