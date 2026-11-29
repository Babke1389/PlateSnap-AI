import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { colors, font, spacing } from '../theme';
import { Card } from './Card';

export function ErrorCard({ message }: { message: string }) {
  return (
    <Card style={styles.warnCard}>
      <Ionicons name="alert-circle" size={18} color={colors.red} />
      <Text style={styles.warnText}>{message}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  warnCard: {
    flexDirection: 'row',
    gap: spacing.sm,
    borderColor: colors.orange,
    marginBottom: spacing.md,
    alignItems: 'flex-start',
  },
  warnText: { color: colors.textSecondary, fontSize: font.size.xs, flex: 1, lineHeight: 16 },
});
