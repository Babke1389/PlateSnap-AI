import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Pressable } from 'react-native-gesture-handler';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../../src/components/Button';
import { Card } from '../../src/components/Card';
import { Segmented } from '../../src/components/Segmented';
import { TextField } from '../../src/components/TextField';
import { LANGUAGE_NATIVE_NAME, SUPPORTED_LANGUAGES } from '../../src/i18n/languageDetector';
import { getErrorMessage } from '../../src/lib/errors';
import { exportDataAsCsv } from '../../src/lib/csv';
import { isPurchasesConfigured, restorePurchases } from '../../src/lib/purchases';
import { useStore } from '../../src/lib/store';
import { ActivityLevel } from '../../src/lib/types';
import { colors, font, spacing } from '../../src/theme';

const LEVELS: ActivityLevel[] = ['sedentary', 'light', 'moderate', 'active', 'veryActive'];
const purchasesConfigured = isPurchasesConfigured();

export default function Settings() {
  const router = useRouter();
  const { t, i18n } = useTranslation();
  const {
    profile,
    updateProfile,
    isPro,
    setPro,
    trialEndsAt,
    resetAll,
    meals,
    weightLog,
    favorites,
    removeFavorite,
  } = useStore();
  const [goalWeightKg, setGoalWeightKg] = useState(String(profile?.goalWeightKg ?? ''));
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(
    profile?.activityLevel ?? 'moderate'
  );
  const [exporting, setExporting] = useState(false);
  const [restoring, setRestoring] = useState(false);

  if (!profile) return null;

  const onRestore = async () => {
    setRestoring(true);
    try {
      const status = await restorePurchases();
      Alert.alert(
        status.isPro ? t('settings.restore.restoredTitle') : t('settings.restore.nothingTitle'),
        status.isPro ? t('settings.restore.restoredMessage') : t('settings.restore.nothingMessage')
      );
    } catch (err) {
      Alert.alert(t('settings.restore.failedTitle'), getErrorMessage(err));
    } finally {
      setRestoring(false);
    }
  };

  const trialActive = isPro && !!trialEndsAt && new Date(trialEndsAt).getTime() > Date.now();
  const trialDaysLeft = trialActive
    ? Math.max(1, Math.ceil((new Date(trialEndsAt!).getTime() - Date.now()) / (24 * 60 * 60 * 1000)))
    : 0;

  const dirty = Number(goalWeightKg) !== profile.goalWeightKg || activityLevel !== profile.activityLevel;

  const onSave = () => {
    updateProfile({
      ...profile,
      goalWeightKg: Number(goalWeightKg) || profile.goalWeightKg,
      activityLevel,
    });
  };

  const onExport = async () => {
    if (!isPro) {
      router.push('/paywall');
      return;
    }
    setExporting(true);
    try {
      await exportDataAsCsv(meals, weightLog);
    } catch (err) {
      Alert.alert(t('settings.export.failedTitle'), getErrorMessage(err));
    } finally {
      setExporting(false);
    }
  };

  const onReset = () => {
    Alert.alert(t('settings.resetData.title'), t('settings.resetData.message'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.reset'),
        style: 'destructive',
        onPress: () => {
          resetAll();
          router.replace('/onboarding');
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.title}>{t('settings.title')}</Text>

        <Card style={styles.proCard}>
          <View style={{ flex: 1 }}>
            <Text style={styles.proTitle}>
              {trialActive ? t('settings.pro.trialActive') : isPro ? 'Platesnap AI Pro' : t('settings.pro.freePlan')}
            </Text>
            <Text style={styles.proSub}>
              {trialActive
                ? t('settings.pro.trialSub', { count: trialDaysLeft })
                : isPro
                ? t('settings.pro.allUnlocked')
                : t('settings.pro.unlockCopy')}
            </Text>
          </View>
          {isPro ? (
            <Ionicons name="checkmark-circle" size={28} color={colors.lime} />
          ) : (
            <Button label={t('common.upgrade')} fullWidth={false} onPress={() => router.push('/paywall')} />
          )}
        </Card>
        {isPro && !purchasesConfigured ? (
          <Button
            label={t('settings.turnOffProTesting')}
            variant="ghost"
            onPress={() => setPro(false)}
            style={{ marginTop: spacing.xs }}
          />
        ) : null}
        {purchasesConfigured && !isPro ? (
          <Button
            label={restoring ? t('settings.restoringEllipsis') : t('settings.restorePurchases')}
            variant="ghost"
            loading={restoring}
            onPress={onRestore}
            style={{ marginTop: spacing.xs }}
          />
        ) : null}

        <Text style={styles.sectionTitle}>{t('settings.goal')}</Text>
        <Card>
          <TextField
            label={t('settings.goalWeightKg')}
            keyboardType="decimal-pad"
            value={goalWeightKg}
            onChangeText={setGoalWeightKg}
          />
          <Text style={styles.label}>{t('settings.activityLevel')}</Text>
          <View style={{ gap: spacing.xs }}>
            <Segmented
              options={LEVELS.slice(0, 3).map((l) => ({ label: t(`activityLevel.short.${l}`), value: l }))}
              value={LEVELS.slice(0, 3).includes(activityLevel) ? activityLevel : LEVELS[0]}
              onChange={setActivityLevel}
            />
            <Segmented
              options={LEVELS.slice(3).map((l) => ({ label: t(`activityLevel.short.${l}`), value: l }))}
              value={LEVELS.slice(3).includes(activityLevel) ? activityLevel : LEVELS[3]}
              onChange={setActivityLevel}
            />
          </View>
          {dirty ? <Button label={t('common.saveChanges')} style={{ marginTop: spacing.md }} onPress={onSave} /> : null}
        </Card>

        <Text style={styles.sectionTitle}>{t('settings.dailyGoals')}</Text>
        <Card style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ flex: 1 }}>
            <Text style={styles.rowLabel}>{t('settings.dailyGoalsRowTitle')}</Text>
            <Text style={styles.favoriteMeta}>{t('settings.dailyGoalsRowSub')}</Text>
          </View>
          <Button label={t('common.edit')} fullWidth={false} variant="outline" onPress={() => router.push('/goals')} />
        </Card>

        <Text style={styles.sectionTitle}>{t('settings.language')}</Text>
        <Card>
          {SUPPORTED_LANGUAGES.map((code, i) => (
            <Pressable
              key={code}
              style={[styles.row, i < SUPPORTED_LANGUAGES.length - 1 && styles.rowBorder]}
              onPress={() => i18n.changeLanguage(code)}
            >
              <Text style={styles.rowLabel}>{LANGUAGE_NATIVE_NAME[code]}</Text>
              {i18n.language === code ? <Ionicons name="checkmark" size={18} color={colors.lime} /> : null}
            </Pressable>
          ))}
        </Card>

        <Text style={styles.sectionTitle}>{t('settings.profile')}</Text>
        <Card>
          <Row label={t('settings.age')} value={t('settings.ageValue', { age: profile.age })} />
          <Row label={t('settings.height')} value={t('settings.heightValue', { cm: profile.heightCm })} />
          <Row label={t('settings.currentWeightKg')} value={t('settings.weightValue', { kg: profile.weightKg })} />
          <Row label={t('settings.sex')} value={profile.sex === 'male' ? t('common.male') : t('common.female')} last />
        </Card>

        {isPro && favorites.length > 0 ? (
          <>
            <Text style={styles.sectionTitle}>{t('settings.favorites')}</Text>
            <Card>
              {favorites.map((fav, i) => (
                <View key={fav.id} style={[styles.row, i < favorites.length - 1 && styles.rowBorder]}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.rowLabel}>{fav.description}</Text>
                    <Text style={styles.favoriteMeta}>
                      {t('settings.favoriteMeta', {
                        cal: fav.calories,
                        p: fav.proteinG,
                        c: fav.carbsG,
                        f: fav.fatG,
                      })}
                    </Text>
                  </View>
                  <Pressable onPress={() => removeFavorite(fav.id)} style={{ padding: 4 }}>
                    <Ionicons name="trash-outline" size={18} color={colors.red} />
                  </Pressable>
                </View>
              ))}
            </Card>
          </>
        ) : null}

        <Text style={styles.sectionTitle}>{t('settings.data')}</Text>
        <Button
          label={exporting ? t('settings.exportingEllipsis') : isPro ? t('settings.exportCsv') : t('settings.exportCsvPro')}
          variant="outline"
          onPress={onExport}
          loading={exporting}
          style={{ marginBottom: spacing.sm }}
        />
        <Button label={t('settings.resetData.title')} variant="danger" onPress={onReset} />

        <Text style={styles.footerNote}>{t('settings.footerNote')}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function Row({ label, value, last }: { label: string; value: string; last?: boolean }) {
  return (
    <View style={[styles.row, !last && styles.rowBorder]}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: spacing.lg },
  title: { color: colors.textPrimary, fontSize: font.size.xl, fontWeight: '800', marginBottom: spacing.md },
  proCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  proTitle: { color: colors.textPrimary, fontWeight: '800', fontSize: font.size.md },
  proSub: { color: colors.textFaint, fontSize: font.size.xs, marginTop: 2 },
  sectionTitle: {
    color: colors.textSecondary,
    fontWeight: '700',
    fontSize: font.size.sm,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  label: { color: colors.textSecondary, fontSize: font.size.sm, fontWeight: '600', marginBottom: spacing.sm },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: spacing.sm },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  rowLabel: { color: colors.textSecondary, fontSize: font.size.sm },
  rowValue: { color: colors.textPrimary, fontWeight: '600', fontSize: font.size.sm },
  favoriteMeta: { color: colors.textFaint, fontSize: font.size.xs, marginTop: 2 },
  footerNote: {
    color: colors.textFaint,
    fontSize: font.size.xs,
    textAlign: 'center',
    marginTop: spacing.xl,
    lineHeight: 18,
  },
});
