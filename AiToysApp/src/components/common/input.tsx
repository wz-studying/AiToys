import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  StyleProp,
  ViewStyle,
  TextInputProps,
} from 'react-native';
import { radius, spacing, fontSize, fontWeight } from '@/styles/designTokens';
import { type SemanticColors } from '@/styles/semanticTokens';
import { createThemedStyles, useSemanticColors } from '@/styles/useThemedStyles';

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
  const styles = useStyles();
  const c = useSemanticColors();
  const [focused, setFocused] = useState(false);
  const borderColor = error ? c.danger : focused ? c.brand : c.border;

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
          { borderColor, backgroundColor: c.cardAlt },
          multiline && styles.boxMulti,
          inputStyle,
        ]}
      >
        {leftIcon ? <View style={styles.left}>{leftIcon}</View> : null}
        <TextInput
          {...rest}
          style={[styles.input, multiline && styles.inputMulti, (rest as any).style]}
          placeholderTextColor={c.textTertiary}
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

const makeStyles = (c: SemanticColors) =>
  StyleSheet.create({
    wrap: { marginBottom: spacing.sm },
    label: {
      fontSize: fontSize.xs,
      color: c.textSecondary,
      marginBottom: spacing.xxs + 2,
      fontWeight: fontWeight.medium,
    },
    required: { color: c.danger },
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
      color: c.textPrimary,
      padding: 0,
    },
    inputMulti: { textAlignVertical: 'top', minHeight: 60 },
    left: { marginRight: spacing.xs },
    right: { marginLeft: spacing.xs },
    error: {
      fontSize: fontSize.xs,
      color: c.danger,
      marginTop: spacing.xxs + 2,
    },
    hint: {
      fontSize: fontSize.xs,
      color: c.textTertiary,
      marginTop: spacing.xxs + 2,
    },
  });

const useStyles = createThemedStyles(makeStyles);
