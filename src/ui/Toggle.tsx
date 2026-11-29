import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { colors } from '../theme';
import { Touch } from './Touch';

// Material 3 style switch, like MyNetDiary's "Complete Day Food Log".
export function Toggle({ value, onChange, disabled }: { value: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  const anim = useRef(new Animated.Value(value ? 1 : 0)).current;
  useEffect(() => {
    Animated.timing(anim, { toValue: value ? 1 : 0, duration: 160, useNativeDriver: true }).start();
  }, [value, anim]);
  const translateX = anim.interpolate({ inputRange: [0, 1], outputRange: [0, 20] });
  const scale = anim.interpolate({ inputRange: [0, 1], outputRange: [0.67, 1] });
  return (
    <Touch feedback="none" hitSlop={8} disabled={disabled} onPress={() => onChange(!value)}>
      <View style={[styles.track, value ? styles.trackOn : styles.trackOff]}>
        <Animated.View
          style={[
            styles.thumb,
            { backgroundColor: value ? '#FFFFFF' : '#A0A0A0', transform: [{ translateX }, { scale }] },
          ]}
        />
      </View>
    </Touch>
  );
}

const styles = StyleSheet.create({
  track: { width: 52, height: 32, borderRadius: 16, justifyContent: 'center', paddingHorizontal: 2 },
  trackOff: { backgroundColor: '#3C3C3C', borderWidth: 2, borderColor: '#8E8E8E' },
  trackOn: { backgroundColor: colors.accent, borderWidth: 2, borderColor: colors.accent },
  thumb: { width: 24, height: 24, borderRadius: 12 },
});
