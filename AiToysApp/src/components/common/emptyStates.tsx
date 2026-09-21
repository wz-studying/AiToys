/**
 * 业务空状态预设
 *
 * 统一文案，按场景提供配置式 API。
 *
 * 用法：
 *   <EmptyState.Habit onAction={() => router.push('/habit/create')} />
 *   <EmptyState.Chat onAction={() => router.push('/chat')} />
 *   <EmptyState.Medal onAction={() => router.push('/habit')} />
 *   <EmptyState.Checkin />
 *   <EmptyState.Search onAction={resetFilters} />
 *   <EmptyState onAction={...} />  // 通用
 */

import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { EmptyState as BaseEmptyState } from './emptyStateV2';
import { palette, spacing, fontSize, fontWeight, radius, shadow } from '@/styles/designTokens';

// ============ 习惯列表空状态 ============
interface HabitProps {
  onAction?: () => void;
  style?: ViewStyle;
}
export function HabitEmpty({ onAction, style }: HabitProps) {
  return (
    <BaseEmptyState
      icon="🧸"
      title="还没有习惯计划"
      description="小智还不知道孩子喜欢什么，快来给他定个第一个小目标吧！"
      actionText="🎯 去设定习惯"
      onAction={onAction}
      style={style}
    />
  );
}

// ============ 对话列表空状态 ============
interface ChatProps {
  onAction?: () => void;
  style?: ViewStyle;
}
export function ChatEmpty({ onAction, style }: ChatProps) {
  return (
    <BaseEmptyState
      icon="🌱"
      title="还没有对话记录"
      description="孩子今天还在和小智交朋友，多聊聊天吧！"
      actionText="💬 去和小智聊天"
      onAction={onAction}
      style={style}
    />
  );
}

// ============ 勋章墙空状态 ============
interface MedalProps {
  onAction?: () => void;
  style?: ViewStyle;
}
export function MedalEmpty({ onAction, style }: MedalProps) {
  return (
    <BaseEmptyState
      icon="⭐"
      title="还没有获得勋章"
      description="完成第一个习惯，就会获得第一枚勋章哦！"
      actionText="📋 查看习惯"
      onAction={onAction}
      style={style}
    />
  );
}

// ============ 打卡记录空状态 ============
interface CheckinProps {
  style?: ViewStyle;
}
export function CheckinEmpty({ style }: CheckinProps) {
  return (
    <BaseEmptyState
      icon="📅"
      title="还没有打卡记录"
      description="开始打卡后，记录会显示在这里"
      style={style}
    />
  );
}

// ============ 搜索/筛选空状态 ============
interface SearchProps {
  onAction?: () => void;
  actionText?: string;
  style?: ViewStyle;
}
export function SearchEmpty({ onAction, actionText = '🔄 重置筛选', style }: SearchProps) {
  return (
    <BaseEmptyState
      icon="🔍"
      title="没有找到匹配的习惯"
      description="试试调整筛选条件"
      actionText={actionText}
      onAction={onAction}
      style={style}
    />
  );
}

// ============ 通用错误重试空状态（封装）============
interface RetryProps {
  onAction?: () => void;
  actionText?: string;
  style?: ViewStyle;
}
export function RetryEmpty({ onAction, actionText = '🔄 重新加载', style }: RetryProps) {
  return (
    <View style={[styles.center, style]}>
      <Text style={styles.bigEmoji}>😢</Text>
      <Text style={styles.bigTitle}>加载失败了</Text>
      <Text style={styles.bigDesc}>再试一次看看？</Text>
      {onAction ? (
        <RetryButton text={actionText} onPress={onAction} />
      ) : null}
    </View>
  );
}

function RetryButton({ text, onPress }: { text: string; onPress: () => void }) {
  const { TouchableOpacity } = require('react-native');
  return (
    <TouchableOpacity style={styles.retryBtn} onPress={onPress} activeOpacity={0.7}>
      <Text style={styles.retryText}>{text}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xxxl,
  },
  bigEmoji: { fontSize: 64, marginBottom: spacing.md },
  bigTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: palette.text.primary,
    marginBottom: spacing.xs,
  },
  bigDesc: {
    fontSize: fontSize.md,
    color: palette.text.secondary,
    marginBottom: spacing.lg,
  },
  retryBtn: {
    backgroundColor: palette.primary,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    ...shadow.brand,
  },
  retryText: {
    color: palette.text.inverse,
    fontWeight: fontWeight.semibold,
    fontSize: fontSize.md,
  },
});

// 重新导出基础组件
export { EmptyState as BaseEmptyState } from './emptyStateV2';
