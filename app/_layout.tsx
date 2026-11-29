import { Stack } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { I18nextProvider } from 'react-i18next';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import i18n from '../src/i18n';
import { AuthProvider } from '../src/lib/auth';
import { useAutoBackup } from '../src/lib/backup';
import { SelectedDateProvider } from '../src/lib/selectedDate';
import { StoreProvider, useStore } from '../src/lib/store';
import { colors } from '../src/theme';
import { DrawerProvider } from '../src/ui/Drawer';
import { TextScaleContext } from '../src/ui/Txt';

function Gate() {
  const { isLoading, settings } = useStore();
  useAutoBackup();

  if (isLoading) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: colors.bg,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <ActivityIndicator color={colors.accent} size="large" />
      </View>
    );
  }

  return (
    <TextScaleContext.Provider value={settings.textScale === 'large' ? 1.12 : 1}>
      <DrawerProvider>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.bg },
            animation: 'slide_from_right',
          }}
        >
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="onboarding" />
          <Stack.Screen name="paywall" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
          <Stack.Screen name="scan" options={{ animation: 'slide_from_bottom' }} />
        </Stack>
      </DrawerProvider>
    </TextScaleContext.Provider>
  );
}

export default function RootLayout() {
  const [i18nReady, setI18nReady] = useState(i18n.isInitialized);

  useEffect(() => {
    if (i18n.isInitialized) {
      setI18nReady(true);
      return;
    }
    const onReady = () => setI18nReady(true);
    i18n.on('initialized', onReady);
    return () => {
      i18n.off('initialized', onReady);
    };
  }, []);

  if (!i18nReady) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: colors.bg,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <ActivityIndicator color={colors.accent} size="large" />
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <I18nextProvider i18n={i18n}>
        <SafeAreaProvider>
          <StatusBar style="light" />
          <StoreProvider>
            <AuthProvider>
              <SelectedDateProvider>
                <Gate />
              </SelectedDateProvider>
            </AuthProvider>
          </StoreProvider>
        </SafeAreaProvider>
      </I18nextProvider>
    </GestureHandlerRootView>
  );
}
