import { router } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';
import { useStore } from '../lib/store';
import { colors } from '../theme';
import { Gradient } from './Gradient';
import { Touch } from './Touch';
import { Txt } from './Txt';

export const PREMIUM_GRADIENT = [colors.premiumFrom, '#F78235', colors.premiumTo];

export function GoPremium() {
  const { isPro } = useStore();
  const { t } = useTranslation();
  if (isPro) return null;
  return (
    <Touch onPress={() => router.push('/paywall')} style={styles.touch} accessibilityLabel="Go Premium">
      <Gradient colors={PREMIUM_GRADIENT} style={styles.box}>
        <Txt size={12.5} weight="medium" color="#FFFFFF" align="center" lh={14}>
          {t('premium.goTwoLine', 'Go\nPremium')}
        </Txt>
      </Gradient>
    </Touch>
  );
}

const styles = StyleSheet.create({
  touch: { marginHorizontal: 3 },
  box: {
    borderRadius: 7,
    minWidth: 56,
    height: 31,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
