import { router, useLocalSearchParams } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Linking, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { currentLocaleTag } from '../src/lib/calories';
import { CoachIcon } from '../src/dashboard/Cards';
import { dietById } from '../src/data/diets';
import { TRACKER_GROUPS, TRACKERS } from '../src/data/trackers';
import i18n from '../src/i18n';
import { LANGUAGE_NATIVE_NAME, SUPPORTED_LANGUAGES, SupportedLanguage } from '../src/i18n/languageDetector';
import { getErrorMessage } from '../src/lib/errors';
import { kgToDisplay } from '../src/lib/format';
import { cancelReminder, notificationsSupported, scheduleDailyReminder, scheduleWeeklyReminder } from '../src/lib/notifications';
import { isPurchasesConfigured, restorePurchases } from '../src/lib/purchases';
import { useStore } from '../src/lib/store';
import { Reminder } from '../src/lib/types';
import { colors } from '../src/theme';
import { AppHeader } from '../src/ui/AppHeader';
import { IconCircle } from '../src/ui/Card';
import { Field } from '../src/ui/Field';
import { PillButton } from '../src/ui/PillButton';
import { SearchBar } from '../src/ui/SearchBar';
import { Sheet } from '../src/ui/Sheet';
import { TimePicker } from '../src/ui/TimePicker';
import { Toggle } from '../src/ui/Toggle';
import { Icon, IconName, Touch } from '../src/ui/Touch';
import { Txt } from '../src/ui/Txt';

type SectionId =
  | 'logging'
  | 'fasting'
  | 'weight'
  | 'ai'
  | 'completeness'
  | 'weighin'
  | 'catalog'
  | 'plan'
  | 'glucose'
  | 'reminders'
  | 'advice'
  | 'units'
  | 'display'
  | 'devices'
  | 'account'
  | 'subscription';

interface SectionDef {
  id: SectionId;
  icon: IconName;
  color: string;
  title: string;
  group: number;
  // Setting names inside, so search can find them.
  keywords: string[];
}

function pad(n: number) {
  return String(n).padStart(2, '0');
}

interface Choice {
  title: string;
  options: { key: string; label: string }[];
  value: string;
  onPick: (key: string) => void;
}

