/**
 * ScenarioEmpty — 增强版场景化空状态
 *
 * 与老 EmptyState 并存，不破坏现有调用。
 * 提供：
 *   - 大号圆形背景插画区（emoji 居中显示）
 *   - 主标题 + 描述文案
 *   - 主按钮（走 designTokens）
 *   - 可选副按钮（链接式）
 *
 * 用法：
 *   <ScenarioEmpty
 *     icon="🧸"
 *     title="还没有绑定设备"
 *     description="扫描包装盒上的二维码，绑定你的AI玩具吧"
 *     actionText="立即绑定"
 *     onAction={() => router.push('/devices/bind')}
 *   />
 */

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ViewStyle,
  StyleProp,
  Pressable,
} from 'react-native';
import {
  palette,
  radius,
  spacing,
  fontSize,
  fontWeight,
  shadow,
} from '@/styles/designTokens';
import { Button } from '@/components/ui';

interface Props {
  /** 主插画 emoji */
  icon: string;
  /** 插画背景颜色（默认温暖橙 brand） */
  iconBg?: string;
  /** 标题 */
  title: string;
  /** 描述 */
  description?: string;
  /** 主按钮文案 */
  actionText?: string;
  /** 主按钮点击 */
  onAction?: () => void;
  /** 副按钮文案（链接式） */
  secondaryText?: string;
  /** 副按钮点击 */
  onSecondary?: () => void;
  /** 容器样式 */
  style?: StyleProp<ViewStyle>;
}

export function ScenarioEmpty({
  icon,
  iconBg = palette.brand,
  title,
  description,
  actionText,
  onAction,
  secondaryText,
  onSecondary,
  style,
}: Props) {
  return (
    <View style={[styles.container, style]}>
      <View style={[styles.iconCircle, { backgroundColor: iconBg + '20' }]}>
        <View style={[styles.iconInner, { backgroundColor: iconBg + '35' }]}>
          <Text style={styles.iconEmoji}>{icon}</Text>
        </View>
      </View>

      <Text style={styles.title}>{title}</Text>
      {description ? (
        <Text style={styles.description}>{description}</Text>
      ) : null}

      {actionText && onAction ? (
        <Button
          title={actionText}
          variant="primary"
          size="md"
          onPress={onAction}
          style={styles.actionBtn}
        />
      ) : null}

      {secondaryText && onSecondary ? (
        <Pressable onPress={onSecondary} hitSlop={10}>
          <Text style={styles.secondary}>{secondaryText}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/**
 * 6 个场景的预设文案（直接 import 使用）
 */
export const EMPTY_SCENARIOS = {
  device: {
    icon: '🧸',
    iconBg: palette.brand,
    title: '还没有绑定设备',
    description: '扫描包装盒上的二维码，绑定你的AI玩具吧',
    actionText: '立即绑定',
  },
  chat: {
    icon: '💬',
    iconBg: palette.primary,
    title: '还没有对话记录',
    description: '当孩子和AI玩具聊天后，对话会在这里显示',
  },
  emotion: {
    icon: '📖',
    iconBg: palette.brand,
    title: '还没有情绪记录',
    description: '今晚陪孩子一起记录今天的情绪吧',
    actionText: '记录情绪',
  },
  habit: {
    icon: '📋',
    iconBg: palette.success,
    title: '本月还没有打卡记录',
    description: '设置习惯任务后，每天完成打卡',
    actionText: '去添加任务',
  },
  weeklyReport: {
    icon: '📊',
    iconBg: palette.primary,
    title: '本周还没有数据',
    description: '陪伴孩子多互动，下周再来看看周报吧',
  },
  medals: {
    icon: '🏅',
    iconBg: palette.warning,
    title: '还没有解锁勋章',
    description: '完成打卡任务，收集更多勋章吧！',
    actionText: '去打卡',
  },
} as const;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.huge,
  },
  iconCircle: {
    width: 140,
    height: 140,
    borderRadius: 70,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  iconInner: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.light,
  },
  iconEmoji: {
    fontSize: 52,
  },
  title: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
    textAlign: 'center',
    marginBottom: spacing.xs,
  },
  description: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: spacing.lg,
    maxWidth: 280,
  },
  actionBtn: {
    minWidth: 160,
  },
  secondary: {
    marginTop: spacing.md,
    fontSize: fontSize.sm,
    color: palette.primary,
    fontWeight: fontWeight.medium,
  },
});