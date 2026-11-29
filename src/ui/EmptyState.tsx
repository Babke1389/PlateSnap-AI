import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors } from '../theme';
import { PillButton } from './PillButton';
import { Icon, IconName } from './Touch';
import { Txt } from './Txt';

export function EmptyState({
  icon,
  title,
  text,
  action,
  emoji,
}: {
  icon?: IconName;
  emoji?: string;
  title?: string;
  text: string;
  action?: { label: string; onPress: () => void };
}) {
  return (
    <View style={styles.wrap}>
      {emoji ? <Txt size={72}>{emoji}</Txt> : icon ? <Icon name={icon} size={96} color="#CFCFCF" /> : null}
      {title ? (
        <Txt size={19} weight="semibold" align="center" style={{ marginTop: 20 }}>
          {title}
        </Txt>
      ) : null}
      <Txt size={16} color={colors.textSecondary} align="center" lh={22} style={{ marginTop: title ? 8 : 24 }}>
        {text}
      </Txt>
      {action ? <PillButton label={action.label} onPress={action.onPress} style={{ marginTop: 24 }} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32, paddingVertical: 48 },
});
