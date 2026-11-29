import { router } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { useStore } from '../lib/store';
import { colors } from '../theme';
import { Icon, IconName, Touch } from '../ui/Touch';
import { Txt } from '../ui/Txt';

export const SCAN_BLUE = '#5C7DA0';
export const SHUTTER_BLUE = '#72B1D0';
export const ROUND_GREY = '#434F5B';
export const PANEL = '#2A2A2A';

export type ScanMode = 'meal' | 'barcode' | 'label' | 'menu';

export function ModeSwitch({ value, onChange }: { value: ScanMode; onChange: (m: ScanMode) => void }) {
  const { t } = useTranslation();
  const modes: { key: ScanMode; label: string }[] = [
    { key: 'meal', label: t('scan.mode.meal', 'Meal') },
    { key: 'barcode', label: t('scan.mode.barcode', 'Barcode') },
    { key: 'label', label: t('scan.mode.label', 'Label') },
    { key: 'menu', label: t('scan.mode.menu', 'Menu') },
  ];
  return (
    <View style={styles.modes}>
      {modes.map((m, i) => (
        <Touch
          key={m.key}
          feedback="none"
          onPress={() => onChange(m.key)}
          style={[styles.mode, i > 0 && styles.modeSep, value === m.key && { backgroundColor: SCAN_BLUE }]}
        >
          <Txt size={16} weight="medium" color="#FFFFFF">
            {m.label}
          </Txt>
        </Touch>
      ))}
    </View>
  );
}

export function SubSwitch<K extends string>({ options, value, onChange }: { options: { key: K; label: string }[]; value: K; onChange: (k: K) => void }) {
  return (
    <View style={styles.sub}>
      {options.map((o) => (
        <Touch key={o.key} feedback="none" onPress={() => onChange(o.key)} style={[styles.subOpt, value === o.key && { backgroundColor: SCAN_BLUE }]}>
          <Txt size={16} weight="medium" color="#FFFFFF">
            {o.label}
          </Txt>
        </Touch>
      ))}
    </View>
  );
}

export function RoundBtn({ icon, onPress, label, style }: { icon: IconName; onPress: () => void; label: string; style?: StyleProp<ViewStyle> }) {
  return (
    <Touch onPress={onPress} accessibilityLabel={label} style={[styles.round, style]}>
      <Icon name={icon} size={26} color={colors.accent} />
    </Touch>
  );
}

export function Shutter({ onPress, disabled }: { onPress: () => void; disabled?: boolean }) {
  return (
    <Touch onPress={onPress} disabled={disabled} accessibilityLabel="Capture" style={styles.shutterRing}>
      <View style={styles.shutter}>
        <Icon name="creation" size={30} color="#FFFFFF" />
      </View>
    </Touch>
  );
}

export function TopCircle({ icon, onPress, style }: { icon: IconName; onPress: () => void; style?: StyleProp<ViewStyle> }) {
  return (
    <Touch onPress={onPress} hitSlop={8} style={[styles.topCircle, style]}>
      <Icon name={icon} size={26} color="#FFFFFF" />
    </Touch>
  );
}

// White corner brackets marking where to aim.
export function Brackets({ top, height }: { top: number; height: number }) {
  const c = { position: 'absolute' as const, width: 32, height: 32, borderColor: '#FFFFFF' };
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 14, right: 14, top, height }}>
      <View style={[c, { left: 0, top: 0, borderLeftWidth: 4, borderTopWidth: 4, borderTopLeftRadius: 14 }]} />
      <View style={[c, { right: 0, top: 0, borderRightWidth: 4, borderTopWidth: 4, borderTopRightRadius: 14 }]} />
      <View style={[c, { left: 0, bottom: 0, borderLeftWidth: 4, borderBottomWidth: 4, borderBottomLeftRadius: 14 }]} />
      <View style={[c, { right: 0, bottom: 0, borderRightWidth: 4, borderBottomWidth: 4, borderBottomRightRadius: 14 }]} />
    </View>
  );
}

export function TriesRow() {
  const { t } = useTranslation();
  const { isPro, aiTriesLeft } = useStore();
  if (isPro) return null;
  return (
    <View style={styles.tries}>
      <Txt size={17} weight="medium" color="#FFFFFF" style={{ flex: 1, textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 4 }}>
        {t('describe.triesLeft', 'Remaining tries: {{n}}', { n: Math.max(aiTriesLeft('scan'), 0) })}
      </Txt>
      <Touch onPress={() => router.push('/paywall')} style={styles.premium}>
        <Txt size={17} weight="medium" color="#FFFFFF">
          {t('premium.go', 'Go Premium')}
        </Txt>
      </Touch>
    </View>
  );
}

const styles = StyleSheet.create({
  modes: {
    flexDirection: 'row',
    marginHorizontal: 16,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: 'rgba(24,24,24,0.86)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  mode: { flex: 1, height: 44, alignItems: 'center', justifyContent: 'center' },
  modeSep: { borderLeftWidth: 1, borderLeftColor: 'rgba(255,255,255,0.12)' },
  sub: {
    flexDirection: 'row',
    alignSelf: 'center',
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: '#677784',
    overflow: 'hidden',
    width: 240,
  },
  subOpt: { flex: 1, height: 40, alignItems: 'center', justifyContent: 'center' },
  round: { width: 48, height: 48, borderRadius: 24, backgroundColor: ROUND_GREY, alignItems: 'center', justifyContent: 'center' },
  shutterRing: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 3,
    borderColor: SHUTTER_BLUE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutter: { width: 52, height: 52, borderRadius: 26, backgroundColor: SHUTTER_BLUE, alignItems: 'center', justifyContent: 'center' },
  topCircle: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(20,20,20,0.55)', alignItems: 'center', justifyContent: 'center' },
  tries: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, marginBottom: 14 },
  premium: { backgroundColor: '#F3782B', borderRadius: 18, paddingHorizontal: 22, height: 34, justifyContent: 'center' },
});
