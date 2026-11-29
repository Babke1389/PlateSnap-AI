import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme';
import { useDrawer } from './Drawer';
import { GoPremium } from './GoPremium';
import { IconBtn, Touch } from './Touch';
import { Txt, Weight } from './Txt';

export function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/(tabs)');
}

interface Props {
  left?: 'menu' | 'back' | 'close' | 'none';
  onLeft?: () => void;
  title?: string;
  titleWeight?: Weight;
  // Shows a ▾ next to the title (e.g. "All Meals ▾").
  onTitlePress?: () => void;
  // Replaces the title block (the Dashboard puts the date navigator here).
  center?: React.ReactNode;
  premium?: boolean;
  right?: React.ReactNode;
  // A second row inside the header: date navigator or tabs.
  below?: React.ReactNode;
}

export function AppHeader({ left = 'back', onLeft, title, titleWeight = 'medium', onTitlePress, center, premium, right, below }: Props) {
  const insets = useSafeAreaInsets();
  const drawer = useDrawer();

  const handleLeft = () => {
    if (onLeft) onLeft();
    else if (left === 'menu') drawer.open();
    else goBack();
  };

  return (
    <View style={[styles.wrap, { paddingTop: insets.top }]}>
      <View style={styles.row}>
        {left !== 'none' ? (
          <IconBtn
            name={left === 'menu' ? 'menu' : left === 'close' ? 'close' : 'arrow-left'}
            size={left === 'menu' ? 30 : 26}
            box={48}
            onPress={handleLeft}
          />
        ) : (
          <View style={{ width: 8 }} />
        )}
        {center ?? (
          <View style={styles.titleWrap}>
            {onTitlePress ? (
              <Touch onPress={onTitlePress} style={styles.titleBtn}>
                <Txt size={21} weight={titleWeight} numberOfLines={1} style={{ flexShrink: 1 }}>
                  {title}
                </Txt>
                <MaterialCommunityIcons name="menu-down" size={26} color={colors.textPrimary} />
              </Touch>
            ) : (
              <Txt size={21} weight={titleWeight} numberOfLines={1}>
                {title}
              </Txt>
            )}
          </View>
        )}
        {premium ? <GoPremium /> : null}
        {right}
      </View>
      {below}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { backgroundColor: colors.topBar },
  row: { height: 58, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 2 },
  titleWrap: { flex: 1, paddingLeft: 8, paddingRight: 4 },
  titleBtn: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', maxWidth: '100%' },
});
