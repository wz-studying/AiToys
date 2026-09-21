/**
 * 状态徽章组件
 * 用于显示成功/警告/错误等状态
 */

import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';

type BadgeType = 'success' | 'warning' | 'danger' | 'info' | 'default';

interface StatusBadgeProps {
  type: BadgeType;
  text: string;
  icon?: string;
  style?: ViewStyle;
}

const badgeStyles: Record<BadgeType, { bg: string; text: string }> = {
  success: { bg: '#F6FFED', text: '#52C41A' },
  warning: { bg: '#FFFBE6', text: '#FAAD14' },
  danger: { bg: '#FFF1F0', text: '#FF4D4F' },
  info: { bg: '#E6F7FF', text: '#4A90D9' },
  default: { bg: '#F5F5F5', text: '#999999' },
};

export function StatusBadge({ type, text, icon, style }: StatusBadgeProps) {
  const colors = badgeStyles[type];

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
