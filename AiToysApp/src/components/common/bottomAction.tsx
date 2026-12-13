/**
 * 底部操作按钮组件
 * 常用于表单提交、确认操作等场景
 */

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ViewStyle } from 'react-native';
import { spacing, radius } from '@/styles/designTokens';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { type SemanticColors } from '@/styles/semanticTokens';
import { createThemedStyles, useSemanticColors } from '@/styles/useThemedStyles';

type ButtonType = 'primary' | 'danger' | 'default';

interface BottomActionProps {
  text: string;
  onPress: () => void;
  type?: ButtonType;
  disabled?: boolean;
  style?: ViewStyle;
}

function actionColors(c: SemanticColors, type: ButtonType) {
  switch (type) {
    case 'danger':
      return { bg: c.danger, text: c.textInverse, border: undefined };
    case 'default':
      return { bg: c.card, text: c.textSecondary, border: c.border };
    default:
      return { bg: c.brand, text: c.textInverse, border: undefined };
  }
}

export function BottomAction({
  text,
  onPress,
  type = 'primary',
  disabled = false,
  style,
}: BottomActionProps) {
  const styles = useStyles();
  const c = useSemanticColors();
  const insets = useSafeAreaInsets();
  const colors = actionColors(c, type);

  return (
    <View style={[styles.container, { paddingBottom: insets.bottom || spacing.lg }, style]}>
      <View style={styles.topBorder} />
      <TouchableOpacity
        style={[
          styles.button,
          { backgroundColor: disabled ? c.textTertiary : colors.bg },
          type === 'default' && { borderWidth: 1, borderColor: colors.border },
        ]}
        onPress={onPress}
        disabled={disabled}
        activeOpacity={0.8}
      >
        <Text style={[styles.buttonText, { color: disabled ? c.textSecondary : colors.text }]}>
          {text}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const makeStyles = (c: SemanticColors) =>
  StyleSheet.create({
    container: {
      backgroundColor: c.card,
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.md,
    },
    topBorder: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      height: 1,
      backgroundColor: c.border,
    },
    button: {
      height: 48,
      borderRadius: radius.small,
      justifyContent: 'center',
      alignItems: 'center',
    },
    buttonText: {
      fontSize: 16,
      fontWeight: '600',
    },
  });

const useStyles = createThemedStyles(makeStyles);
