/**
 * 统一卡片容器
 *  - variant: default / outlined / flat
 *  - padding: sm / md / lg
 */

import React from 'react';
import { View, StyleSheet, StyleProp, ViewStyle } from 'react-native';
import { palette, radius, spacing, shadow } from '@/styles/designTokens';

interface Props {
  children: React.ReactNode;
  variant?: 'default' | 'outlined' | 'flat' | 'large';
  padding?: 'none' | 'sm' | 'md' | 'lg';
  style?: StyleProp<ViewStyle>;
}

export function Card({
  children,
  variant = 'default',
  padding = 'md',
  style,
}: Props) {
  const pad =
    padding === 'none'
      ? 0
      : padding === 'sm'
      ? spacing.sm
      : padding === 'lg'
      ? spacing.lg
      : spacing.md;

  const base: ViewStyle = {
    backgroundColor:
      variant === 'outlined' ? palette.bg.card : palette.bg.card,
    borderRadius:
      variant === 'large' ? radius.largeCard : radius.card,
    padding: pad,
  };

  if (variant === 'outlined') {
    base.borderWidth = 1;
    base.borderColor = palette.border.default;
  } else if (variant === 'default' || variant === 'large') {
    Object.assign(base, shadow.light);
  }

  return <View style={[base, style]}>{children}</View>;
}

const _styles = StyleSheet.create({});
