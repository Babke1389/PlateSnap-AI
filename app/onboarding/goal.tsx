import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';
import { Pressable } from 'react-native-gesture-handler';
import { Button } from '../../src/components/Button';
import { OnboardingScreen } from '../../src/components/OnboardingScreen';
import { TextField } from '../../src/components/TextField';
import { lbToKg } from '../../src/lib/calories';
import { useOnboarding } from '../../src/lib/onboarding-context';
import { ActivityLevel } from '../../src/lib/types';
import { colors, font, radius, spacing } from '../../src/theme';

const LEVELS: ActivityLevel[] = ['sedentary', 'light', 'moderate', 'active', 'veryActive'];

export default function Goal() {
  const router = useRouter();
  const { t } = useTranslation();
  const { draft, update } = useOnboarding();
  const isImperial = draft.units === 'imperial';
  const [goalLb, setGoalLb] = useState('');

  const canContinue = isImperial ? !!goalLb : !!draft.goalWeightKg;

  const onContinue = () => {
    if (isImperial) {
      update({ goalWeightKg: String(Math.round(lbToKg(Number(goalLb) || 0))) });
    }
    router.push('/onboarding/result');
  };

  return (
    <OnboardingScreen
      step={2}
      totalSteps={3}
      title={t('onboarding.goal.title')}
      subtitle={t('onboarding.goal.subtitle')}
      footer={<Button label={t('onboarding.goal.calculate')} onPress={onContinue} disabled={!canContinue} />}
    >
      <TextField
        label={t('onboarding.goal.goalWeight')}
        placeholder={isImperial ? 'e.g. 150' : 'e.g. 68'}
        keyboardType="decimal-pad"
        suffix={isImperial ? 'lb' : 'kg'}
        value={isImperial ? goalLb : draft.goalWeightKg}
        onChangeText={isImperial ? setGoalLb : (goalWeightKg) => update({ goalWeightKg })}
      />

      <Text style={styles.sectionLabel}>{t('onboarding.goal.activityLevel')}</Text>
      {LEVELS.map((level) => {
        const active = draft.activityLevel === level;
        return (
          <Pressable
            key={level}
            onPress={() => update({ activityLevel: level })}
            style={[styles.option, active && styles.optionActive]}
          >
            <View style={[styles.radio, active && styles.radioActive]} />
            <Text style={[styles.optionText, active && styles.optionTextActive]}>
              {t(`activityLevel.full.${level}`)}
            </Text>
          </Pressable>
        );
      })}
    </OnboardingScreen>
  );
}

const styles = StyleSheet.create({
  sectionLabel: {
    color: colors.textSecondary,
    fontSize: font.size.sm,
    fontWeight: '600',
    marginBottom: spacing.sm,
    marginTop: spacing.sm,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    marginBottom: spacing.sm,
  },
  optionActive: {
    borderColor: colors.lime,
    backgroundColor: colors.cardAlt,
  },
  radio: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: colors.border,
    marginRight: spacing.md,
  },
  radioActive: {
    borderColor: colors.lime,
    backgroundColor: colors.lime,
  },
  optionText: {
    color: colors.textSecondary,
    fontSize: font.size.sm,
    flex: 1,
  },
  optionTextActive: {
    color: colors.textPrimary,
    fontWeight: '600',
  },
});
