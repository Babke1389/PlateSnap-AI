import { router, useLocalSearchParams } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ACTIVITIES, ACTIVITY_GROUPS, Activity, activityCalories } from '../src/data/activities';
import { CATEGORIES, EXERCISES } from '../src/lib/exercises';
import { fmtNum } from '../src/lib/format';
import { useSelectedDate } from '../src/lib/selectedDate';
import { useStore } from '../src/lib/store';
import { workoutIcon, workoutName } from '../src/lib/workoutDisplay';
import { colors } from '../src/theme';
import { EmptyState } from '../src/ui/EmptyState';
import { SearchBar } from '../src/ui/SearchBar';
import { TopTabs } from '../src/ui/TopTabs';
import { Icon, Touch } from '../src/ui/Touch';
import { Txt } from '../src/ui/Txt';

type Tab = 'cardio' | 'strength' | 'recent';

function norm(s: string) {
  return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}

export default function ExerciseSearch() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ date?: string }>();
  const { dateISO: selected } = useSelectedDate();
  const dateISO = params.date ?? selected;
  const store = useStore();
  const [tab, setTab] = useState<Tab>('cardio');
  const [q, setQ] = useState('');
  const weight = store.profile?.weightKg ?? 70;

  const actName = (a: Activity) => t(`activities.${a.id}`, a.name);
  const exName = (id: string, name: string) => t(`exerciseNames.${id}`, name);

  const query = norm(q.trim());
  const acts = useMemo(() => (query ? ACTIVITIES.filter((a) => norm(actName(a)).includes(query) || norm(a.name).includes(query)) : ACTIVITIES), [query]);
  const strength = useMemo(
    () => (query ? EXERCISES.filter((e) => norm(exName(e.id, e.name)).includes(query) || norm(e.name).includes(query)) : EXERCISES),
    [query]
  );

  const recent = useMemo(() => {
    const seen = new Set<string>();
    return [...store.workouts]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .filter((w) => {
        const key = w.activityId ?? w.exerciseId ?? w.exerciseName ?? '';
        if (!key || seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .slice(0, 25);
  }, [store.workouts]);

  const actRow = (a: Activity) => (
    <Touch key={a.id} feedback="ripple" style={styles.row} onPress={() => router.replace(`/log-exercise?activity=${a.id}&date=${dateISO}`)}>
      <View style={styles.icon}>
        <Icon name={a.icon} size={22} color={colors.accent} />
      </View>
      <Txt size={16} style={{ flex: 1, marginLeft: 14 }} numberOfLines={2}>
        {actName(a)}
      </Txt>
      <Txt size={14} color={colors.green}>
        {t('exercise.perHalfHour', '{{n}} cals / 30 min', { n: fmtNum(activityCalories(a.met, weight, 30)) })}
      </Txt>
    </Touch>
  );

  let body: React.ReactNode;
  if (tab === 'cardio') {
    body = query
      ? acts.map(actRow)
      : ACTIVITY_GROUPS.map((g) => (
          <View key={g.id}>
            <Txt size={15} weight="semibold" color={colors.textMuted} style={styles.section}>
              {t(`activityGroups.${g.id}`, g.label)}
            </Txt>
            {ACTIVITIES.filter((a) => a.group === g.id).map(actRow)}
          </View>
        ));
    if (query && !acts.length) body = <EmptyState icon="run" text={t('exercise.noMatch', 'No activity matches. Try the wand on the Exercise Log to describe it in words.')} />;
  } else if (tab === 'strength') {
    body = CATEGORIES.map((c) => {
      const items = strength.filter((e) => e.category === c);
      if (!items.length) return null;
      return (
        <View key={c}>
          <Txt size={15} weight="semibold" color={colors.textMuted} style={styles.section}>
            {t(`exercises.category.${c}`)}
          </Txt>
          {items.map((e) => (
            <Touch key={e.id} feedback="ripple" style={styles.row} onPress={() => router.replace(`/log-strength?exercise=${e.id}&date=${dateISO}`)}>
              <View style={styles.icon}>
                <Icon name="dumbbell" size={22} color={colors.accent} />
              </View>
              <Txt size={16} style={{ flex: 1, marginLeft: 14 }}>
                {exName(e.id, e.name)}
              </Txt>
              <Icon name="chevron-right" size={22} color={colors.textMuted} />
            </Touch>
          ))}
        </View>
      );
    });
  } else {
    body = recent.length ? (
      recent.map((w) => (
        <Touch
          key={w.id}
          feedback="ripple"
          style={styles.row}
          onPress={() =>
            router.replace(
              w.type === 'strength'
                ? `/log-strength?exercise=${w.exerciseId ?? ''}&date=${dateISO}`
                : w.activityId
                  ? `/log-exercise?activity=${w.activityId}&date=${dateISO}`
                  : `/log-exercise?name=${encodeURIComponent(w.exerciseName ?? '')}&minutes=${w.durationMin}&cals=${w.caloriesBurned ?? ''}&date=${dateISO}`
            )
          }
        >
          <View style={styles.icon}>
            <Icon name={workoutIcon(w)} size={22} color={colors.accent} />
          </View>
          <Txt size={16} style={{ flex: 1, marginLeft: 14 }}>
            {workoutName(w)}
          </Txt>
          <Txt size={14} color={colors.textMuted}>
            {w.durationMin} min
          </Txt>
        </Touch>
      ))
    ) : (
      <EmptyState icon="history" text={t('exercise.noRecent', 'Exercises you log will appear here for quick re-logging.')} />
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ paddingTop: insets.top + 8, paddingBottom: 8, paddingHorizontal: 12 }}>
        <SearchBar value={q} onChangeText={setQ} placeholder={t('exercise.searchPh', 'Search exercise')} onBack={() => router.back()} autoFocus />
      </View>
      <TopTabs
        tabs={[
          { key: 'cardio', label: t('exercise.tab.cardio', 'Cardio & Activities') },
          { key: 'strength', label: t('exercise.tab.strength', 'Strength') },
          { key: 'recent', label: t('exercise.tab.recent', 'Recent') },
        ]}
        value={tab}
        onChange={setTab}
      />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
        {body}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { paddingHorizontal: 16, paddingTop: 18, paddingBottom: 4 },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 8, minHeight: 56 },
  icon: { width: 40, height: 40, borderRadius: 20, borderWidth: 1.5, borderColor: colors.accentMuted, alignItems: 'center', justifyContent: 'center' },
});
