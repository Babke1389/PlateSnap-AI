import React, { useEffect, useRef } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { colors } from '../theme';
import { Touch } from './Touch';
import { Txt } from './Txt';

export interface TabDef<K extends string> {
  key: K;
  label: string;
}

// 'header' tabs sit in the dark top bar (white label, white underline the
// width of the label); 'body' tabs sit on the black page (accent label and a
// full-width accent underline above a divider).
export function TopTabs<K extends string>({
  tabs,
  value,
  onChange,
  variant = 'body',
  scrollable,
}: {
  tabs: TabDef<K>[];
  value: K;
  onChange: (k: K) => void;
  variant?: 'header' | 'body';
  scrollable?: boolean;
}) {
  const scrollRef = useRef<ScrollView>(null);
  const xs = useRef<Record<string, number>>({});
  const header = variant === 'header';

  useEffect(() => {
    const x = xs.current[value];
    if (scrollable && x !== undefined) scrollRef.current?.scrollTo({ x: Math.max(x - 48, 0), animated: true });
  }, [value, scrollable]);

  const items = tabs.map((tab) => {
    const sel = tab.key === value;
    const color = header ? colors.textPrimary : sel ? colors.accent : colors.textPrimary;
    return (
      <Touch
        key={tab.key}
        feedback="none"
        onPress={() => onChange(tab.key)}
        onLayout={(e) => {
          xs.current[tab.key] = e.nativeEvent.layout.x;
        }}
        style={[styles.tab, scrollable ? styles.tabScroll : styles.tabFlex]}
      >
        <View style={[styles.col, header ? { alignSelf: 'center' } : { alignSelf: 'stretch' }]}>
          <View style={styles.labelBox}>
            <Txt size={16} weight={header && sel ? 'semibold' : 'regular'} color={color} align="center" numberOfLines={2} lh={19}>
              {tab.label}
            </Txt>
          </View>
          <View
            style={[
              styles.indicator,
              { backgroundColor: sel ? (header ? colors.textPrimary : colors.accent) : 'transparent' },
            ]}
          />
        </View>
      </Touch>
    );
  });

  return (
    <View style={[header ? styles.headerWrap : styles.bodyWrap]}>
      {scrollable ? (
        <ScrollView ref={scrollRef} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 2 }}>
          {items}
        </ScrollView>
      ) : (
        <View style={{ flexDirection: 'row' }}>{items}</View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  headerWrap: { backgroundColor: colors.topBar },
  bodyWrap: { backgroundColor: colors.bg, borderBottomWidth: 1, borderBottomColor: colors.divider },
  tab: { height: 56 },
  tabFlex: { flex: 1 },
  tabScroll: { paddingHorizontal: 12, minWidth: 72 },
  col: { flex: 1, justifyContent: 'flex-end' },
  labelBox: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 2 },
  indicator: { height: 3, borderTopLeftRadius: 3, borderTopRightRadius: 3 },
});
