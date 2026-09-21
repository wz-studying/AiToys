/**
 * @ts-nocheck
 * 统一输入框
 *  - 聚焦边框变蓝
 *  - 错误状态：边框红 + 错误文案
 *  - leftIcon / rightSlot 可选
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  StyleProp,
  ViewStyle,
  TextInputProps,
  TouchableOpacity,
} from 'react-native';
import { palette, radius, spacing, fontSize, fontWeight } from '@/styles/designTokens';

interface Props extends Omit<TextInputProps, 'style'> {
  label?: string;
  required?: boolean;
  error?: string;
  hint?: string;
  leftIcon?: React.ReactNode;
  rightSlot?: React.ReactNode;
  containerStyle?: StyleProp<ViewStyle>;
  inputStyle?: StyleProp<ViewStyle>;
  multiline?: boolean;
}

export function Input({
  label,
  required,
  error,
  hint,
  leftIcon,
  rightSlot,
  containerStyle,
  inputStyle,
  multiline,
  ...rest
}: Props) {
  const [focused, setFocused] = useState(false);
  const borderColor = error
    ? palette.danger
    : focused
    ? palette.primary
    : palette.border.default;

  return (
    <View style={[styles.wrap, containerStyle]}>
      {label ? (
        <Text style={styles.label}>
          {label}
          {required ? <Text style={styles.required}> *</Text> : null}
        </Text>
      ) : null}
      <View
        style={[
          styles.box,
          { borderColor, backgroundColor: palette.bg.subtle },
          multiline && styles.boxMulti,
          inputStyle,
        ]}
      >
        {leftIcon ? <View style={styles.left}>{leftIcon}</View> : null}
        <TextInput
          {...rest}
          style={[
            styles.input,
            multiline && styles.inputMulti,
            (rest as any).style,
          ]}
          placeholderTextColor={palette.text.tertiary}
          onFocus={(e) => {
            setFocused(true);
            rest.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            rest.onBlur?.(e);
          }}
          multiline={multiline}
        />
        {rightSlot ? <View style={styles.right}>{rightSlot}</View> : null}
      </View>
      {error ? (
        <Text style={styles.error}>{error}</Text>
      ) : hint ? (
        <Text style={styles.hint}>{hint}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: spacing.sm },
  label: {
    fontSize: fontSize.xs,
    color: palette.text.secondary,
    marginBottom: spacing.xxs + 2,
    fontWeight: fontWeight.medium,
  },
  required: { color: palette.danger },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: radius.input,
    paddingHorizontal: spacing.sm,
    minHeight: 44,
  },
  boxMulti: { minHeight: 80, alignItems: 'flex-start', paddingVertical: spacing.xs },
  input: {
    flex: 1,
    fontSize: fontSize.base,
    color: palette.text.primary,
    padding: 0,
  },
  inputMulti: { textAlignVertical: 'top', minHeight: 60 },
  left: { marginRight: spacing.xs },
  right: { marginLeft: spacing.xs },
  error: {
    fontSize: fontSize.xs,
    color: palette.danger,
    marginTop: spacing.xxs + 2,
  },
  hint: {
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
    marginTop: spacing.xxs + 2,
  },
});
