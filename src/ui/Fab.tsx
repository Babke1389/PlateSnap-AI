import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors } from '../theme';
import { Icon, IconName, Touch } from './Touch';

// The two floating buttons in the bottom-right corner: a small slate one
// (scan / AI) and the big light-blue "+".
export function FabCluster({
  onPlus,
  onSecondary,
  secondaryIcon = 'line-scan',
  bottom = 14,
}: {
  onPlus: () => void;
  onSecondary?: () => void;
  secondaryIcon?: IconName;
  bottom?: number;
}) {
  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom }]}>
      {onSecondary ? (
        <Touch onPress={onSecondary} style={styles.small} accessibilityLabel="Scan">
          <Icon name={secondaryIcon} size={24} color={colors.accent} />
        </Touch>
      ) : null}
      <Touch onPress={onPlus} style={styles.big} accessibilityLabel="Add">
        <Icon name="plus" size={34} color="#FFFFFF" />
      </Touch>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', right: 15, flexDirection: 'row', alignItems: 'center' },
  small: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#434F5B',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 15,
    elevation: 4,
  },
  big: {
    width: 53,
    height: 53,
    borderRadius: 16,
    backgroundColor: '#6DB5DB',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
  },
});
