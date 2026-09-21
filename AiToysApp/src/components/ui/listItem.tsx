/**
 * 统一列表项
 *  - 左图标 / 标题 / 副标题 / 右侧 value / 箭头
 *  - 内置分割线 / 点击反馈
 */

import React from 'react';
import {
  TouchableOpacity,
  View,
  Text,
  StyleSheet,
  StyleProp,
  ViewStyle,
} from 'react-native';
import {
  palette,
  radius,
  spacing,
  fontSize,
  fontWeight,
} from '@/styles/designTokens';

interface Props {
  icon?: React.ReactNode;
  title: string;
  subtitle?: string;
  rightText?: string;
  showArrow?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  variant?: 'plain' | 'card'; // card = 卡片背景
  destructive?: boolean;
}

export function ListItem({
  icon,
  title,
  subtitle,
  rightText,
  showArrow = true,
  onPress,
  style,
  variant = 'card',
  destructive,
}: Props) {
  const Container: any = onPress ? TouchableOpacity : View;
  return (
    <Container
      style={[
        styles.row,
        variant === 'card' && styles.rowCard,
        style,
      ]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      {icon ? <View style={styles.icon}>{icon}</View> : null}
      <View style={styles.center}>
        <Text
          style={[
            styles.title,
            destructive && { color: palette.danger },
          ]}
          numberOfLines={1}
        >
          {title}
        </Text>
        {subtitle ? (
          <Text style={styles.subtitle} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {rightText ? (
        <Text style={styles.right}>{rightText}</Text>
      ) : null}
      {showArrow && onPress ? (
        <Text style={styles.arrow}>›</Text>
      ) : null}
    </Container>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.md,
    minHeight: 52,
  },
  rowCard: {
    backgroundColor: palette.bg.card,
  },
  icon: {
    width: 36,
    height: 36,
    borderRadius: radius.button,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  center: { flex: 1, minWidth: 0 },
  title: {
    fontSize: fontSize.base,
    color: palette.text.primary,
    fontWeight: fontWeight.medium,
  },
  subtitle: {
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
    marginTop: 2,
  },
  right: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
    marginRight: spacing.xs,
  },
  arrow: {
    fontSize: 20,
    color: palette.text.tertiary,
  },
});
