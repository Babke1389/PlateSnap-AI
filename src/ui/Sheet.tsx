import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Modal, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme';
import { ModalRoot, useKeyboardHeight } from './ModalRoot';
import { Touch } from './Touch';
import { Txt } from './Txt';

export function Sheet({
  visible,
  onClose,
  title,
  right,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  title?: string;
  right?: React.ReactNode;
  children: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const kb = useKeyboardHeight();
  const slide = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) return;
    slide.setValue(0);
    Animated.timing(slide, {
      toValue: 1,
      duration: 230,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [visible, slide]);

  const translateY = slide.interpolate({ inputRange: [0, 1], outputRange: [600, 0] });

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <ModalRoot>
        <View style={styles.fill}>
          <Touch feedback="none" onPress={onClose} style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }]} />
          <Animated.View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, kb) + 12, transform: [{ translateY }] }]}>
            <View style={styles.handle} />
            {title ? (
              <>
                <View style={styles.header}>
                  <Txt size={19} weight="medium" style={{ flex: 1 }}>
                    {title}
                  </Txt>
                  {right}
                </View>
                <View style={styles.divider} />
              </>
            ) : null}
            {children}
          </Animated.View>
        </View>
      </ModalRoot>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '92%',
  },
  handle: { alignSelf: 'center', width: 34, height: 4, borderRadius: 2, backgroundColor: '#B0AEB1', marginTop: 12, marginBottom: 8 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, minHeight: 52 },
  divider: { height: 1, backgroundColor: '#373536' },
});
