import { router, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TRACKER_GROUPS, trackerById, TrackerDef, TRACKERS } from '../src/data/trackers';
import { addDaysISO, todayISO } from '../src/lib/calories';
import { getErrorMessage } from '../src/lib/errors';
import { shortDate, timeAgo } from '../src/lib/format';
import {
  connectHealthData,
  getLatestHeartRate,
  getRestingHeartRate,
  getStepsForDay,
  hasHeartRatePermission,
  hasStepsPermission,
  HeartRateReading,
  isHeartRateTrackingSupported,
} from '../src/lib/healthConnect';
import { useStore } from '../src/lib/store';
import { HealthEntry } from '../src/lib/types';
import { WeightLineChart } from '../src/weight/WeightLineChart';
import { colors } from '../src/theme';
import { AppHeader } from '../src/ui/AppHeader';
import { IconCircle, MCard } from '../src/ui/Card';
import { Chip } from '../src/ui/Chip';
import { EmptyState } from '../src/ui/EmptyState';
import { Field, num } from '../src/ui/Field';
import { MoreMenu } from '../src/ui/MoreMenu';
import { PillButton } from '../src/ui/PillButton';
import { Sheet } from '../src/ui/Sheet';
import { IconBtn, Link, Touch } from '../src/ui/Touch';
import { Txt } from '../src/ui/Txt';

const MGDL_PER_MMOL = 18.016;
const FACES = ['😣', '🙁', '😐', '🙂', '😄'];

function useUnits() {
  const { settings, profile } = useStore();
  const imperial = profile?.units === 'imperial';
  // Values are stored in the catalog unit (mg/dL, cm, °C); these convert for display.
  const unitOf = (tr: TrackerDef) => {
    if (tr.id === 'bloodGlucose' && settings.glucoseUnit === 'mmol/L') return 'mmol/L';
    if (tr.unit === 'cm' && imperial) return 'in';
    return tr.unit;
  };
  const toDisplay = (tr: TrackerDef, v: number) => {
    if (tr.id === 'bloodGlucose' && settings.glucoseUnit === 'mmol/L') return Math.round((v / MGDL_PER_MMOL) * 10) / 10;
    if (tr.unit === 'cm' && imperial) return Math.round((v / 2.54) * 10) / 10;
    const d = tr.decimals ?? 0;
    return Math.round(v * 10 ** d) / 10 ** d;
  };
  const fromDisplay = (tr: TrackerDef, v: number) => {
    if (tr.id === 'bloodGlucose' && settings.glucoseUnit === 'mmol/L') return v * MGDL_PER_MMOL;
    if (tr.unit === 'cm' && imperial) return v * 2.54;
    return v;
  };
  return { unitOf, toDisplay, fromDisplay };
}

