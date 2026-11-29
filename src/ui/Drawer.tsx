import { router, usePathname, type Href } from 'expo-router';
import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, Easing, Image, Modal, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme';
import { Gradient } from './Gradient';
import { ModalRoot } from './ModalRoot';
import { Icon, IconName, Touch } from './Touch';
import { Txt } from './Txt';

interface DrawerApi {
  open: () => void;
  close: () => void;
}

const DrawerCtx = createContext<DrawerApi>({ open: () => {}, close: () => {} });

export function useDrawer(): DrawerApi {
  return useContext(DrawerCtx);
}

interface Item {
  key: string;
  icon: IconName;
  label: string;
  href: Href;
  match: (path: string) => boolean;
}

export function DrawerProvider({ children }: { children: React.ReactNode }) {
  const [visible, setVisible] = useState(false);
  const anim = useRef(new Animated.Value(0)).current;

  const open = useCallback(() => {
    setVisible(true);
    anim.setValue(0);
    Animated.timing(anim, { toValue: 1, duration: 240, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [anim]);

  const close = useCallback(() => {
    Animated.timing(anim, { toValue: 0, duration: 200, easing: Easing.in(Easing.cubic), useNativeDriver: true }).start(() =>
      setVisible(false)
    );
  }, [anim]);

  const api = useMemo(() => ({ open, close }), [open, close]);

  return (
    <DrawerCtx.Provider value={api}>
      {children}
      <DrawerPanel visible={visible} anim={anim} onClose={close} />
    </DrawerCtx.Provider>
  );
}

function DrawerPanel({ visible, anim, onClose }: { visible: boolean; anim: Animated.Value; onClose: () => void }) {
  const { t } = useTranslation();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const panelW = Math.min(320, Math.round(width * 0.83));

  const primary: Item[] = [
    { key: 'dash', icon: 'view-dashboard-outline', label: t('drawer.dashboard', 'Diet Dashboard'), href: '/', match: (p) => p === '/' },
    { key: 'meals', icon: 'silverware-fork-knife', label: t('drawer.meals', 'Meals'), href: '/meals', match: (p) => p.startsWith('/meals') },
    { key: 'exercise', icon: 'run', label: t('drawer.exercise', 'Exercise'), href: '/exercise', match: (p) => p.startsWith('/exercise') },
    { key: 'weight', icon: 'scale-bathroom', label: t('drawer.weight', 'Weight'), href: '/weight', match: (p) => p.startsWith('/weight') },
  ];
  const secondary: Item[] = [
    { key: 'diets', icon: 'clipboard-text-outline', label: t('drawer.diets', 'Premium Diets'), href: '/diets', match: (p) => p.startsWith('/diet') },
    { key: 'plan', icon: 'bullseye-arrow', label: t('drawer.plan', 'My Weight Goal & Plan'), href: '/plan', match: (p) => p.startsWith('/plan') },
    { key: 'analysis', icon: 'microscope', label: t('drawer.analysis', 'Analysis'), href: '/analysis', match: (p) => p.startsWith('/analysis') },
    { key: 'trends', icon: 'chart-bar', label: t('drawer.trends', 'My Diet Trends'), href: '/trends', match: (p) => p.startsWith('/trends') },
    { key: 'timelines', icon: 'timeline-clock-outline', label: t('drawer.timelines', 'Timelines'), href: '/timelines', match: (p) => p.startsWith('/timelines') },
    { key: 'advice', icon: 'lightbulb-on-outline', label: t('drawer.advice', 'My Advice'), href: '/advice', match: (p) => p.startsWith('/advice') },
    { key: 'foods', icon: 'star-outline', label: t('drawer.myFoods', 'Manage My Foods'), href: '/my-foods', match: (p) => p.startsWith('/my-foods') },
    { key: 'recipes', icon: 'chef-hat', label: t('drawer.recipes', 'Premium Recipes'), href: '/recipes', match: (p) => p.startsWith('/recipe') },
    { key: 'menus', icon: 'room-service-outline', label: t('drawer.menus', 'Premium Menus'), href: '/menus', match: (p) => p.startsWith('/menu') },
    { key: 'planner', icon: 'calendar-check-outline', label: t('drawer.planner', 'Meal Planner'), href: '/planner', match: (p) => p.startsWith('/planner') },
  ];

  const go = (item: Item) => {
    onClose();
    if (!item.match(pathname)) {
      if (item.key === 'dash') {
        if (router.canDismiss()) router.dismissAll();
        router.navigate('/');
      } else router.navigate(item.href);
    }
  };

  const translateX = anim.interpolate({ inputRange: [0, 1], outputRange: [-panelW, 0] });

  const renderItem = (item: Item) => {
    const sel = item.match(pathname);
    return (
      <Touch key={item.key} feedback="ripple" onPress={() => go(item)} style={[styles.item, sel && styles.itemSel]}>
        <Icon name={item.icon} size={26} color={colors.textPrimary} style={{ width: 30 }} />
        <Txt size={16} weight={sel ? 'semibold' : 'regular'} style={{ marginLeft: 24, flex: 1 }} numberOfLines={1}>
          {item.label}
        </Txt>
      </Touch>
    );
  };

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <ModalRoot>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim, opacity: anim }]}>
          <Touch feedback="none" onPress={onClose} style={StyleSheet.absoluteFill} />
        </Animated.View>
        <Animated.View style={[styles.panel, { width: panelW, transform: [{ translateX }] }]}>
          <Gradient colors={['#1E7A2E', '#2E9E3E', '#4CAF50']} style={[styles.hero, { paddingTop: insets.top }]}>
            <Txt size={34} style={[styles.deco, { top: insets.top - 6, left: 6 }]}>🥑</Txt>
            <Txt size={30} style={[styles.deco, { bottom: 8, left: 18 }]}>🍎</Txt>
            <Txt size={30} style={[styles.deco, { top: insets.top + 2, right: 10 }]}>🍊</Txt>
            <Txt size={34} style={[styles.deco, { bottom: 4, right: 14 }]}>🫐</Txt>
            <View style={styles.brand}>
              <Image source={require('../../assets/icon.png')} style={styles.logo} />
              <Txt size={26} weight="semibold" color="#EAF8D8" style={{ marginLeft: 10 }}>
                PlateSnap AI
              </Txt>
            </View>
          </Gradient>
          <ScrollView contentContainerStyle={{ paddingVertical: 8, paddingBottom: insets.bottom + 16 }}>
            {primary.map(renderItem)}
            <View style={styles.sep} />
            {secondary.map(renderItem)}
          </ScrollView>
        </Animated.View>
      </ModalRoot>
    </Modal>
  );
}

const styles = StyleSheet.create({
  panel: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    backgroundColor: colors.drawer,
    borderTopRightRadius: 16,
    borderBottomRightRadius: 16,
    overflow: 'hidden',
  },
  hero: { height: 150, justifyContent: 'center' },
  deco: { position: 'absolute', opacity: 0.9 },
  brand: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  logo: { width: 46, height: 46, borderRadius: 12 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 46,
    marginHorizontal: 12,
    paddingHorizontal: 14,
    borderRadius: 23,
    marginVertical: 0.5,
  },
  itemSel: { backgroundColor: '#434F5D' },
  sep: { height: 1, backgroundColor: '#3A3A3C', marginHorizontal: 26, marginVertical: 8 },
});
