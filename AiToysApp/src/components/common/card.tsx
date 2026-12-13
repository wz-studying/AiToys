import React from 'react';
import { View, StyleProp, ViewStyle } from 'react-native';
import { radius, spacing, shadow } from '@/styles/designTokens';
import { useSemanticColors } from '@/styles/useThemedStyles';

interface Props {
  children: React.ReactNode;
  variant?: 'default' | 'outlined' | 'flat' | 'large';
  padding?: 'none' | 'sm' | 'md' | 'lg';
  style?: StyleProp<ViewStyle>;
}

export function Card({ children, variant = 'default', padding = 'md', style }: Props) {
  const c = useSemanticColors();
  const pad =
    padding === 'none'
      ? 0
      : padding === 'sm'
      ? spacing.sm
      : padding === 'lg'
      ? spacing.lg
      : spacing.md;

  const base: ViewStyle = {
    backgroundColor: c.card,
    borderRadius: variant === 'large' ? radius.largeCard : radius.card,
    padding: pad,
  };

  if (variant === 'outlined') {
    base.borderWidth = 1;
    base.borderColor = c.border;
  } else if (variant === 'default' || variant === 'large') {
    Object.assign(base, shadow.light);
  }

  return <View style={[base, style]}>{children}</View>;
}
