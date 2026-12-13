import React from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
  StyleProp,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { radius, spacing, fontSize, fontWeight, shadow } from '@/styles/designTokens';
import { type SemanticColors } from '@/styles/semanticTokens';
import { createThemedStyles, useSemanticColors } from '@/styles/useThemedStyles';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'brand';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface Props {
  title: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  block?: boolean;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  leftIcon?: React.ReactNode;
}

const SIZE_MAP: Record<ButtonSize, { h: number; px: number; fs: number }> = {
  sm: { h: 32, px: spacing.sm, fs: fontSize.xs },
  md: { h: 44, px: spacing.md, fs: fontSize.sm },
  lg: { h: 52, px: spacing.lg, fs: fontSize.base },
};

function variantOf(c: SemanticColors, variant: ButtonVariant) {
  switch (variant) {
    case 'secondary':
      return { bg: c.cardAlt, fg: c.textPrimary, border: c.border };
    case 'ghost':
      return { bg: 'transparent', fg: c.brand, border: undefined };
    case 'danger':
      return { bg: c.danger, fg: c.textInverse, border: undefined };
    case 'brand':
      return { bg: c.brand, fg: c.textInverse, border: undefined };
    default:
      return { bg: c.brand, fg: c.textInverse, border: undefined };
  }
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  block,
  loading,
  disabled,
  style,
  textStyle,
  leftIcon,
}: Props) {
  const styles = useStyles();
  const c = useSemanticColors();
  const sz = SIZE_MAP[size] ?? SIZE_MAP.md;
  const v = variantOf(c, variant);
  const isDisabled = disabled || loading;

  return (
    <TouchableOpacity
      style={[
        styles.base,
        {
          height: sz.h,
          paddingHorizontal: sz.px,
          backgroundColor: v.bg,
          borderWidth: v.border ? 1 : 0,
          borderColor: v.border,
          opacity: isDisabled ? 0.5 : 1,
          alignSelf: block ? 'stretch' : 'auto',
        },
        variant === 'primary' && !isDisabled && shadow.brand,
        style,
      ]}
      onPress={onPress}
      disabled={isDisabled}
      activeOpacity={0.8}
    >
      {loading ? (
        <ActivityIndicator color={v.fg} size="small" />
      ) : (
        <>
          {leftIcon}
          <Text style={[styles.text, { fontSize: sz.fs, color: v.fg }, textStyle]}>
            {title}
          </Text>
        </>
      )}
    </TouchableOpacity>
  );
}

const makeStyles = (_c: SemanticColors) =>
  StyleSheet.create({
    base: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: radius.button,
    },
    text: {
      fontWeight: fontWeight.semibold,
    },
  });

const useStyles = createThemedStyles(makeStyles);
