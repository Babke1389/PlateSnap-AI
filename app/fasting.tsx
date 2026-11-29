import { router } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { FASTING_PROTOCOLS, FASTING_STAGES, LEVEL_COLOR, protocolById } from '../src/data/fasting';
import { currentLocaleTag, toLocalISODate } from '../src/lib/calories';
import { shortDate } from '../src/lib/format';
import { cancelReminder, scheduleOnce } from '../src/lib/notifications';
import { useStore } from '../src/lib/store';
import { FastingSession } from '../src/lib/types';
import { colors } from '../src/theme';
import { AppHeader } from '../src/ui/AppHeader';
import { MCard } from '../src/ui/Card';
import { Chip } from '../src/ui/Chip';
import { MoreMenu } from '../src/ui/MoreMenu';
import { PillButton } from '../src/ui/PillButton';
import { Sheet } from '../src/ui/Sheet';
import { Icon, Link, Touch } from '../src/ui/Touch';
import { Txt } from '../src/ui/Txt';

const RING = 250;
const STROKE = 18;

function hms(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

function hm(ms: number): string {
  const totalMin = Math.max(0, Math.round(ms / 60000));
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return h ? `${h} h ${m} min` : `${m} min`;
}

function clock(d: Date): string {
  return d.toLocaleTimeString(currentLocaleTag(), { hour: '2-digit', minute: '2-digit' });
}

function duration(s: FastingSession): number {
  return new Date(s.endedAt).getTime() - new Date(s.startedAt).getTime();
}

export default function FastingScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const store = useStore();
  const { fasting } = store;
  const protocol = protocolById(fasting.protocolId);
  const [now, setNow] = useState(Date.now());
  const [startSheet, setStartSheet] = useState(false);

  useEffect(() => {
    if (!fasting.activeStart) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [fasting.activeStart]);

  const active = !!fasting.activeStart;
  const startMs = fasting.activeStart ? new Date(fasting.activeStart).getTime() : 0;
  const elapsed = active ? now - startMs : 0;
  const targetMs = protocol.fastH * 3600000;
  const pct = active ? Math.min(elapsed / targetMs, 1) : 0;
  const elapsedH = elapsed / 3600000;
  const stageIdx = active ? FASTING_STAGES.reduce((acc, s, i) => (elapsedH >= s.fromH ? i : acc), 0) : -1;

  // Last time the user ate: newest meal logged today or yesterday.
  const lastMeal = useMemo(() => {
    const recent = store.meals
      .map((m) => new Date(m.createdAt).getTime())
      .filter((ms) => Date.now() - ms < 24 * 3600000 && ms <= Date.now())
      .sort((a, b) => b - a);
    return recent[0];
  }, [store.meals]);

  const stats = useMemo(() => {
    const done = fasting.sessions.filter((s) => duration(s) >= s.targetHours * 3600000);
    const longest = fasting.sessions.reduce((m, s) => Math.max(m, duration(s)), 0);
    const weekAgo = Date.now() - 7 * 86400000;
    const recent = fasting.sessions.filter((s) => new Date(s.endedAt).getTime() >= weekAgo);
    const avg = recent.length ? recent.reduce((a, s) => a + duration(s), 0) / recent.length : 0;
    // Consecutive days (ending today or yesterday) with a completed fast.
    const days = new Set(done.map((s) => toLocalISODate(new Date(s.endedAt))));
    let streak = 0;
    const cursor = new Date();
    if (!days.has(toLocalISODate(cursor))) cursor.setDate(cursor.getDate() - 1);
    while (days.has(toLocalISODate(cursor))) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }
    return { completed: done.length, longest, avg, streak };
  }, [fasting.sessions]);

  const start = async (at: Date) => {
    setStartSheet(false);
    const startISO = at.toISOString();
    let notificationId: string | null = null;
    if (store.settings.fastingNotifications) {
      notificationId = await scheduleOnce(
        t('fasting.doneTitle', 'Fast complete 🎉'),
        t('fasting.doneBody', 'You reached your {{h}}-hour fast. Your eating window is open.', { h: protocol.fastH }),
        new Date(at.getTime() + targetMs)
      );
    }
    store.update((s) => ({ ...s, fasting: { ...s.fasting, activeStart: startISO, notificationId } }));
  };

  const end = () => {
    const finish = () => {
      if (fasting.notificationId) cancelReminder(fasting.notificationId);
      if (elapsed < 60000) {
        store.update((s) => ({ ...s, fasting: { ...s.fasting, activeStart: null, notificationId: null } }));
        return;
      }
      store.endFast();
      store.update((s) => ({ ...s, fasting: { ...s.fasting, notificationId: null } }));
    };
    if (elapsed < 60000) return finish();
    Alert.alert(
      t('fasting.endQ', 'End your fast?'),
      pct >= 1
        ? t('fasting.endDone', 'Great job! You fasted {{time}}.', { time: hm(elapsed) })
        : t('fasting.endEarly', 'You fasted {{time}} of your {{h}}-hour goal. End it anyway?', { time: hm(elapsed), h: protocol.fastH }),
      [
        { text: t('common.cancel'), style: 'cancel' },
        { text: t('fasting.end', 'End Fast'), onPress: finish },
      ]
    );
  };

  const choose = (id: string) => {
    if (active && fasting.notificationId) {
      // Re-time the reminder for the new goal.
      cancelReminder(fasting.notificationId);
      const p = protocolById(id);
      scheduleOnce(
        t('fasting.doneTitle', 'Fast complete 🎉'),
        t('fasting.doneBody', 'You reached your {{h}}-hour fast. Your eating window is open.', { h: p.fastH }),
        new Date(startMs + p.fastH * 3600000)
      ).then((nid) => store.update((s) => ({ ...s, fasting: { ...s.fasting, notificationId: nid } })));
    }
    store.update((s) => ({ ...s, fasting: { ...s.fasting, protocolId: id } }));
  };

  const removeSession = (id: string) =>
    Alert.alert(t('fasting.deleteQ', 'Delete this fast from your history?'), undefined, [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('common.delete', 'Delete'), style: 'destructive', onPress: () => store.update((s) => ({ ...s, fasting: { ...s.fasting, sessions: s.fasting.sessions.filter((x) => x.id !== id) } })) },
    ]);

  const r = (RING - STROKE) / 2;
  const circ = 2 * Math.PI * r;
  const stage = stageIdx >= 0 ? FASTING_STAGES[stageIdx] : null;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader
        title={t('dash.fasting', 'Intermittent Fasting')}
        right={
          <MoreMenu
            color={colors.textPrimary}
            items={[
              { label: t('fasting.settings', 'Fasting Settings'), onPress: () => router.push('/app-settings?section=fasting') },
              { label: t('common.help', 'Help'), onPress: () => router.push('/help?topic=fasting') },
            ]}
          />
        }
      />
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}>
        <View style={styles.ringWrap}>
          <Svg width={RING} height={RING}>
            <Defs>
              <LinearGradient id="fastGrad" x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0" stopColor="#F86A2C" />
                <Stop offset="1" stopColor="#F5C242" />
              </LinearGradient>
            </Defs>
            <Circle cx={RING / 2} cy={RING / 2} r={r} stroke="#2C2C2E" strokeWidth={STROKE} fill="none" />
            {active ? (
              <Circle
                cx={RING / 2}
                cy={RING / 2}
                r={r}
                stroke={pct >= 1 ? colors.green : 'url(#fastGrad)'}
                strokeWidth={STROKE}
                strokeLinecap="round"
                fill="none"
                strokeDasharray={`${circ} ${circ}`}
                strokeDashoffset={circ * (1 - pct)}
                transform={`rotate(-90 ${RING / 2} ${RING / 2})`}
              />
            ) : null}
          </Svg>
          <View style={styles.ringCenter}>
            <Txt size={15} color={colors.textMuted}>
              {active ? (pct >= 1 ? t('fasting.goalReached', 'Goal reached!') : t('fasting.fasting', 'Fasting')) : t('fasting.notFasting', 'Not fasting')}
            </Txt>
            <Txt size={38} weight="medium" style={{ marginTop: 4, fontVariant: ['tabular-nums'] }}>
              {active ? hms(elapsed) : `${protocol.fastH}:00`}
            </Txt>
            <Txt size={15} color={colors.textMuted} style={{ marginTop: 4 }}>
              {active ? t('fasting.ofGoal', '{{p}}% of {{h}} h', { p: Math.round(pct * 100), h: protocol.fastH }) : t('fasting.hoursGoal', '{{h}} h fast · {{e}} h eating', { h: protocol.fastH, e: protocol.eatH })}
            </Txt>
          </View>
        </View>

        {active ? (
          <View style={styles.times}>
            <View style={{ alignItems: 'center', flex: 1 }}>
              <Txt size={13} color={colors.textMuted}>
                {t('fasting.started', 'Started')}
              </Txt>
              <Txt size={17} style={{ marginTop: 2 }}>
                {clock(new Date(startMs))}
              </Txt>
            </View>
            <View style={{ alignItems: 'center', flex: 1 }}>
              <Txt size={13} color={colors.textMuted}>
                {t('fasting.goalAt', 'Goal')}
              </Txt>
              <Txt size={17} style={{ marginTop: 2 }}>
                {clock(new Date(startMs + targetMs))}
              </Txt>
            </View>
            <View style={{ alignItems: 'center', flex: 1 }}>
              <Txt size={13} color={colors.textMuted}>
                {pct >= 1 ? t('fasting.extra', 'Extra') : t('fasting.remaining', 'Remaining')}
              </Txt>
              <Txt size={17} style={{ marginTop: 2 }} color={pct >= 1 ? colors.green : colors.textPrimary}>
                {hm(Math.abs(targetMs - elapsed))}
              </Txt>
            </View>
          </View>
        ) : null}

        <View style={{ paddingHorizontal: 24, marginTop: 18 }}>
          {active ? (
            <PillButton label={t('fasting.end', 'End Fast')} variant="danger" size="lg" onPress={end} />
          ) : (
            <>
              <PillButton label={t('fasting.start', 'Start Fast')} variant="green" size="lg" onPress={() => start(new Date())} />
              <Link label={t('fasting.startedEarlier', 'Started earlier?')} size={16} weight="regular" style={{ alignSelf: 'center', marginTop: 14 }} onPress={() => setStartSheet(true)} />
            </>
          )}
        </View>

        {stage ? (
          <MCard style={{ marginTop: 20 }}>
            <Txt size={13} color={colors.textMuted}>
              {t('fasting.stageNow', 'Right now')}
            </Txt>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
              <Txt size={34}>{stage.emoji}</Txt>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Txt size={17} weight="medium">
                  {t(`fasting.stage.${stage.key}.title`, stage.title)}
                </Txt>
                <Txt size={14} color={colors.textSecondary} lh={20} style={{ marginTop: 2 }}>
                  {t(`fasting.stage.${stage.key}.text`, stage.text)}
                </Txt>
              </View>
            </View>
            <View style={styles.stageBar}>
              {FASTING_STAGES.map((s, i) => (
                <View key={s.key} style={[styles.stageSeg, { backgroundColor: i <= stageIdx ? '#F7863A' : '#3A3A3C' }]} />
              ))}
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}>
              {FASTING_STAGES.map((s) => (
                <Txt key={s.key} size={11} color={colors.textMuted}>
                  {s.fromH} h
                </Txt>
              ))}
            </View>
          </MCard>
        ) : null}

        <Txt size={18} weight="medium" style={styles.section}>
          {t('fasting.schedule', 'Fasting Schedule')}
        </Txt>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 12 }}>
          {FASTING_PROTOCOLS.map((p) => {
            const sel = p.id === protocol.id;
            return (
              <Touch key={p.id} onPress={() => choose(p.id)} style={[styles.proto, sel && styles.protoSel]}>
                <Txt size={26} weight="semibold">
                  {p.id}
                </Txt>
                <Txt size={13} color={colors.textSecondary} align="center" style={{ marginTop: 4 }}>
                  {t('fasting.protoSub', '{{f}} h fast\n{{e}} h eating', { f: p.fastH, e: p.eatH })}
                </Txt>
                <View style={[styles.level, { backgroundColor: LEVEL_COLOR[p.level] + '33' }]}>
                  <Txt size={12} color={LEVEL_COLOR[p.level]}>
                    {t(`fasting.level.${p.level}`, { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' }[p.level])}
                  </Txt>
                </View>
                {sel ? <Icon name="check-circle" size={22} color={colors.accent} style={{ position: 'absolute', top: 8, right: 8 }} /> : null}
              </Touch>
            );
          })}
        </ScrollView>

        <Txt size={18} weight="medium" style={styles.section}>
          {t('fasting.stats', 'My Fasting Stats')}
        </Txt>
        <View style={styles.statsRow}>
          {[
            { label: t('fasting.statStreak', 'Streak'), value: t('fasting.days', { count: stats.streak, defaultValue_one: '{{count}} day', defaultValue_other: '{{count}} days' }) },
            { label: t('fasting.statDone', 'Completed'), value: String(stats.completed) },
            { label: t('fasting.statLongest', 'Longest'), value: stats.longest ? hm(stats.longest) : '—' },
            { label: t('fasting.statAvg', '7-day avg'), value: stats.avg ? hm(stats.avg) : '—' },
          ].map((s) => (
            <View key={s.label} style={styles.stat}>
              <Txt size={16} weight="medium" align="center" numberOfLines={1}>
                {s.value}
              </Txt>
              <Txt size={12} color={colors.textMuted} align="center" style={{ marginTop: 2 }}>
                {s.label}
              </Txt>
            </View>
          ))}
        </View>

        <Txt size={18} weight="medium" style={styles.section}>
          {t('fasting.history', 'History')}
        </Txt>
        {fasting.sessions.length ? (
          fasting.sessions.slice(0, 30).map((s) => {
            const d = duration(s);
            const ok = d >= s.targetHours * 3600000;
            return (
              <Touch key={s.id} feedback="ripple" onLongPress={() => removeSession(s.id)} style={styles.histRow}>
                <Icon name={ok ? 'check-circle' : 'circle-outline'} size={24} color={ok ? colors.green : colors.textMuted} />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Txt size={16}>{shortDate(toLocalISODate(new Date(s.endedAt)))}</Txt>
                  <Txt size={13} color={colors.textMuted}>
                    {clock(new Date(s.startedAt))} – {clock(new Date(s.endedAt))}
                  </Txt>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Txt size={16} color={ok ? colors.green : colors.textPrimary}>
                    {hm(d)}
                  </Txt>
                  <Txt size={12} color={colors.textMuted}>
                    {t('fasting.goalH', 'goal {{h}} h', { h: s.targetHours })}
                  </Txt>
                </View>
              </Touch>
            );
          })
        ) : (
          <Txt size={15} color={colors.textMuted} style={{ paddingHorizontal: 16 }} lh={21}>
            {t('fasting.noHistory', 'Your completed fasts will appear here.')}
          </Txt>
        )}

        <Txt size={13} color={colors.textFaint} lh={19} style={{ padding: 16, marginTop: 10 }}>
          {t(
            'fasting.safety',
            "Fasting isn't for everyone. Talk to your doctor first if you are pregnant or breastfeeding, have diabetes or another medical condition, take medication, or have a history of eating disorders. Drink water and stop if you feel unwell."
          )}
        </Txt>
      </ScrollView>

      <Sheet visible={startSheet} onClose={() => setStartSheet(false)} title={t('fasting.whenStarted', 'When did your fast start?')}>
        <View style={{ padding: 16, flexDirection: 'row', flexWrap: 'wrap' }}>
          {lastMeal ? (
            <Chip
              label={t('fasting.sinceMeal', 'Since my last meal ({{time}})', { time: clock(new Date(lastMeal)) })}
              onPress={() => start(new Date(lastMeal))}
              style={{ marginBottom: 8 }}
            />
          ) : null}
          {[0.5, 1, 2, 3, 4, 6, 8].map((h) => (
            <Chip
              key={h}
              label={h < 1 ? t('fasting.minAgo', '{{n}} min ago', { n: h * 60 }) : t('fasting.hAgo', '{{n}} h ago', { n: h })}
              onPress={() => start(new Date(Date.now() - h * 3600000))}
              style={{ marginBottom: 8 }}
            />
          ))}
        </View>
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  ringWrap: { alignItems: 'center', justifyContent: 'center', marginTop: 24 },
  ringCenter: { position: 'absolute', alignItems: 'center' },
  times: { flexDirection: 'row', marginTop: 16, paddingHorizontal: 16 },
  stageBar: { flexDirection: 'row', marginTop: 14, gap: 4 },
  stageSeg: { flex: 1, height: 6, borderRadius: 3 },
  section: { paddingHorizontal: 16, marginTop: 26, marginBottom: 10 },
  proto: { width: 118, paddingVertical: 14, paddingHorizontal: 8, borderRadius: 14, backgroundColor: colors.surface, alignItems: 'center', marginHorizontal: 4, borderWidth: 2, borderColor: 'transparent' },
  protoSel: { borderColor: colors.accent },
  level: { marginTop: 8, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2 },
  statsRow: { flexDirection: 'row', paddingHorizontal: 12 },
  stat: { flex: 1, backgroundColor: colors.surface, borderRadius: 12, paddingVertical: 12, paddingHorizontal: 4, marginHorizontal: 4 },
  histRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10 },
});
