/**
 * 状态徽章组件
 * 用于显示成功/警告/错误等状态
 */

import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';

import { type SemanticColors } from '@/styles/semanticTokens';
import { useSemanticColors } from '@/styles/useThemedStyles';
type BadgeType = 'success' | 'warning' | 'danger' | 'info' | 'default';

interface StatusBadgeProps {
  type: BadgeType;
  text: string;
  icon?: string;
  style?: ViewStyle;
}

function badgeColors(c: SemanticColors): Record<BadgeType, { bg: string; text: string }> {
  return {
    success: { bg: c.successTint, text: c.success },
    warning: { bg: c.warningTint, text: c.warning },
    danger: { bg: c.dangerTint, text: c.danger },
    info: { bg: c.infoTint, text: c.info },
    default: { bg: c.cardAlt, text: c.textTertiary },
  };
}

export function StatusBadge({ type, text, icon, style }: StatusBadgeProps) {
  const c = useSemanticColors();
  const colors = badgeColors(c)[type];

  return (
    <View style={[styles.badge, { backgroundColor: colors.bg }, style]}>
      {icon && <Text style={styles.icon}>{icon}</Text>}
      <Text style={[styles.text, { color: colors.text }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  icon: {
    fontSize: 12,
    marginRight: 4,
  },
  text: {
    fontSize: 12,
    fontWeight: '500',
  },
});
