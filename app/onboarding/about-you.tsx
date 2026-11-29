import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Button } from '../../src/components/Button';
import { OnboardingScreen } from '../../src/components/OnboardingScreen';
import { Segmented } from '../../src/components/Segmented';
import { TextField } from '../../src/components/TextField';
import { ftInToCm, lbToKg } from '../../src/lib/calories';
import { useOnboarding } from '../../src/lib/onboarding-context';
import { spacing } from '../../src/theme';

export default function AboutYou() {
  const router = useRouter();
  const { t } = useTranslation();
  const { draft, update } = useOnboarding();

  const [ft, setFt] = useState('');
  const [inch, setInch] = useState('');
  const [lb, setLb] = useState('');

  const isImperial = draft.units === 'imperial';

  const canContinue = isImperial
    ? draft.age && ft && draft.weightKg
    : draft.age && draft.heightCm && draft.weightKg;

  const onContinue = () => {
    if (isImperial) {
      const heightCm = ftInToCm(Number(ft) || 0, Number(inch) || 0);
      const weightKg = lbToKg(Number(lb) || 0);
      update({ heightCm: String(Math.round(heightCm)), weightKg: String(Math.round(weightKg)) });
    }
    router.push('/onboarding/goal');
  };

  return (
    <OnboardingScreen
      step={1}
      totalSteps={3}
      title={t('onboarding.aboutYou.title')}
      subtitle={t('onboarding.aboutYou.subtitle')}
      footer={<Button label={t('common.continue')} onPress={onContinue} disabled={!canContinue} />}
    >
      <View style={{ marginBottom: spacing.md }}>
        <Segmented
          options={[
            { label: t('common.male'), value: 'male' },
            { label: t('common.female'), value: 'female' },
          ]}
          value={draft.sex}
          onChange={(sex) => update({ sex })}
        />
      </View>

      <View style={{ marginBottom: spacing.md }}>
        <Segmented
          accent="#3DD6FF"
          options={[
            { label: t('common.metric'), value: 'metric' },
            { label: t('common.imperial'), value: 'imperial' },
          ]}
          value={draft.units}
          onChange={(units) => update({ units })}
        />
      </View>

      <TextField
        label={t('onboarding.aboutYou.age')}
        placeholder={t('onboarding.aboutYou.agePlaceholder')}
        keyboardType="number-pad"
        suffix="yrs"
        value={draft.age}
        onChangeText={(age) => update({ age })}
      />

      {isImperial ? (
        <View style={{ flexDirection: 'row', gap: spacing.md }}>
          <View style={{ flex: 1 }}>
            <TextField
              label={t('onboarding.aboutYou.height')}
              placeholder="5"
              keyboardType="number-pad"
              suffix="ft"
              value={ft}
              onChangeText={setFt}
            />
          </View>
          <View style={{ flex: 1 }}>
            <TextField
              label=" "
              placeholder="9"
              keyboardType="number-pad"
              suffix="in"
              value={inch}
              onChangeText={setInch}
            />
          </View>
        </View>
      ) : (
        <TextField
          label={t('onboarding.aboutYou.height')}
          placeholder={t('onboarding.aboutYou.heightPlaceholder')}
          keyboardType="number-pad"
          suffix="cm"
          value={draft.heightCm}
          onChangeText={(heightCm) => update({ heightCm })}
        />
      )}

      <TextField
        label={t('onboarding.aboutYou.currentWeight')}
        placeholder={isImperial ? 'e.g. 165' : 'e.g. 75'}
        keyboardType="decimal-pad"
        suffix={isImperial ? 'lb' : 'kg'}
        value={isImperial ? lb : draft.weightKg}
        onChangeText={isImperial ? setLb : (weightKg) => update({ weightKg })}
      />
    </OnboardingScreen>
  );
}
