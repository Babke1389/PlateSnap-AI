import { router } from 'expo-router';
import React, { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import { ageFromDOB, bmi as calcBmi, cmToFtIn, ftInToCm, profileAge } from '../src/lib/calories';
import { fmtNum, longDate } from '../src/lib/format';
import { useStore } from '../src/lib/store';
import { ActivityLevel, Profile } from '../src/lib/types';
import { colors } from '../src/theme';
import { AppHeader } from '../src/ui/AppHeader';
import { Divider } from '../src/ui/Divider';
import { Field, num } from '../src/ui/Field';
import { PopupMenu } from '../src/ui/MoreMenu';
import { PillButton } from '../src/ui/PillButton';
import { Sheet } from '../src/ui/Sheet';
import { Icon, IconName, Link, Touch } from '../src/ui/Touch';
import { Txt } from '../src/ui/Txt';

const LEVELS: ActivityLevel[] = ['sedentary', 'light', 'moderate', 'active', 'veryActive'];

type Editing = null | 'height' | 'dob' | 'name';

export default function PersonalInfo() {
  const { t } = useTranslation();
  const store = useStore();
  const profile = store.profile;
  const [editing, setEditing] = useState<Editing>(null);
  const [menu, setMenu] = useState<null | { which: 'sex' | 'level' | 'units'; anchor: { x: number; y: number; w: number; h: number } }>(null);
  const refs = { sex: useRef<View>(null), level: useRef<View>(null), units: useRef<View>(null) };
  const [cm, setCm] = useState('');
  const [ft, setFt] = useState('');
  const [inch, setInch] = useState('');
  const [d, setD] = useState('');
  const [m, setM] = useState('');
  const [y, setY] = useState('');
  const [name, setName] = useState('');

  if (!profile) return null;
  const imperial = profile.units === 'imperial';
  const save = (patch: Partial<Profile>) => store.updateProfile({ ...profile, ...patch });
  const heightText = imperial
    ? `${cmToFtIn(profile.heightCm).ft}′ ${cmToFtIn(profile.heightCm).inch}″`
    : `${Math.floor(profile.heightCm / 100)}m ${Math.round(profile.heightCm % 100)}cm`;
  const bmiValue = calcBmi(profile.weightKg, profile.heightCm);
  const bmiCat =
    bmiValue < 18.5
      ? t('info.bmiUnder', 'underweight')
      : bmiValue < 25
        ? t('info.bmiNormal', 'normal weight')
        : bmiValue < 30
          ? t('info.bmiOver', 'overweight')
          : t('info.bmiObese', 'obesity');

  const openMenu = (which: 'sex' | 'level' | 'units') =>
    refs[which].current?.measureInWindow((x, yy, w, h) => setMenu({ which, anchor: { x, y: yy, w, h } }));

  const row = (key: 'sex' | 'level' | 'units' | 'height' | 'dob' | 'name', icon: IconName, color: string, label: string, value: string, onPress: () => void) => (
    <View ref={key === 'sex' || key === 'level' || key === 'units' ? refs[key] : undefined} collapsable={false}>
      <Touch feedback="ripple" onPress={onPress} style={styles.row}>
        <View style={[styles.circle, { borderColor: color }]}>
          <Icon name={icon} size={24} color={color} />
        </View>
        <Txt size={17} style={{ flex: 1, marginLeft: 16 }}>
          {label}
        </Txt>
        <Txt size={17} color={colors.accent}>
          {value}
        </Txt>
      </Touch>
    </View>
  );

  const menuItems =
    menu?.which === 'sex'
      ? (['male', 'female'] as const).map((s) => ({ label: t(`common.${s}`), onPress: () => save({ sex: s }) }))
      : menu?.which === 'units'
        ? (['metric', 'imperial'] as const).map((u) => ({ label: t(`common.${u}`), onPress: () => save({ units: u }) }))
        : LEVELS.map((l) => ({ label: t(`activityLevel.full.${l}`), onPress: () => save({ activityLevel: l }) }));

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader title={t('me.personalInfo', 'Personal Info')} />
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        {row('name', 'card-account-details-outline', colors.teal, t('info.name', 'Name'), profile.name || '—', () => {
          setName(profile.name ?? '');
          setEditing('name');
        })}
        {row('sex', 'gender-male-female', colors.purple, t('info.sex', 'Sex'), t(`common.${profile.sex}`), () => openMenu('sex'))}
        {row('height', 'human-male-height', colors.teal, t('info.height', 'Height'), heightText, () => {
          setCm(String(Math.round(profile.heightCm)));
          const fi = cmToFtIn(profile.heightCm);
          setFt(String(fi.ft));
          setInch(String(fi.inch));
          setEditing('height');
        })}
        {row(
          'dob',
          'cake-variant-outline',
          colors.pink,
          t('info.dob', 'Date Of Birth'),
          profile.dateOfBirth ? longDate(profile.dateOfBirth).replace(/^[^,]+, /, '') : t('info.age', '{{n}} years', { n: profile.age }),
          () => {
            const [yy, mm, dd] = (profile.dateOfBirth ?? '').split('-');
            setY(yy ?? String(new Date().getFullYear() - profile.age));
            setM(mm ? String(Number(mm)) : '1');
            setD(dd ? String(Number(dd)) : '1');
            setEditing('dob');
          }
        )}
        {row('level', 'walk', colors.green, t('info.activity', 'Physical Activity Level'), t(`activityLevel.short.${profile.activityLevel}`), () => openMenu('level'))}
        {row('units', 'ruler', '#B0B0B5', t('info.units', 'Units'), t(`common.${profile.units}`), () => openMenu('units'))}

        <Divider style={{ marginTop: 8 }} />
        <View style={styles.block}>
          <View style={styles.kv}>
            <Txt size={17} style={{ flex: 1 }}>
              {t('info.bmr', 'BMR Calories Formula')}
            </Txt>
            <Txt size={17}>{fmtNum(store.targets?.bmr ?? 0)}</Txt>
          </View>
          <Txt size={15} color={colors.textSecondary} lh={21} style={{ marginTop: 10 }}>
            {t('info.bmrText', 'Daily calories your body burns at rest to maintain normal body functions — the "rock bottom" for weight planning. Calculated with the Mifflin-St Jeor equation.')}
          </Txt>
          <Link label={t('info.details', 'Details')} size={15} onPress={() => router.push('/help?topic=bmr')} style={{ marginTop: 4 }} />
        </View>
        <Divider />
        <View style={styles.block}>
          <View style={styles.kv}>
            <Txt size={17} style={{ flex: 1 }}>
              {t('info.bmi', 'Body Mass Index - BMI')}
            </Txt>
            <Txt size={17}>{fmtNum(bmiValue, 1)}</Txt>
          </View>
          <Txt size={15} color={colors.textSecondary} lh={21} style={{ marginTop: 10 }}>
            {t('info.bmiText', 'BMI is a screening tool for health risks associated with weight but does not diagnose the health of an individual. Your BMI is {{bmi}}, which is considered {{cat}}.', { bmi: fmtNum(bmiValue, 1), cat: bmiCat })}
          </Txt>
          <Link label={t('info.details', 'Details')} size={15} onPress={() => router.push('/help?topic=bmi')} style={{ marginTop: 4 }} />
        </View>
        <Divider />
        <Txt size={15} color={colors.textSecondary} lh={21} style={styles.block}>
          {t('info.note', 'Changing your personal info changes the estimate of how much energy your body needs to maintain your current weight, which in turn affects your daily calorie budget and plan.')}
        </Txt>
      </ScrollView>

      <PopupMenu anchor={menu?.anchor ?? null} items={menuItems} onClose={() => setMenu(null)} />

      <Sheet visible={editing !== null} onClose={() => setEditing(null)} title={editing === 'height' ? t('info.height', 'Height') : editing === 'dob' ? t('info.dob', 'Date Of Birth') : t('info.name', 'Name')}>
        <View style={{ padding: 16 }}>
          {editing === 'name' ? (
            <Field label={t('info.name', 'Name')} value={name} onChangeText={setName} autoFocus autoCapitalize="words" notchBg={colors.surface} />
          ) : editing === 'height' ? (
            imperial ? (
              <View style={{ flexDirection: 'row' }}>
                <Field label="ft" value={ft} onChangeText={setFt} keyboardType="number-pad" autoFocus notchBg={colors.surface} style={{ flex: 1, marginRight: 8 }} />
                <Field label="in" value={inch} onChangeText={setInch} keyboardType="number-pad" notchBg={colors.surface} style={{ flex: 1, marginLeft: 8 }} />
              </View>
            ) : (
              <Field label={t('info.height', 'Height')} value={cm} onChangeText={setCm} keyboardType="number-pad" suffix="cm" autoFocus notchBg={colors.surface} />
            )
          ) : editing === 'dob' ? (
            <View style={{ flexDirection: 'row' }}>
              <Field label={t('info.day', 'Day')} value={d} onChangeText={setD} keyboardType="number-pad" autoFocus notchBg={colors.surface} style={{ flex: 1, marginRight: 6 }} />
              <Field label={t('info.month', 'Month')} value={m} onChangeText={setM} keyboardType="number-pad" notchBg={colors.surface} style={{ flex: 1, marginHorizontal: 3 }} />
              <Field label={t('info.year', 'Year')} value={y} onChangeText={setY} keyboardType="number-pad" notchBg={colors.surface} style={{ flex: 1.4, marginLeft: 6 }} />
            </View>
          ) : null}
          <PillButton
            label={t('common.save')}
            style={{ marginTop: 16 }}
            onPress={() => {
              if (editing === 'name') save({ name: name.trim() || undefined });
              if (editing === 'height') {
                const h = imperial ? ftInToCm(num(ft), num(inch)) : num(cm);
                if (h >= 100 && h <= 250) save({ heightCm: Math.round(h) });
              }
              if (editing === 'dob') {
                const dd = Math.round(num(d));
                const mm = Math.round(num(m));
                const yy = Math.round(num(y));
                const valid = yy > 1900 && mm >= 1 && mm <= 12 && dd >= 1 && dd <= new Date(yy, mm, 0).getDate();
                if (valid) {
                  const iso = `${yy}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;
                  const age = ageFromDOB(iso);
                  if (age >= 13 && age <= 110) save({ dateOfBirth: iso, age });
                }
              }
              setEditing(null);
            }}
          />
          {editing === 'dob' ? (
            <Txt size={13} color={colors.textMuted} style={{ marginTop: 10 }}>
              {t('info.ageNow', 'Age used for calculations: {{n}}', { n: profileAge(profile) })}
            </Txt>
          ) : null}
        </View>
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, minHeight: 62 },
  circle: { width: 40, height: 40, borderRadius: 20, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  block: { paddingHorizontal: 16, paddingVertical: 18 },
  kv: { flexDirection: 'row', alignItems: 'center' },
});
