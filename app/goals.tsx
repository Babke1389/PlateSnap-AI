import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Pressable } from 'react-native-gesture-handler';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../src/components/Button';
import { Card } from '../src/components/Card';
import {
  GROUP_LABELS,
  NUTRIENT_META,
  NutrientGroup,
  nutrientKeysByGroup,
} from '../src/lib/nutrients';
import { useStore } from '../src/lib/store';
import { colors, font, radius, spacing } from '../src/theme';

const GROUPS: NutrientGroup[] = ['fat', 'other', 'mineral', 'vitamin'];

export default function Goals() {
  const router = useRouter();
  const { customGoals, updateCustomGoals, updateCustomMicro, resetCustomGoals, effectiveTargets } =
    useStore();
  const goals = effectiveTargets();
  const [expanded, setExpanded] = useState<Record<NutrientGroup, boolean>>({
    fat: false,
    other: false,
    mineral: false,
    vitamin: false,
  });

  const toggle = (group: NutrientGroup) =>
    setExpanded((e) => ({ ...e, [group]: !e[group] }));

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Text style={styles.title}>Daily Goals</Text>
        <Pressable onPress={() => router.back()} style={styles.closeBtn}>
          <Ionicons name="close" size={22} color={colors.textPrimary} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.subtitle}>
          Calories and macros are calculated from your profile; everything else defaults to
          standard daily values. Override any number below — it sticks until you reset it.
        </Text>

        {customGoals ? (
          <Button
            label="Reset all to calculated"
            variant="outline"
            onPress={resetCustomGoals}
            style={{ marginBottom: spacing.lg }}
          />
        ) : null}

        <Text style={styles.sectionTitle}>Calories &amp; Macros</Text>
        <Card>
          <GoalRow
            label="Calories"
            unit="kcal"
            value={goals.calories}
            overridden={customGoals?.calories != null}
            onCommit={(v) => updateCustomGoals({ calories: v })}
          />
          <GoalRow
            label="Protein"
            unit="g"
            value={goals.proteinG}
            overridden={customGoals?.proteinG != null}
            onCommit={(v) => updateCustomGoals({ proteinG: v })}
          />
          <GoalRow
            label="Carbs"
            unit="g"
            value={goals.carbsG}
            overridden={customGoals?.carbsG != null}
            onCommit={(v) => updateCustomGoals({ carbsG: v })}
          />
          <GoalRow
            label="Fat"
            unit="g"
            value={goals.fatG}
            overridden={customGoals?.fatG != null}
            onCommit={(v) => updateCustomGoals({ fatG: v })}
            last
          />
        </Card>

        {GROUPS.map((group) => {
          const keys = nutrientKeysByGroup(group);
          const isOpen = expanded[group];
          return (
            <View key={group} style={{ marginTop: spacing.lg }}>
              <Pressable style={styles.collapseHeader} onPress={() => toggle(group)}>
                <Text style={styles.sectionTitle}>{GROUP_LABELS[group]}</Text>
                <Ionicons
                  name={isOpen ? 'chevron-up' : 'chevron-down'}
                  size={18}
                  color={colors.textFaint}
                />
              </Pressable>
              {isOpen ? (
                <Card>
                  {keys.map((key, i) => (
                    <GoalRow
                      key={key}
                      label={NUTRIENT_META[key].label}
                      unit={NUTRIENT_META[key].unit}
                      value={goals.micros[key]}
                      overridden={customGoals?.micros?.[key] != null}
                      onCommit={(v) => updateCustomMicro(key, v)}
                      last={i === keys.length - 1}
                    />
                  ))}
                </Card>
              ) : null}
            </View>
          );
        })}

        <View style={{ height: spacing.xl }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function GoalRow({
  label,
  unit,
  value,
  overridden,
  onCommit,
  last,
}: {
  label: string;
  unit: string;
  value: number;
  overridden: boolean;
  onCommit: (value: number | undefined) => void;
  last?: boolean;
}) {
  const [text, setText] = useState(String(value));

  // Resync the local draft when the effective value changes for a reason
  // other than this row's own edit (e.g. a reset, or a different field's
  // change recalculating something — in practice only reset today, but this
  // keeps the row honest if that ever changes).
  useEffect(() => {
    setText(String(value));
  }, [value]);

  const commit = () => {
    const trimmed = text.trim();
    if (trimmed === '') {
      onCommit(undefined);
      return;
    }
    const num = Number(trimmed);
    onCommit(Number.isFinite(num) && num >= 0 ? num : undefined);
  };

  return (
    <View style={[styles.row, !last && styles.rowBorder]}>
      <Text style={[styles.rowLabel, overridden && styles.rowLabelOverridden]} numberOfLines={1}>
        {label}
      </Text>
      <TextInput
        style={[styles.rowInput, overridden && styles.rowInputOverridden]}
        value={text}
        onChangeText={setText}
        onBlur={commit}
        keyboardType="decimal-pad"
        selectTextOnFocus
      />
      <Text style={styles.rowUnit}>{unit}</Text>
      <View style={styles.resetSlot}>
        {overridden ? (
          <Pressable hitSlop={8} onPress={() => onCommit(undefined)}>
            <Ionicons name="refresh-outline" size={16} color={colors.blue} />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  title: { color: colors.textPrimary, fontSize: font.size.lg, fontWeight: '800' },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: { padding: spacing.lg },
  subtitle: {
    color: colors.textFaint,
    fontSize: font.size.sm,
    lineHeight: 18,
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    color: colors.textSecondary,
    fontWeight: '700',
    fontSize: font.size.sm,
    marginBottom: spacing.sm,
  },
  collapseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  rowLabel: { color: colors.textSecondary, fontSize: font.size.sm, flex: 1, marginRight: spacing.sm },
  rowLabelOverridden: { color: colors.textPrimary, fontWeight: '600' },
  rowInput: {
    color: colors.textPrimary,
    fontSize: font.size.sm,
    fontWeight: '700',
    minWidth: 56,
    textAlign: 'right',
    backgroundColor: colors.cardAlt,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
  },
  rowInputOverridden: { color: colors.blue },
  rowUnit: {
    color: colors.textFaint,
    fontSize: font.size.xs,
    marginLeft: 6,
    width: 36,
  },
  resetSlot: { width: 24, alignItems: 'center', marginLeft: spacing.xs },
});
