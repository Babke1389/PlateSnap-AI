import { Tabs } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { colors } from '../theme';
import { Icon, IconName, Touch } from './Touch';
import { Txt } from './Txt';

type TabBarProps = Parameters<NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>>[0];

const TABS: Record<string, { icon: IconName; iconSel: IconName; label: [string, string] }> = {
  index: { icon: 'chart-box-outline', iconSel: 'chart-box', label: ['tabs.dashboard', 'Dashboard'] },
  'diet-tools': { icon: 'food-apple-outline', iconSel: 'food-apple', label: ['tabs.dietTools', 'Diet Tools'] },
  community: { icon: 'account-group-outline', iconSel: 'account-group', label: ['tabs.community', 'Community'] },
  me: { icon: 'account-circle-outline', iconSel: 'account-circle', label: ['tabs.me', 'Me'] },
};

export function TabBar({ state, navigation, insets }: TabBarProps) {
  const { t } = useTranslation();
  return (
    <View style={[styles.bar, { paddingBottom: insets.bottom }]}>
      {state.routes.map((route, index) => {
        const def = TABS[route.name];
        if (!def) return null;
        const focused = state.index === index;
        const onPress = () => {
          const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!focused && !event.defaultPrevented) navigation.navigate(route.name, route.params);
        };
        return (
          <Touch key={route.key} feedback="none" onPress={onPress} style={styles.tab} accessibilityLabel={t(def.label[0], def.label[1])}>
            <View style={[styles.pill, focused && styles.pillSel]}>
              <Icon name={focused ? def.iconSel : def.icon} size={25} color={focused ? colors.textPrimary : '#B9B9BE'} />
            </View>
            <Txt size={14} weight={focused ? 'bold' : 'regular'} color={focused ? colors.textPrimary : '#B9B9BE'} numberOfLines={1} style={{ marginTop: 3 }}>
              {t(def.label[0], def.label[1])}
            </Txt>
          </Touch>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', backgroundColor: colors.navBar, paddingTop: 10 },
  tab: { flex: 1, alignItems: 'center', paddingBottom: 10 },
  pill: { width: 60, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  pillSel: { backgroundColor: '#495259' },
});
