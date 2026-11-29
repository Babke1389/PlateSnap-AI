import { Redirect, Tabs } from 'expo-router';
import React from 'react';
import { useStore } from '../../src/lib/store';
import { TabBar } from '../../src/ui/TabBar';

export default function TabsLayout() {
  const { onboardingComplete } = useStore();
  if (!onboardingComplete) return <Redirect href="/onboarding" />;
  return (
    <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="diet-tools" />
      <Tabs.Screen name="community" />
      <Tabs.Screen name="me" />
    </Tabs>
  );
}
