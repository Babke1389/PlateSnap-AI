import React, { useRef, useState } from 'react';
import { Modal, StyleSheet, useWindowDimensions, View } from 'react-native';
import { colors } from '../theme';
import { ModalRoot } from './ModalRoot';
import { IconBtn, IconName, Touch } from './Touch';
import { Txt } from './Txt';

export interface MenuItem {
  label: string;
  onPress: () => void;
  destructive?: boolean;
}

interface Anchor {
  x: number;
  y: number;
  w: number;
  h: number;
}

const ITEM_H = 48;

export function PopupMenu({ anchor, items, onClose }: { anchor: Anchor | null; items: MenuItem[]; onClose: () => void }) {
  const { width: sw, height: sh } = useWindowDimensions();
  if (!anchor) return null;
  const menuH = items.length * ITEM_H + 8;
  const right = Math.max(8, sw - (anchor.x + anchor.w) + 4);
  let top = anchor.y + anchor.h - 6;
  if (top + menuH > sh - 24) top = Math.max(24, anchor.y - menuH + 6);
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <ModalRoot>
        <Touch feedback="none" onPress={onClose} style={StyleSheet.absoluteFill} />
        <View style={[styles.menu, { top, right }]}>
          {items.map((it, i) => (
            <Touch
              key={i}
              feedback="ripple"
              onPress={() => {
                onClose();
                setTimeout(it.onPress, 60);
              }}
              style={styles.item}
            >
              <Txt size={16} color={it.destructive ? colors.red : colors.textPrimary} numberOfLines={1}>
                {it.label}
              </Txt>
            </Touch>
          ))}
        </View>
      </ModalRoot>
    </Modal>
  );
}

// "⋮" button that opens a small dropdown anchored under it.
export function MoreMenu({
  items,
  icon = 'dots-vertical',
  color = colors.textSecondary,
  size = 24,
  box = 40,
}: {
  items: MenuItem[];
  icon?: IconName;
  color?: string;
  size?: number;
  box?: number;
}) {
  const ref = useRef<View>(null);
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  return (
    <View ref={ref} collapsable={false}>
      <IconBtn
        name={icon}
        size={size}
        box={box}
        color={color}
        onPress={() => ref.current?.measureInWindow((x, y, w, h) => setAnchor({ x, y, w, h }))}
      />
      <PopupMenu anchor={anchor} items={items} onClose={() => setAnchor(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  menu: {
    position: 'absolute',
    minWidth: 168,
    backgroundColor: colors.surfaceAlt,
    borderRadius: 4,
    paddingVertical: 4,
    elevation: 8,
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  item: { height: ITEM_H, justifyContent: 'center', paddingHorizontal: 20 },
});
