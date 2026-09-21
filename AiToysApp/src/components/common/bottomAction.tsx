/**
 * 底部操作按钮组件
 * 常用于表单提交、确认操作等场景
 */

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from '@/theme';

type ButtonType = 'primary' | 'danger' | 'default';

interface BottomActionProps {
  text: string;
  onPress: () => void;
  type?: ButtonType;
  disabled?: boolean;
  style?: ViewStyle;
}

const buttonStyles: Record<ButtonType, { bg: string; text: string; border?: string }> = {
  primary: { bg: theme.colors.primary, text: '#FFFFFF' },
  danger: { bg: theme.colors.danger, text: '#FFFFFF' },
  default: { bg: theme.colors.cardBg, text: theme.colors.textSecondary, border: theme.colors.border },
};

export function BottomAction({
  text,
  onPress,
  type = 'primary',
  disabled = false,
  style,
}: BottomActionProps) {
  const insets = useSafeAreaInsets();
  const colors = buttonStyles[type];

  return (
    <View style={[styles.container, { paddingBottom: insets.bottom || theme.spacing.lg }, style]}>
      <View style={styles.topBorder} />
      <TouchableOpacity
        style={[
          styles.button,
          { backgroundColor: disabled ? theme.colors.textLight : colors.bg },
          type === 'default' && { borderWidth: 1, borderColor: colors.border },
        ]}
        onPress={onPress}
        disabled={disabled}
        activeOpacity={0.8}
      >
        <Text
          style={[
            styles.buttonText,
            { color: disabled ? theme.colors.textSecondary : colors.text },
          ]}
        >
          {text}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: theme.colors.cardBg,
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.md,
  },
  topBorder: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: theme.colors.border,
  },
  button: {
    height: 48,
    borderRadius: theme.borderRadius.medium,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
  },
});
