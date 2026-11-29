import React from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { Pressable } from 'react-native-gesture-handler';
import { colors, font, radius, spacing } from '../theme';

interface ChipOption<T extends string> {
  label: string;
  value: T;
}

interface Props<T extends string> {
  options: ChipOption<T>[];
  value: T | null;
  onChange: (value: T) => void;
  accent?: string;
}

export function ChipRow<T extends string>({ options, value, onChange, accent = colors.lime }: Props<T>) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <Pressable
            key={opt.value}
            onPress={() => onChange(opt.value)}
            style={[styles.chip, active && { backgroundColor: accent, borderColor: accent }]}
          >
            <Text style={[styles.label, active && styles.labelActive]}>{opt.label}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm, paddingVertical: 2 },
  chip: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  label: { color: colors.textSecondary, fontWeight: '700', fontSize: font.size.sm },
  labelActive: { color: '#0B0D12' },
});
