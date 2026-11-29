import React, { useState } from 'react';
import { KeyboardTypeOptions, StyleProp, StyleSheet, TextInput, View, ViewStyle } from 'react-native';
import { colors } from '../theme';
import { Txt } from './Txt';

// Material outlined text field with the label notched into the border.
export function Field({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  suffix,
  multiline,
  autoFocus,
  style,
  secureTextEntry,
  autoCapitalize,
  onSubmitEditing,
  maxLength,
  notchBg = colors.bg,
}: {
  label?: string;
  value: string;
  onChangeText: (s: string) => void;
  placeholder?: string;
  keyboardType?: KeyboardTypeOptions;
  suffix?: string;
  multiline?: boolean;
  autoFocus?: boolean;
  style?: StyleProp<ViewStyle>;
  secureTextEntry?: boolean;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  onSubmitEditing?: () => void;
  maxLength?: number;
  notchBg?: string;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={[styles.wrap, style]}>
      <View style={[styles.box, focused && styles.boxFocused, multiline && { minHeight: 96, alignItems: 'flex-start' }]}>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.textFaint}
          keyboardType={keyboardType}
          multiline={multiline}
          autoFocus={autoFocus}
          secureTextEntry={secureTextEntry}
          autoCapitalize={autoCapitalize}
          onSubmitEditing={onSubmitEditing}
          maxLength={maxLength}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={[styles.input, multiline && { textAlignVertical: 'top', paddingTop: 14 }]}
        />
        {suffix ? (
          <Txt size={16} color={colors.textMuted} style={{ marginLeft: 6 }}>
            {suffix}
          </Txt>
        ) : null}
      </View>
      {label ? (
        <View style={[styles.labelNotch, { backgroundColor: notchBg }]} pointerEvents="none">
          <Txt size={12.5} color={focused ? colors.accent : colors.textMuted}>
            {label}
          </Txt>
        </View>
      ) : null}
    </View>
  );
}

// Parses user-typed numbers with either decimal separator.
export function num(s: string): number {
  const n = parseFloat(s.replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
}

const styles = StyleSheet.create({
  wrap: { paddingTop: 8 },
  box: {
    minHeight: 54,
    borderWidth: 1,
    borderColor: '#6A6A6E',
    borderRadius: 6,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
  },
  boxFocused: { borderColor: colors.accent, borderWidth: 2, paddingHorizontal: 13 },
  input: { flex: 1, color: colors.textPrimary, fontSize: 17, paddingVertical: 10 },
  labelNotch: { position: 'absolute', left: 10, top: 0, paddingHorizontal: 4 },
});
