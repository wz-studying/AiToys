/**
 * 统一按钮组件
 *  - variant: primary（主色实心）/ secondary（次色）/ ghost（文字）/ danger（危险）
 *  - size: sm / md / lg
 *  - block / loading / disabled
 *
 * 风格约束：圆角 8，高度 36-48，水平内边距 12-20
 */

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
import { palette, radius, spacing, fontSize, fontWeight, shadow } from '@/styles/designTokens';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'ghost'
  | 'danger'
  | 'brand';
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

const VARIANT_BG: Record<ButtonVariant, { bg: string; fg: string; border?: string }> = {
  primary: { bg: palette.primary, fg: palette.white },
  secondary: { bg: palette.bg.subtle, fg: palette.text.primary, border: palette.border.default },
  ghost: { bg: 'transparent', fg: palette.primary },
  danger: { bg: palette.danger, fg: palette.white },
  brand: { bg: palette.brand, fg: palette.white },
};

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
  const sz = SIZE_MAP[size] ?? SIZE_MAP.md;
  const v = VARIANT_BG[variant] ?? VARIANT_BG.primary;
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
          <Text
            style={[
              styles.text,
              { fontSize: sz.fs, color: v.fg },
              textStyle,
            ]}
          >
            {title}
          </Text>
        </>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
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