function nowHHMM() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export default function HealthScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ tracker?: string }>();
  const store = useStore();
  const { unitOf, toDisplay, fromDisplay } = useUnits();
  const [adding, setAdding] = useState<TrackerDef | null>(null);
  const [value, setValue] = useState('');
  const [value2, setValue2] = useState('');
  const [note, setNote] = useState('');
  const [day, setDay] = useState(todayISO());
  const [hc, setHc] = useState<{ connected: boolean; hr?: HeartRateReading | null; resting?: number | null; steps?: number | null; busy: boolean; error?: string }>({ connected: false, busy: false });

  const refresh = useCallback(async () => {
    if (!isHeartRateTrackingSupported()) return;
    try {
      const [hrOk, stepsOk] = await Promise.all([hasHeartRatePermission(), hasStepsPermission()]);
      if (!hrOk && !stepsOk) {
        setHc({ connected: false, busy: false });
        return;
      }
      setHc((s) => ({ ...s, connected: true, busy: true, error: undefined }));
      const [hr, resting, steps] = await Promise.all([
        hrOk ? getLatestHeartRate().catch(() => null) : Promise.resolve(null),
        hrOk ? getRestingHeartRate().catch(() => null) : Promise.resolve(null),
        stepsOk ? getStepsForDay(todayISO()).catch(() => null) : Promise.resolve(null),
      ]);
      if (typeof steps === 'number' && steps > 0) store.setSteps(todayISO(), steps);
      setHc({ connected: true, hr, resting, steps, busy: false });
    } catch (e) {
      setHc((s) => ({ ...s, busy: false, error: getErrorMessage(e) }));
    }
    // store.setSteps is stable enough for a manual refresh.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const connect = async () => {
    setHc((s) => ({ ...s, busy: true, error: undefined }));
    try {
      const r = await connectHealthData();
      if (!r.heartRate && !r.steps) setHc({ connected: false, busy: false, error: t('health.notGranted', 'Permission was not granted. You can allow it in Health Connect.') });
      else await refresh();
    } catch (e) {
      setHc({ connected: false, busy: false, error: getErrorMessage(e) });
    }
  };

  const openAdd = (tr: TrackerDef) => {
    setAdding(tr);
    setValue(tr.scale ? '3' : '');
    setValue2('');
    setNote('');
    setDay(todayISO());
  };

  const save = () => {
    if (!adding) return;
    const v = num(value);
    if (!(v > 0)) return;
    store.addHealthEntry({
      trackerId: adding.id,
      dateISO: day,
      time: day === todayISO() ? nowHHMM() : '12:00',
      value: adding.scale ? v : fromDisplay(adding, v),
      value2: adding.dual && num(value2) > 0 ? num(value2) : undefined,
      note: note.trim() || undefined,
    });
    setAdding(null);
  };

  const latest = (id: string) => store.healthEntries.find((e) => e.trackerId === id);
  const fmtEntry = (tr: TrackerDef, e: HealthEntry) =>
    tr.scale ? `${FACES[Math.min(Math.max(Math.round(e.value), 1), 5) - 1]} ${e.value}/5` : tr.dual ? `${Math.round(e.value)}/${Math.round(e.value2 ?? 0)} ${tr.unit}` : `${toDisplay(tr, e.value)} ${unitOf(tr)}`;

  const remove = (e: HealthEntry) =>
    Alert.alert(t('health.deleteQ', 'Delete this entry?'), undefined, [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('common.delete', 'Delete'), style: 'destructive', onPress: () => store.removeHealthEntry(e.id) },
    ]);

  const addSheet = (
    <Sheet visible={!!adding} onClose={() => setAdding(null)} title={adding ? t(`trackers.${adding.id}`, adding.name) : undefined}>
      {adding ? (
        <View style={{ padding: 16 }}>
          {adding.scale ? (
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              {FACES.map((f, i) => (
                <Touch key={f} onPress={() => setValue(String(i + 1))} style={[styles.face, value === String(i + 1) && { borderColor: colors.accent, backgroundColor: colors.selected }]}>
                  <Txt size={30}>{f}</Txt>
                  <Txt size={13} color={colors.textMuted}>
                    {i + 1}
                  </Txt>
                </Touch>
              ))}
            </View>
          ) : adding.dual ? (
            <View style={{ flexDirection: 'row' }}>
              <View style={{ flex: 1, marginRight: 8 }}>
                <Field label={t(`trackerLabels.${adding.id}.l1`, adding.dual.label1)} value={value} onChangeText={setValue} keyboardType="number-pad" autoFocus notchBg={colors.surface} />
              </View>
              <View style={{ flex: 1, marginLeft: 8 }}>
                <Field label={t(`trackerLabels.${adding.id}.l2`, adding.dual.label2)} value={value2} onChangeText={setValue2} keyboardType="number-pad" notchBg={colors.surface} suffix={adding.unit} />
              </View>
            </View>
          ) : (
            <Field label={t(`trackers.${adding.id}`, adding.name)} value={value} onChangeText={setValue} keyboardType="decimal-pad" autoFocus suffix={unitOf(adding)} notchBg={colors.surface} />
          )}
          <View style={{ flexDirection: 'row', marginTop: 14 }}>
            {[0, -1, -2].map((d) => {
              const iso = addDaysISO(todayISO(), d);
              return <Chip key={d} label={d === 0 ? t('common.today') : d === -1 ? t('common.yesterday') : shortDate(iso)} selected={day === iso} onPress={() => setDay(iso)} />;
            })}
          </View>
          <View style={{ marginTop: 10 }}>
            <Field label={t('health.note', 'Note (optional)')} value={note} onChangeText={setNote} notchBg={colors.surface} autoCapitalize="sentences" />
          </View>
          <PillButton label={t('common.save')} size="lg" style={{ marginTop: 16 }} disabled={!(num(value) > 0) || (!!adding.dual && !(num(value2) > 0))} onPress={save} />
        </View>
      ) : null}
    </Sheet>
  );

  // ---------- one tracker ----------
  const tracker = params.tracker ? trackerById(params.tracker) : undefined;
  if (tracker) {
    const entries = store.healthEntries.filter((e) => e.trackerId === tracker.id);
    const points = [...entries]
      .sort((a, b) => `${a.dateISO} ${a.time}`.localeCompare(`${b.dateISO} ${b.time}`))
      .map((e) => ({ dateISO: e.dateISO, value: tracker.scale ? e.value : toDisplay(tracker, e.value) }));
    const from = addDaysISO(todayISO(), -89);
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <AppHeader title={t(`trackers.${tracker.id}`, tracker.name)} right={<IconBtn name="plus" size={28} onPress={() => openAdd(tracker)} />} />
        <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}>
          {points.length >= 2 ? (
            <MCard style={{ marginTop: 12 }}>
              <Txt size={15} color={colors.textMuted} style={{ marginBottom: 6 }}>
                {t('health.last90', 'Last 90 days')}
              </Txt>
              <WeightLineChart points={points} fromISO={from} toISO={todayISO()} unit={tracker.scale ? '/5' : unitOf(tracker)} />
            </MCard>
          ) : null}
          {entries.length ? (
            entries.map((e) => (
              <Touch key={e.id} feedback="ripple" onLongPress={() => remove(e)} style={styles.entry}>
                <View style={{ flex: 1 }}>
                  <Txt size={16}>
                    {shortDate(e.dateISO)} · {e.time}
                  </Txt>
                  {e.note ? (
                    <Txt size={13} color={colors.textMuted} numberOfLines={2}>
                      {e.note}
                    </Txt>
                  ) : null}
                </View>
                <Txt size={17} color={tracker.color}>
                  {fmtEntry(tracker, e)}
                </Txt>
                <IconBtn name="trash-can-outline" size={20} color={colors.textMuted} box={36} onPress={() => remove(e)} />
              </Touch>
            ))
          ) : (
            <EmptyState icon={tracker.icon} text={t('health.noEntries', 'No entries yet. Tap + to add your first one.')} action={{ label: t('health.addEntry', 'Add Entry'), onPress: () => openAdd(tracker) }} />
          )}
        </ScrollView>
        {addSheet}
      </View>
    );
  }

  // ---------- overview ----------
  const enabled = TRACKERS.filter((x) => store.enabledTrackers.includes(x.id));

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader
        title={t('me.health', 'My Health')}
        right={
          <MoreMenu
            color={colors.textPrimary}
            items={[
              { label: t('health.customize', 'Customize'), onPress: () => router.push('/app-settings?section=catalog') },
              { label: t('timeline.health', 'My Health Timeline'), onPress: () => router.push('/timeline/health') },
              { label: t('settings.s.devices', 'Apps & Devices'), onPress: () => router.push('/devices') },
            ]}
          />
        }
      />
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}>
        {isHeartRateTrackingSupported() ? (
          <MCard style={{ marginTop: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <IconCircle name="watch-variant" color={colors.accent} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Txt size={17} weight="medium">
                  Health Connect
                </Txt>
                <Txt size={14} color={colors.textMuted}>
                  {hc.connected ? t('health.hcConnected', 'Syncing heart rate and steps') : t('health.hcSub', 'Sync heart rate and steps from your watch or phone')}
                </Txt>
              </View>
              {hc.connected ? <IconBtn name="refresh" size={24} onPress={refresh} disabled={hc.busy} /> : null}
            </View>
            {hc.connected ? (
              <View style={styles.hcRow}>
                <View style={styles.hcStat}>
                  <Txt size={22} color={colors.red}>
                    {hc.hr ? hc.hr.bpm : '—'}
                  </Txt>
                  <Txt size={12} color={colors.textMuted} align="center">
                    {t('health.hr', 'Heart rate')}
                    {hc.hr ? `\n${timeAgo(hc.hr.time)}` : ''}
                  </Txt>
                </View>
                <View style={styles.hcStat}>
                  <Txt size={22} color={colors.red}>
                    {hc.resting ?? '—'}
                  </Txt>
                  <Txt size={12} color={colors.textMuted} align="center">
                    {t('health.resting', 'Resting HR\n7-day avg')}
                  </Txt>
                </View>
                <View style={styles.hcStat}>
                  <Txt size={22} color={colors.green}>
                    {hc.steps ?? store.steps[todayISO()] ?? '—'}
                  </Txt>
                  <Txt size={12} color={colors.textMuted} align="center">
                    {t('health.stepsToday', 'Steps today')}
                  </Txt>
                </View>
              </View>
            ) : (
              <PillButton label={t('health.connect', 'Connect')} style={{ marginTop: 14, alignSelf: 'flex-start' }} loading={hc.busy} onPress={connect} />
            )}
            {hc.error ? (
              <Txt size={13} color={colors.red} style={{ marginTop: 8 }}>
                {hc.error}
              </Txt>
            ) : null}
          </MCard>
        ) : null}

        {TRACKER_GROUPS.map((g) => {
          const list = enabled.filter((x) => x.group === g.id);
          if (!list.length) return null;
          return (
            <View key={g.id}>
              <Txt size={18} weight="medium" style={styles.groupTitle}>
                {t(`trackers.group.${g.id}`, g.label)}
              </Txt>
              {list.map((tr) => {
                const e = latest(tr.id);
                return (
                  <Touch key={tr.id} feedback="ripple" onPress={() => router.push(`/health?tracker=${tr.id}`)} style={styles.row}>
                    <IconCircle name={tr.icon} color={tr.color} size={42} />
                    <View style={{ flex: 1, marginLeft: 14 }}>
                      <Txt size={17}>{t(`trackers.${tr.id}`, tr.name)}</Txt>
                      <Txt size={14} color={colors.textMuted}>
                        {e ? `${fmtEntry(tr, e)} · ${shortDate(e.dateISO)}` : t('health.noData', 'No data yet')}
                      </Txt>
                    </View>
                    <IconBtn name="plus-circle-outline" size={28} color={colors.accent} onPress={() => openAdd(tr)} />
                  </Touch>
                );
              })}
            </View>
          );
        })}

        <View style={styles.links}>
          <Link label={t('health.customize', 'Customize')} size={17} weight="regular" onPress={() => router.push('/app-settings?section=catalog')} />
          <Link label={t('settings.s.catalog', 'Health Catalog')} size={17} weight="regular" onPress={() => router.push('/app-settings?section=catalog')} style={{ marginTop: 14 }} />
          <Link label={t('timeline.health', 'My Health Timeline')} size={17} weight="regular" onPress={() => router.push('/timeline/health')} style={{ marginTop: 14 }} />
        </View>
      </ScrollView>
      {addSheet}
    </View>
  );
}

const styles = StyleSheet.create({
  groupTitle: { paddingHorizontal: 16, paddingTop: 24, paddingBottom: 6 },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10 },
  entry: { flexDirection: 'row', alignItems: 'center', paddingLeft: 16, paddingRight: 6, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.divider },
  hcRow: { flexDirection: 'row', marginTop: 14 },
  hcStat: { flex: 1, alignItems: 'center' },
  face: { width: 60, height: 72, borderRadius: 12, borderWidth: 1.5, borderColor: '#3A3A3C', alignItems: 'center', justifyContent: 'center' },
  links: { alignItems: 'flex-end', paddingHorizontal: 18, paddingTop: 26 },
});
