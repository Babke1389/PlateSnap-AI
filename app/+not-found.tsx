import React from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { colors } from '../src/theme';
import { AppHeader } from '../src/ui/AppHeader';
import { EmptyState } from '../src/ui/EmptyState';

export default function NotFound() {
  const { t } = useTranslation();
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader title="PlateSnap AI" />
      <EmptyState
        icon="hammer-wrench"
        title={t('notFound.title', 'Coming in the next update')}
        text={t('notFound.text', 'This part of the app is still being built. It will arrive in the next version.')}
      />
    </View>
  );
}
