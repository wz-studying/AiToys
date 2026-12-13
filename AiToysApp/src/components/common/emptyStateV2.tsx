/**
 * 通用空状态组件
 * 用于列表为空时展示
 */

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ViewStyle } from 'react-native';
import { spacing, radius } from '@/styles/designTokens';
import { type SemanticColors } from '@/styles/semanticTokens';
import { createThemedStyles } from '@/styles/useThemedStyles';

interface EmptyStateProps {
  icon?: string;
  title: string;
  description?: string;
  actionText?: string;
  onAction?: () => void;
  style?: ViewStyle;
}

export function EmptyState({
  icon = '📭',
  title,
  description,
  actionText,
  onAction,
  style,
}: EmptyStateProps) {
  const styles = useStyles();
  return (
    <View style={[styles.container, style]}>
      <Text style={styles.icon}>{icon}</Text>
      <Text style={styles.title}>{title}</Text>
      {description && <Text style={styles.description}>{description}</Text>}
      {actionText && onAction && (
        <TouchableOpacity style={styles.button} onPress={onAction} activeOpacity={0.8}>
          <Text style={styles.buttonText}>{actionText}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const makeStyles = (c: SemanticColors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: 200,
      paddingHorizontal: spacing.xxl,
    },
    icon: {
      fontSize: 56,
      marginBottom: spacing.lg,
    },
    title: {
      fontSize: 20,
      fontWeight: '600',
      color: c.textPrimary,
      textAlign: 'center',
      marginBottom: spacing.sm,
    },
    description: {
      fontSize: 16,
      color: c.textSecondary,
      textAlign: 'center',
      lineHeight: 24,
    },
    button: {
      marginTop: spacing.xl,
      backgroundColor: c.brand,
      paddingHorizontal: spacing.xxl,
      paddingVertical: spacing.lg,
      borderRadius: radius.pill,
    },
    buttonText: {
      fontSize: 16,
      color: c.textInverse,
      fontWeight: '600',
    },
  });

const useStyles = createThemedStyles(makeStyles);
