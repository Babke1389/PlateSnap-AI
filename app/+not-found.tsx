import { router } from 'expo-router';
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
        icon="map-marker-question-outline"
        title={t('notFound.title', 'Page not found')}
        text={t('notFound.text', "This page doesn't exist. It may have moved in an update.")}
        action={{ label: t('notFound.home', 'Go to Dashboard'), onPress: () => router.replace('/') }}
      />
    </View>
  );
}
