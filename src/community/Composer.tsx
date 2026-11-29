import { router } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { colors } from '../theme';
import { Icon, Touch } from '../ui/Touch';
import { Txt } from '../ui/Txt';

export function Composer({ disabled, onPress }: { disabled?: boolean; onPress?: () => void }) {
  const { t } = useTranslation();
  return (
    <View style={styles.composer}>
      <View style={styles.avatar}>
        <Icon name="account" size={30} color="#8E8E93" />
      </View>
      <Touch onPress={onPress ?? (() => router.push('/community/new'))} disabled={disabled} style={styles.pill}>
        <Icon name="square-edit-outline" size={24} color={colors.textPrimary} />
        <Txt size={17} style={{ marginLeft: 12 }}>
          {t('community.howJourney', 'How is your journey?')}
        </Txt>
      </Touch>
    </View>
  );
}

const styles = StyleSheet.create({
  composer: { flexDirection: 'row', alignItems: 'center', padding: 14, borderBottomWidth: 1, borderBottomColor: '#3A3A3C' },
  avatar: { width: 46, height: 46, borderRadius: 23, backgroundColor: '#2C2C2E', alignItems: 'center', justifyContent: 'center' },
  pill: { flex: 1, height: 46, borderRadius: 23, backgroundColor: '#262626', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, marginLeft: 10 },
});
