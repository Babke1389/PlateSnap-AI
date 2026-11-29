import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { addDaysISO, todayISO } from '../src/lib/calories';
import { getErrorMessage } from '../src/lib/errors';
import { shortDate } from '../src/lib/format';
import {
  connectHealthData,
  getStepsForDay,
  hasHeartRatePermission,
  hasStepsPermission,
  isHealthConnectAvailable,
  isHeartRateTrackingSupported,
  openHealthConnectSettings,
} from '../src/lib/healthConnect';
import { useStore } from '../src/lib/store';
import { colors } from '../src/theme';
import { AppHeader } from '../src/ui/AppHeader';
import { IconCircle, MCard } from '../src/ui/Card';
import { PillButton } from '../src/ui/PillButton';
import { Icon, Link } from '../src/ui/Touch';
import { Txt } from '../src/ui/Txt';

export default function DevicesScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const store = useStore();
  const supported = isHeartRateTrackingSupported();
  const [state, setState] = useState<{ available: boolean | null; hr: boolean; steps: boolean; busy: boolean; msg?: string; error?: string }>({ available: null, hr: false, steps: false, busy: false });

  const check = useCallback(async () => {
    if (!supported) return;
    try {
      const available = await isHealthConnectAvailable();
      const [hr, steps] = available ? await Promise.all([hasHeartRatePermission(), hasStepsPermission()]) : [false, false];
      setState((s) => ({ ...s, available, hr, steps }));
    } catch (e) {
      setState((s) => ({ ...s, available: false, error: getErrorMessage(e) }));
    }
  }, [supported]);

  useEffect(() => {
    check();
  }, [check]);

  const connect = async () => {
    setState((s) => ({ ...s, busy: true, error: undefined, msg: undefined }));
    try {
      const r = await connectHealthData();
      setState((s) => ({ ...s, busy: false, hr: r.heartRate, steps: r.steps }));
    } catch (e) {
      setState((s) => ({ ...s, busy: false, error: getErrorMessage(e) }));
    }
  };

  // Pull the last 7 days of steps into the diary.
  const syncSteps = async () => {
    setState((s) => ({ ...s, busy: true, error: undefined, msg: undefined }));
    try {
      let days = 0;
      for (let i = 0; i < 7; i++) {
        const d = addDaysISO(todayISO(), -i);
        const n = await getStepsForDay(d);
        if (typeof n === 'number' && n > 0) {
          store.setSteps(d, n);
          days += 1;
        }
      }
      setState((s) => ({
        ...s,
        busy: false,
        msg: days ? t('devices.synced', { count: days, defaultValue_one: 'Steps synced for {{count}} day.', defaultValue_other: 'Steps synced for {{count}} days.' }) : t('devices.noSteps', 'Health Connect has no steps for the last 7 days yet.'),
      }));
    } catch (e) {
      setState((s) => ({ ...s, busy: false, error: getErrorMessage(e) }));
    }
  };

  const connected = state.hr || state.steps;
  const lastSteps = Object.entries(store.steps)
    .sort((a, b) => b[0].localeCompare(a[0]))
    .slice(0, 3);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader title={t('settings.s.devices', 'Apps & Devices')} />
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}>
        <MCard style={{ marginTop: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <IconCircle name="heart-pulse" color={colors.red} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Txt size={18} weight="medium">
                Health Connect
              </Txt>
              <Txt size={14} color={connected ? colors.green : colors.textMuted}>
                {!supported
                  ? t('devices.androidOnly', 'Available on Android phones')
                  : state.available === false
                    ? t('devices.notInstalled', 'Not installed or needs an update')
                    : connected
                      ? t('devices.connected', 'Connected')
                      : t('devices.notConnected', 'Not connected')}
              </Txt>
            </View>
          </View>
          <Txt size={15} color={colors.textSecondary} lh={21} style={{ marginTop: 12 }}>
            {t('devices.hcText', 'Health Connect is the shared health store on Android. PlateSnap AI reads your heart rate, resting heart rate and steps from it.')}
          </Txt>
          {supported ? (
            <View style={{ marginTop: 14 }}>
              <Row ok={state.hr} label={t('devices.hr', 'Heart rate & resting heart rate')} />
              <Row ok={state.steps} label={t('devices.steps', 'Steps')} />
              {connected ? (
                <>
                  <PillButton label={t('devices.syncSteps', 'Sync Steps Now')} style={{ marginTop: 14 }} loading={state.busy} onPress={syncSteps} />
                  <Link label={t('devices.openHc', 'Open Health Connect settings')} size={16} weight="regular" style={{ marginTop: 14 }} onPress={openHealthConnectSettings} />
                </>
              ) : (
                <PillButton label={t('health.connect', 'Connect')} style={{ marginTop: 14 }} loading={state.busy} onPress={connect} />
              )}
            </View>
          ) : null}
          {state.msg ? (
            <Txt size={14} color={colors.green} style={{ marginTop: 10 }}>
              {state.msg}
            </Txt>
          ) : null}
          {state.error ? (
            <Txt size={14} color={colors.red} style={{ marginTop: 10 }}>
              {state.error}
            </Txt>
          ) : null}
          {lastSteps.length ? (
            <View style={{ marginTop: 14 }}>
              {lastSteps.map(([d, n]) => (
                <Txt key={d} size={14} color={colors.textMuted}>
                  {shortDate(d)}: {n} {t('devices.stepsUnit', 'steps')}
                </Txt>
              ))}
            </View>
          ) : null}
        </MCard>

        <MCard>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <IconCircle name="watch-variant" color={colors.accent} />
            <Txt size={18} weight="medium" style={{ marginLeft: 12, flex: 1 }}>
              {t('devices.watches', 'Watches, bands and scales')}
            </Txt>
          </View>
          <Txt size={15} color={colors.textSecondary} lh={21} style={{ marginTop: 12 }}>
            {t(
              'devices.watchesText',
              'Samsung Health, Fitbit, Garmin Connect, Mi Fitness, Withings and most other device apps can share data with Health Connect. Turn on sharing in your device app, then connect Health Connect above.'
            )}
          </Txt>
        </MCard>
      </ScrollView>
    </View>
  );
}

function Row({ ok, label }: { ok: boolean; label: string }) {
  return (
    <View style={styles.row}>
      <Icon name={ok ? 'check-circle' : 'circle-outline'} size={22} color={ok ? colors.green : colors.textMuted} />
      <Txt size={15} style={{ marginLeft: 10 }}>
        {label}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 4 },
});