export default function AppSettingsScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ section?: SectionId }>();
  const store = useStore();
  const { settings, plan, profile } = store;
  const [q, setQ] = useState('');
  const [choice, setChoice] = useState<Choice | null>(null);
  const [editing, setEditing] = useState<{ id?: string; label: string; hour: number; minute: number } | null>(null);
  const section = params.section;

  const SECTIONS: SectionDef[] = [
    { id: 'logging', icon: 'bowl-mix-outline', color: '#2ED3A0', title: t('settings.s.logging', 'Diet Logging'), group: 0, keywords: [t('settings.glass', 'Water glass size'), t('settings.waterGoal', 'Daily water goal'), t('settings.stepsGoal', 'Daily steps goal'), t('settings.confirmDelete', 'Confirm before deleting'), t('settings.trackedNutrients', 'Nutrients to track')] },
    { id: 'fasting', icon: 'timer-outline', color: '#3FCF5B', title: t('settings.s.fasting', 'Intermittent Fasting'), group: 0, keywords: [t('settings.fastingSchedule', 'Fasting schedule'), t('settings.fastingNotif', 'Fasting notifications')] },
    { id: 'weight', icon: 'chart-line-variant', color: '#6BB6DB', title: t('settings.s.weight', 'Weight Tracking'), group: 0, keywords: [t('settings.weighFreq', 'Weigh-in frequency'), t('settings.weighReminder', 'Weigh-in reminder'), t('settings.goalWeight', 'Goal weight')] },
    { id: 'ai', icon: 'creation', color: '#4FA3F7', title: t('settings.s.ai', 'AI Settings'), group: 0, keywords: [t('dash.aiCoach', 'AI Coach'), t('settings.coachStyle', 'Coach style'), t('settings.aiTries', 'AI tries left today')] },
    { id: 'completeness', icon: 'pencil-outline', color: '#6BB6DB', title: t('settings.s.completeness', 'Completeness Streak Settings'), group: 0, keywords: [t('settings.logReminder', 'Evening logging reminder')] },
    { id: 'weighin', icon: 'scale-bathroom', color: '#3FCF5B', title: t('settings.s.weighin', 'Weigh-in Streak Settings'), group: 0, keywords: [t('settings.showWeighStreak', 'Show weigh-in streak')] },
    { id: 'catalog', icon: 'heart-pulse', color: '#E44251', title: t('settings.s.catalog', 'Health Catalog'), group: 0, keywords: TRACKERS.map((x) => t(`trackers.${x.id}`, x.name)) },
    { id: 'plan', icon: 'target', color: '#6BB6DB', title: t('settings.s.plan', 'My Plan & Personalization'), group: 0, keywords: [t('settings.macros', 'Macro targets'), t('settings.autopilot', 'Advanced Autopilot'), t('dietTools.myDiet', 'My Diet'), t('me.personalInfo', 'Personal Info')] },
    { id: 'glucose', icon: 'water-outline', color: '#E44251', title: t('settings.s.glucose', 'Blood Glucose & Diabetes'), group: 0, keywords: [t('settings.diabetesMode', 'Diabetes mode'), t('settings.glucoseUnit', 'Blood glucose unit')] },
    { id: 'reminders', icon: 'bell-cog-outline', color: '#7FA6F0', title: t('settings.s.reminders', 'Reminders & Notifications'), group: 1, keywords: [t('settings.addReminder', 'Add Reminder')] },
    { id: 'advice', icon: 'lightbulb-on-outline', color: '#3FCF5B', title: t('settings.s.advice', 'Advice & Tips'), group: 1, keywords: [t('settings.dailyAdvice', 'Daily advice on Dashboard')] },
    { id: 'units', icon: 'ruler', color: '#2ED3A0', title: t('settings.s.units', 'Units & Conventions'), group: 2, keywords: [t('settings.units', 'Units'), t('settings.language', 'Language'), 'kg', 'lb'] },
    { id: 'display', icon: 'theme-light-dark', color: '#7FA6F0', title: t('settings.s.display', 'Display & Accessibility'), group: 2, keywords: [t('settings.textSize', 'Text size'), t('settings.language', 'Language')] },
    { id: 'devices', icon: 'watch-variant', color: '#6BB6DB', title: t('settings.s.devices', 'Apps & Devices'), group: 3, keywords: ['Health Connect', t('settings.heartRate', 'Heart rate')] },
    { id: 'account', icon: 'account-outline', color: '#4FC3E0', title: t('settings.s.account', 'Account & Privacy'), group: 4, keywords: [t('settings.backup', 'Backup'), t('settings.export', 'Export data'), t('settings.deleteData', 'Delete all data')] },
    { id: 'subscription', icon: 'star-shooting-outline', color: '#F5C242', title: t('settings.s.subscription', 'Manage Subscription'), group: 4, keywords: [t('settings.restore', 'Restore Purchases'), 'Premium'] },
  ];

  const open = (id: SectionId) => {
    if (id === 'devices') router.push('/devices');
    else if (id === 'account') router.push('/account');
    else router.push(`/app-settings?section=${id}`);
  };

  const results = useMemo(() => {
    const qq = q.trim().toLowerCase();
    if (!qq) return null;
    const out: { s: SectionDef; label: string }[] = [];
    for (const s of SECTIONS) {
      if (s.title.toLowerCase().includes(qq)) out.push({ s, label: s.title });
      for (const k of s.keywords) if (k.toLowerCase().includes(qq)) out.push({ s, label: k });
    }
    return out;
    // SECTIONS is rebuilt every render from t(); q is the only real input.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, t]);

  const sectionIcon = (s: SectionDef, size = 46) => (s.id === 'ai' ? <CoachIcon size={size} /> : <IconCircle name={s.icon} color={s.color} size={size} />);

  // ---------- shared actions ----------
  const pickLanguage = () =>
    setChoice({
      title: t('settings.language', 'Language'),
      options: SUPPORTED_LANGUAGES.map((c) => ({ key: c, label: LANGUAGE_NATIVE_NAME[c] })),
      value: i18n.language,
      onPick: (k) => i18n.changeLanguage(k as SupportedLanguage),
    });

  const pickUnits = () =>
    profile &&
    setChoice({
      title: t('settings.units', 'Units'),
      options: [
        { key: 'metric', label: t('settings.metric', 'Metric (kg, cm)') },
        { key: 'imperial', label: t('settings.imperial', 'Imperial (lb, ft/in)') },
      ],
      value: profile.units,
      onPick: (k) => store.updateProfile({ ...profile, units: k as 'metric' | 'imperial' }),
    });

  const setLogReminder = async (on: boolean) => {
    if (settings.dailyLogReminderId) await cancelReminder(settings.dailyLogReminderId);
    let id: string | null = null;
    if (on) {
      try {
        id = await scheduleDailyReminder(t('settings.logReminderText', "Don't forget to log today's meals."), 20, 30);
      } catch (e) {
        Alert.alert(getErrorMessage(e));
        return;
      }
    }
    store.updateSettings({ dailyLogReminder: on && !!id, dailyLogReminderId: id });
  };

  const setWeighReminder = async (on: boolean, frequency = settings.weighInFrequency) => {
    if (settings.weighInReminderId) await cancelReminder(settings.weighInReminderId);
    let id: string | null = null;
    if (on) {
      const text = t('settings.weighReminderText', 'Time to weigh in. Step on the scale before breakfast.');
      try {
        id = frequency === 'daily' ? await scheduleDailyReminder(text, 7, 30) : await scheduleWeeklyReminder(text, 2, 7, 30);
      } catch (e) {
        Alert.alert(getErrorMessage(e));
        return;
      }
    }
    store.updateSettings({ weighInReminder: on && !!id, weighInReminderId: id, weighInFrequency: frequency });
  };

  const pickFrequency = () =>
    setChoice({
      title: t('settings.weighFreq', 'Weigh-in frequency'),
      options: [
        { key: 'weekly', label: t('settings.weekly', 'Weekly') },
        { key: 'daily', label: t('settings.daily', 'Daily') },
      ],
      value: settings.weighInFrequency,
      onPick: (k) => {
        const f = k as 'daily' | 'weekly';
        if (settings.weighInReminder) setWeighReminder(true, f);
        else store.updateSettings({ weighInFrequency: f });
      },
    });

  const saveReminder = async () => {
    if (!editing) return;
    const label = editing.label.trim() || t('settings.reminderDefault', 'Log your food');
    try {
      if (editing.id) {
        const old = store.reminders.find((r) => r.id === editing.id);
        if (old?.notificationId) await cancelReminder(old.notificationId);
        const nid = old?.enabled === false ? null : await scheduleDailyReminder(label, editing.hour, editing.minute);
        store.updateReminder(editing.id, { label, hour: editing.hour, minute: editing.minute, notificationId: nid });
      } else {
        const nid = await scheduleDailyReminder(label, editing.hour, editing.minute);
        store.addReminder({ label, hour: editing.hour, minute: editing.minute, enabled: true, notificationId: nid });
      }
      setEditing(null);
    } catch (e) {
      Alert.alert(getErrorMessage(e));
    }
  };

  const toggleReminder = async (r: Reminder, on: boolean) => {
    try {
      if (r.notificationId) await cancelReminder(r.notificationId);
      const nid = on ? await scheduleDailyReminder(r.label, r.hour, r.minute) : null;
      store.updateReminder(r.id, { enabled: on, notificationId: nid });
    } catch (e) {
      Alert.alert(getErrorMessage(e));
    }
  };

  // ---------- section pages ----------
  if (section && SECTIONS.some((s) => s.id === section)) {
    const def = SECTIONS.find((s) => s.id === section)!;
    const tries = store.aiTriesLeft('scan');
    const coachTries = store.aiTriesLeft('coach');
    const diet = plan.dietId ? dietById(plan.dietId) : undefined;
    let body: React.ReactNode = null;

    switch (section) {
      case 'logging':
        body = (
          <>
            <ValueRow
              title={t('settings.glass', 'Water glass size')}
              value={`${settings.glassMl} ml`}
              onPress={() =>
                setChoice({
                  title: t('settings.glass', 'Water glass size'),
                  options: [200, 250, 300, 330, 350, 400, 500].map((v) => ({ key: String(v), label: `${v} ml` })),
                  value: String(settings.glassMl),
                  onPick: (k) => store.updateSettings({ glassMl: Number(k) }),
                })
              }
            />
            <ValueRow
              title={t('settings.waterGoal', 'Daily water goal')}
              value={`${plan.waterGoalMl} ml`}
              onPress={() =>
                setChoice({
                  title: t('settings.waterGoal', 'Daily water goal'),
                  options: Array.from({ length: 11 }, (_, i) => 1500 + i * 250).map((v) => ({ key: String(v), label: `${v} ml` })),
                  value: String(plan.waterGoalMl),
                  onPick: (k) => store.updatePlan({ waterGoalMl: Number(k) }),
                })
              }
            />
            <ValueRow
              title={t('settings.stepsGoal', 'Daily steps goal')}
              value={String(plan.stepsGoal)}
              onPress={() =>
                setChoice({
                  title: t('settings.stepsGoal', 'Daily steps goal'),
                  options: Array.from({ length: 18 }, (_, i) => 3000 + i * 1000).map((v) => ({ key: String(v), label: String(v) })),
                  value: String(plan.stepsGoal),
                  onPick: (k) => store.updatePlan({ stepsGoal: Number(k) }),
                })
              }
            />
            <ToggleRow title={t('settings.confirmDelete', 'Confirm before deleting')} subtitle={t('settings.confirmDeleteSub', 'Ask before removing a logged food')} value={settings.confirmBeforeDelete} onChange={(v) => store.updateSettings({ confirmBeforeDelete: v })} />
            <ValueRow title={t('settings.trackedNutrients', 'Nutrients to track')} onPress={() => router.push('/plan?tab=nutrients')} />
            <ValueRow title={t('drawer.myFoods', 'Manage My Foods')} onPress={() => router.push('/my-foods')} />
            <ValueRow title={t('dash.customizeDashboard', 'Customize Dashboard')} onPress={() => router.push('/customize')} />
          </>
        );
        break;
      case 'fasting':
        body = (
          <>
            <ValueRow title={t('settings.fastingSchedule', 'Fasting schedule')} value={store.fasting.protocolId} onPress={() => router.push('/fasting')} />
            <ToggleRow title={t('settings.fastingNotif', 'Fasting notifications')} subtitle={t('settings.fastingNotifSub', 'Tell me when my fasting goal is reached')} value={settings.fastingNotifications} onChange={(v) => store.updateSettings({ fastingNotifications: v })} />
            <ToggleRow
              title={t('settings.fastingCard', 'Show fasting card on Dashboard')}
              value={!!store.dashboardCards.find((c) => c.id === 'fasting')?.visible}
              onChange={(v) => store.setDashboardCards(store.dashboardCards.map((c) => (c.id === 'fasting' ? { ...c, visible: v } : c)))}
            />
          </>
        );
        break;
      case 'weight': {
        const goal = profile ? kgToDisplay(profile.goalWeightKg, profile.units) : null;
        body = (
          <>
            <ValueRow title={t('settings.weighFreq', 'Weigh-in frequency')} value={settings.weighInFrequency === 'daily' ? t('settings.daily', 'Daily') : t('settings.weekly', 'Weekly')} onPress={pickFrequency} />
            <ToggleRow title={t('settings.weighReminder', 'Weigh-in reminder')} subtitle={settings.weighInFrequency === 'daily' ? t('settings.weighReminderDaily', 'Every day at 07:30') : t('settings.weighReminderWeekly', 'Mondays at 07:30')} value={settings.weighInReminder} onChange={(v) => setWeighReminder(v)} />
            <ValueRow title={t('settings.goalWeight', 'Goal weight')} value={goal ? `${goal.value} ${goal.unit}` : undefined} onPress={() => router.push('/plan?tab=weight')} />
            <ValueRow title={t('weight.history', 'Weight History')} onPress={() => router.push('/weight-history')} />
            <ValueRow title={t('settings.units', 'Units')} value={profile?.units === 'imperial' ? 'lb, ft/in' : 'kg, cm'} onPress={pickUnits} />
          </>
        );
        break;
      }
      case 'ai':
        body = (
          <>
            <ToggleRow title={t('dash.aiCoach', 'AI Coach')} subtitle={t('settings.coachSub', 'Chat with an AI coach that knows your log')} value={settings.aiCoachEnabled} onChange={(v) => store.updateSettings({ aiCoachEnabled: v })} />
            <ValueRow
              title={t('settings.coachStyle', 'Coach style')}
              value={settings.aiCoachTone === 'direct' ? t('settings.direct', 'Direct') : t('settings.friendly', 'Friendly')}
              onPress={() =>
                setChoice({
                  title: t('settings.coachStyle', 'Coach style'),
                  options: [
                    { key: 'friendly', label: t('settings.friendly', 'Friendly') },
                    { key: 'direct', label: t('settings.direct', 'Direct') },
                  ],
                  value: settings.aiCoachTone,
                  onPick: (k) => store.updateSettings({ aiCoachTone: k as 'friendly' | 'direct' }),
                })
              }
            />
            <ValueRow title={t('settings.aiTries', 'AI tries left today')} value={Number.isFinite(tries) ? String(tries) : t('settings.unlimited', 'Unlimited')} />
            <ValueRow title={t('settings.coachTries', 'AI Coach questions left today')} value={Number.isFinite(coachTries) ? String(coachTries) : t('settings.unlimited', 'Unlimited')} />
            <ValueRow title={t('settings.openCoach', 'Open AI Coach')} onPress={() => router.push('/coach')} />
            <ValueRow
              title={t('settings.clearCoach', 'Clear AI Coach chat')}
              titleColor={colors.red}
              onPress={() =>
                Alert.alert(t('settings.clearCoachQ', 'Delete your AI Coach conversation?'), undefined, [
                  { text: t('common.cancel'), style: 'cancel' },
                  { text: t('common.delete', 'Delete'), style: 'destructive', onPress: () => store.update((s) => ({ ...s, coachMessages: [] })) },
                ])
              }
            />
            <Note text={t('settings.aiNote', 'Photos, voice notes and text you send to AI features, plus a short summary of your log for AI Coach, are sent to our AI providers to create answers. AI estimates can be wrong; always check before logging.')} />
          </>
        );
        break;
      case 'completeness':
        body = (
          <>
            <ToggleRow title={t('settings.showCompleteStreak', 'Show completeness streak')} value={settings.completenessStreakEnabled} onChange={(v) => store.updateSettings({ completenessStreakEnabled: v })} />
            <ToggleRow title={t('settings.logReminder', 'Evening logging reminder')} subtitle={t('settings.logReminderSub', 'Every day at 20:30')} value={settings.dailyLogReminder} onChange={setLogReminder} />
            <Note text={t('settings.completeNote', 'A day counts toward your streak when you turn on "Complete Day Food Log" in Meals after logging everything you ate.')} />
            <ValueRow title={t('settings.viewStreaks', 'View Streaks')} onPress={() => router.push('/streaks')} />
          </>
        );
        break;
      case 'weighin':
        body = (
          <>
            <ToggleRow title={t('settings.showWeighStreak', 'Show weigh-in streak')} value={settings.weighInStreakEnabled} onChange={(v) => store.updateSettings({ weighInStreakEnabled: v })} />
            <ValueRow title={t('settings.weighFreq', 'Weigh-in frequency')} value={settings.weighInFrequency === 'daily' ? t('settings.daily', 'Daily') : t('settings.weekly', 'Weekly')} onPress={pickFrequency} />
            <ToggleRow title={t('settings.weighReminder', 'Weigh-in reminder')} value={settings.weighInReminder} onChange={(v) => setWeighReminder(v)} />
            <ValueRow title={t('settings.viewStreaks', 'View Streaks')} onPress={() => router.push('/streaks')} />
          </>
        );
        break;
      case 'catalog':
        body = (
          <>
            <Note text={t('settings.catalogNote', 'Choose what you want to track in My Health.')} />
            {TRACKER_GROUPS.map((g) => (
              <View key={g.id}>
                <Txt size={14} color={colors.accent} style={styles.groupTitle}>
                  {t(`trackers.group.${g.id}`, g.label)}
                </Txt>
                {TRACKERS.filter((x) => x.group === g.id).map((x) => (
                  <ToggleRow
                    key={x.id}
                    icon={x.icon}
                    iconColor={x.color}
                    title={t(`trackers.${x.id}`, x.name)}
                    value={store.enabledTrackers.includes(x.id)}
                    onChange={(v) =>
                      store.update((s) => ({
                        ...s,
                        enabledTrackers: v ? [...s.enabledTrackers.filter((id) => id !== x.id), x.id] : s.enabledTrackers.filter((id) => id !== x.id),
                      }))
                    }
                  />
                ))}
              </View>
            ))}
            <ValueRow title={t('me.health', 'My Health')} onPress={() => router.push('/health')} />
          </>
        );
        break;
      case 'plan':
        body = (
          <>
            <ValueRow title={t('drawer.plan', 'My Weight Goal & Plan')} onPress={() => router.push('/plan')} />
            <ValueRow title={t('me.personalInfo', 'Personal Info')} onPress={() => router.push('/personal-info')} />
            <ValueRow title={t('dietTools.myDiet', 'My Diet')} value={diet ? t(`diets.${diet.id}.name`, diet.name) : undefined} onPress={() => router.push('/diets')} />
            <ValueRow title={t('settings.macros', 'Macro targets')} onPress={() => router.push('/plan?tab=macros')} />
            <ValueRow title={t('settings.exercisePlan', 'Exercise plan')} onPress={() => router.push('/plan?tab=exercise')} />
            <ToggleRow title={t('settings.autopilot', 'Advanced Autopilot')} subtitle={t('settings.autopilotSub', 'Adjust my budget weekly from my weight trend')} value={plan.autopilot} onChange={(v) => store.updatePlan({ autopilot: v })} />
            <ValueRow title={t('dash.customizeDashboard', 'Customize Dashboard')} onPress={() => router.push('/customize')} />
          </>
        );
        break;
      case 'glucose':
        body = (
          <>
            <ToggleRow
              title={t('settings.diabetesMode', 'Diabetes mode')}
              subtitle={t('settings.diabetesSub', 'Adds blood glucose and HbA1c tracking to My Health')}
              value={settings.diabetesMode}
              onChange={(v) => {
                store.updateSettings({ diabetesMode: v });
                if (v) store.update((s) => ({ ...s, enabledTrackers: Array.from(new Set([...s.enabledTrackers, 'bloodGlucose', 'hba1c'])) }));
              }}
            />
            <ValueRow
              title={t('settings.glucoseUnit', 'Blood glucose unit')}
              value={settings.glucoseUnit}
              onPress={() =>
                setChoice({
                  title: t('settings.glucoseUnit', 'Blood glucose unit'),
                  options: [
                    { key: 'mg/dL', label: 'mg/dL' },
                    { key: 'mmol/L', label: 'mmol/L' },
                  ],
                  value: settings.glucoseUnit,
                  onPick: (k) => store.updateSettings({ glucoseUnit: k as 'mg/dL' | 'mmol/L' }),
                })
              }
            />
            <ValueRow title={t('settings.logGlucose', 'Log blood glucose')} onPress={() => router.push('/health?tracker=bloodGlucose')} />
            <Note text={t('settings.glucoseNote', 'PlateSnap AI helps you keep records. It does not give medical advice: follow your care team for targets and medication.')} />
          </>
        );
        break;
      case 'reminders':
        body = (
          <>
            {!notificationsSupported ? <Note text={t('settings.notifUnsupported', 'Reminders need the installed app build to work.')} /> : null}
            <ToggleRow title={t('settings.logReminder', 'Evening logging reminder')} subtitle={t('settings.logReminderSub', 'Every day at 20:30')} value={settings.dailyLogReminder} onChange={setLogReminder} />
            <ToggleRow title={t('settings.weighReminder', 'Weigh-in reminder')} subtitle={settings.weighInFrequency === 'daily' ? t('settings.weighReminderDaily', 'Every day at 07:30') : t('settings.weighReminderWeekly', 'Mondays at 07:30')} value={settings.weighInReminder} onChange={(v) => setWeighReminder(v)} />
            <ToggleRow title={t('settings.fastingNotif', 'Fasting notifications')} value={settings.fastingNotifications} onChange={(v) => store.updateSettings({ fastingNotifications: v })} />
            <Txt size={14} color={colors.accent} style={styles.groupTitle}>
              {t('settings.myReminders', 'My Reminders')}
            </Txt>
            {store.reminders.map((r) => (
              <Touch key={r.id} feedback="ripple" onPress={() => setEditing({ id: r.id, label: r.label, hour: r.hour, minute: r.minute })} style={styles.row}>
                <Txt size={22} style={{ width: 70 }} color={r.enabled ? colors.textPrimary : colors.textMuted}>
                  {pad(r.hour)}:{pad(r.minute)}
                </Txt>
                <Txt size={16} style={{ flex: 1 }} numberOfLines={1} color={r.enabled ? colors.textPrimary : colors.textMuted}>
                  {r.label}
                </Txt>
                <Toggle value={r.enabled} onChange={(v) => toggleReminder(r, v)} />
              </Touch>
            ))}
            <PillButton label={t('settings.addReminder', 'Add Reminder')} icon="plus" variant="outline" style={{ margin: 16 }} onPress={() => setEditing({ label: '', hour: 12, minute: 0 })} />
          </>
        );
        break;
      case 'advice':
        body = (
          <>
            <ToggleRow title={t('settings.dailyAdvice', 'Daily advice on Dashboard')} value={settings.adviceEnabled} onChange={(v) => store.updateSettings({ adviceEnabled: v })} />
            <ValueRow title={t('dash.adviceHistory', 'Advice History & Favorites')} onPress={() => router.push('/advice')} />
            <ValueRow title={t('advice.allTitle', 'All Advice')} onPress={() => router.push('/advice?tab=all')} />
          </>
        );
        break;
      case 'units':
        body = (
          <>
            <ValueRow title={t('settings.units', 'Units')} value={profile?.units === 'imperial' ? t('settings.imperial', 'Imperial (lb, ft/in)') : t('settings.metric', 'Metric (kg, cm)')} onPress={pickUnits} />
            <ValueRow title={t('settings.language', 'Language')} value={LANGUAGE_NATIVE_NAME[(i18n.language as SupportedLanguage) ?? 'en'] ?? 'English'} onPress={pickLanguage} />
            <ValueRow title={t('settings.energy', 'Energy')} value={t('settings.kcal', 'Calories (kcal)')} />
            <ValueRow title={t('settings.volume', 'Water')} value="ml" />
          </>
        );
        break;
      case 'display':
        body = (
          <>
            <ValueRow
              title={t('settings.textSize', 'Text size')}
              value={settings.textScale === 'large' ? t('settings.large', 'Large') : t('settings.normal', 'Normal')}
              onPress={() =>
                setChoice({
                  title: t('settings.textSize', 'Text size'),
                  options: [
                    { key: 'normal', label: t('settings.normal', 'Normal') },
                    { key: 'large', label: t('settings.large', 'Large') },
                  ],
                  value: settings.textScale,
                  onPick: (k) => store.updateSettings({ textScale: k as 'normal' | 'large' }),
                })
              }
            />
            <ValueRow title={t('settings.language', 'Language')} value={LANGUAGE_NATIVE_NAME[(i18n.language as SupportedLanguage) ?? 'en'] ?? 'English'} onPress={pickLanguage} />
            <ValueRow title={t('settings.theme', 'Theme')} value={t('settings.dark', 'Dark')} />
          </>
        );
        break;
      case 'subscription':
        body = (
          <>
            <ValueRow
              title={t('settings.currentPlan', 'Current plan')}
              value={
                store.isPro
                  ? store.trialEndsAt
                    ? t('settings.trialUntil', 'Premium trial until {{d}}', { d: new Date(store.trialEndsAt).toLocaleDateString(currentLocaleTag()) })
                    : t('settings.premium', 'Premium')
                  : t('settings.free', 'Free')
              }
            />
            {!store.isPro ? <PillButton label={t('premium.go', 'Go Premium')} size="lg" style={{ margin: 16 }} onPress={() => router.push('/paywall')} /> : null}
            <ValueRow
              title={t('settings.restore', 'Restore Purchases')}
              onPress={async () => {
                if (!isPurchasesConfigured()) {
                  Alert.alert(t('settings.restoreUnavailable', 'Purchases are not available in this build.'));
                  return;
                }
                try {
                  const st = await restorePurchases();
                  store.setPro(st.isPro);
                  Alert.alert(st.isPro ? t('settings.restored', 'Premium restored.') : t('settings.nothingRestore', 'No previous purchase was found for this Google account.'));
                } catch (e) {
                  Alert.alert(getErrorMessage(e));
                }
              }}
            />
            <ValueRow title={t('settings.managePlay', 'Manage in Google Play')} onPress={() => Linking.openURL('https://play.google.com/store/account/subscriptions').catch(() => {})} />
          </>
        );
        break;
    }

    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <AppHeader title={def.title} />
        <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}>{body}</ScrollView>
        <ChoiceSheet choice={choice} onClose={() => setChoice(null)} />
        <Sheet visible={!!editing} onClose={() => setEditing(null)} title={editing?.id ? t('settings.editReminder', 'Edit Reminder') : t('settings.addReminder', 'Add Reminder')}>
          {editing ? (
            <View style={{ padding: 16 }}>
              <Field label={t('settings.reminderLabel', 'Reminder text')} value={editing.label} onChangeText={(v) => setEditing({ ...editing, label: v })} notchBg={colors.surface} autoCapitalize="sentences" />
              <View style={{ marginTop: 12 }}>
                <TimePicker hour={editing.hour} minute={editing.minute} onChange={(h, m) => setEditing({ ...editing, hour: h, minute: m })} />
              </View>
              <View style={{ flexDirection: 'row', marginTop: 16 }}>
                {editing.id ? (
                  <PillButton
                    label={t('common.delete', 'Delete')}
                    variant="outline"
                    style={{ marginRight: 12 }}
                    onPress={async () => {
                      const r = store.reminders.find((x) => x.id === editing.id);
                      if (r?.notificationId) await cancelReminder(r.notificationId);
                      store.removeReminder(editing.id!);
                      setEditing(null);
                    }}
                  />
                ) : null}
                <PillButton label={t('common.save')} flex onPress={saveReminder} />
              </View>
            </View>
          ) : null}
        </Sheet>
      </View>
    );
  }

  // ---------- section list ----------
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader left="menu" title={t('me.appSettings', 'App Settings')} premium />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}>
        <View style={{ padding: 12, paddingTop: 16 }}>
          <SearchBar value={q} onChangeText={setQ} placeholder={t('settings.search', 'Search settings, plan, targets')} />
        </View>
        {results ? (
          results.length ? (
            results.map((r, i) => (
              <Touch key={`${r.s.id}-${i}`} feedback="ripple" onPress={() => open(r.s.id)} style={styles.sectionRow}>
                {sectionIcon(r.s, 40)}
                <View style={{ flex: 1, marginLeft: 16 }}>
                  <Txt size={17}>{r.label}</Txt>
                  {r.label !== r.s.title ? (
                    <Txt size={13} color={colors.textMuted}>
                      {r.s.title}
                    </Txt>
                  ) : null}
                </View>
              </Touch>
            ))
          ) : (
            <Txt size={16} color={colors.textMuted} align="center" style={{ marginTop: 40 }}>
              {t('settings.noMatch', 'No settings match your search.')}
            </Txt>
          )
        ) : (
          SECTIONS.map((s, i) => (
            <View key={s.id}>
              {i > 0 && SECTIONS[i - 1].group !== s.group ? <View style={styles.groupDivider} /> : null}
              <Touch feedback="ripple" onPress={() => open(s.id)} style={styles.sectionRow}>
                {sectionIcon(s)}
                <Txt size={18} style={{ flex: 1, marginLeft: 20 }}>
                  {s.title}
                </Txt>
              </Touch>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

function ToggleRow({ title, subtitle, value, onChange, icon, iconColor }: { title: string; subtitle?: string; value: boolean; onChange: (v: boolean) => void; icon?: IconName; iconColor?: string }) {
  return (
    <Touch feedback="ripple" onPress={() => onChange(!value)} style={styles.row}>
      {icon ? <Icon name={icon} size={24} color={iconColor ?? colors.textPrimary} style={{ marginRight: 14 }} /> : null}
      <View style={{ flex: 1, paddingRight: 12 }}>
        <Txt size={17}>{title}</Txt>
        {subtitle ? (
          <Txt size={14} color={colors.textMuted} style={{ marginTop: 2 }}>
            {subtitle}
          </Txt>
        ) : null}
      </View>
      <Toggle value={value} onChange={onChange} />
    </Touch>
  );
}

function ValueRow({ title, value, onPress, titleColor }: { title: string; value?: string; onPress?: () => void; titleColor?: string }) {
  return (
    <Touch feedback={onPress ? 'ripple' : 'none'} disabled={!onPress} onPress={onPress} style={styles.row}>
      <Txt size={17} style={{ flex: 1 }} color={titleColor}>
        {title}
      </Txt>
      {value ? (
        <Txt size={16} color={colors.accent} style={{ marginLeft: 12, maxWidth: '55%' }} numberOfLines={1}>
          {value}
        </Txt>
      ) : null}
      {onPress ? <Icon name="chevron-right" size={22} color={colors.textMuted} style={{ marginLeft: 4 }} /> : null}
    </Touch>
  );
}

function Note({ text }: { text: string }) {
  return (
    <Txt size={14} color={colors.textMuted} lh={20} style={{ paddingHorizontal: 16, paddingVertical: 12 }}>
      {text}
    </Txt>
  );
}

function ChoiceSheet({ choice, onClose }: { choice: Choice | null; onClose: () => void }) {
  return (
    <Sheet visible={!!choice} onClose={onClose} title={choice?.title}>
      <ScrollView style={{ maxHeight: 420 }}>
        {choice?.options.map((o) => (
          <Touch
            key={o.key}
            feedback="ripple"
            onPress={() => {
              choice.onPick(o.key);
              onClose();
            }}
            style={styles.choice}
          >
            <Icon name={o.key === choice.value ? 'radiobox-marked' : 'radiobox-blank'} size={24} color={o.key === choice.value ? colors.accent : colors.textMuted} />
            <Txt size={17} style={{ marginLeft: 16 }}>
              {o.label}
            </Txt>
          </Touch>
        ))}
      </ScrollView>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  sectionRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, minHeight: 74 },
  groupDivider: { height: 1, backgroundColor: '#3A3A3C', marginVertical: 6 },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, minHeight: 60, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.divider },
  groupTitle: { paddingHorizontal: 16, paddingTop: 18, paddingBottom: 6 },
  choice: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, height: 54 },
});
