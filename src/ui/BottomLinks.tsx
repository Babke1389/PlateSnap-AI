import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme';
import { Icon, IconName, Link, Touch } from './Touch';

// Bottom action strip used by Meals ("Help  My Foods  Custom  Quick"),
// Manage My Foods ("Search and Log Food") and the Exercise toolbar.
export function BottomLinks({
  links,
  icons,
  safeArea = true,
}: {
  links?: { label: string; onPress: () => void }[];
  icons?: { icon: IconName; onPress: () => void; label: string }[];
  safeArea?: boolean;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.wrap, { paddingBottom: safeArea ? insets.bottom : 0 }]}>
      <View style={styles.row}>
        {icons?.map((i) => (
          <Touch key={i.label} onPress={i.onPress} style={styles.iconBtn} accessibilityLabel={i.label}>
            <Icon name={i.icon} size={30} color={colors.accent} />
          </Touch>
        ))}
        <View style={{ flex: 1 }} />
        {links?.map((l) => (
          <Link key={l.label} label={l.label} onPress={l.onPress} size={17} weight="regular" style={{ marginLeft: 22 }} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { borderTopWidth: 1, borderTopColor: colors.divider, backgroundColor: colors.bg },
  row: { flexDirection: 'row', alignItems: 'center', height: 60, paddingHorizontal: 18 },
  iconBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginRight: 2 },
});
