import React from 'react';
import { StyleProp, StyleSheet, TextInput, View, ViewStyle } from 'react-native';
import { colors } from '../theme';
import { Icon, IconBtn } from './Touch';

export function SearchBar({
  value,
  onChangeText,
  placeholder,
  onBack,
  right,
  autoFocus,
  onSubmit,
  style,
}: {
  value: string;
  onChangeText: (s: string) => void;
  placeholder: string;
  onBack?: () => void;
  right?: React.ReactNode;
  autoFocus?: boolean;
  onSubmit?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.bar, style]}>
      {onBack ? (
        <IconBtn name="arrow-left" size={24} box={44} onPress={onBack} color={colors.textSecondary} />
      ) : (
        <Icon name="magnify" size={26} color={colors.textMuted} style={{ marginLeft: 14, marginRight: 6 }} />
      )}
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        style={styles.input}
        autoFocus={autoFocus}
        returnKeyType="search"
        onSubmitEditing={onSubmit}
        autoCorrect={false}
      />
      {value ? <IconBtn name="close" size={20} box={36} color={colors.textMuted} onPress={() => onChangeText('')} /> : null}
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 52,
    borderRadius: 26,
    backgroundColor: '#262626',
    paddingRight: 6,
  },
  input: { flex: 1, color: colors.textPrimary, fontSize: 17, paddingVertical: 0, paddingHorizontal: 6 },
});
