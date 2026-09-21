/**
 * 统一错误状态组件
 *
 * 提供温暖的文案 + 重试按钮，替代技术性错误堆栈。
 * 支持两种场景：网络错误（offline）/ 数据加载失败（error）。
 */

import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { palette, spacing, fontSize, fontWeight, radius, shadow } from '@/styles/designTokens';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';

export type ErrorType = 'network' | 'loadFailed' | 'empty' | 'unknown';

interface ErrorStateProps {
  type?: ErrorType;
  title?: string;
  description?: string;
  onRetry?: () => void;
  retryText?: string;
  style?: ViewStyle;
}

const DEFAULT_COPY: Record<ErrorType, { icon: string; title: string; desc: string }> = {
  network: {
    icon: '📡',
    title: '小智好像走丢了',
    desc: '网络好像断开了，重新连接一下吧？',
  },
  loadFailed: {
    icon: '😢',
    title: '加载失败了',
    desc: '再试一次看看？',
  },
  empty: {
    icon: '📭',
    title: '暂无数据',
    desc: '',
  },
  unknown: {
    icon: '⚠️',
    title: '出错了',
    desc: '稍后再试一次',
  },
};

export function ErrorState({
  type = 'loadFailed',
  title,
  description,
  onRetry,
  retryText = '重新加载',
  style,
}: ErrorStateProps) {
  const { isOnline } = useNetworkStatus();

  // 自动判断：若 isOnline=false，强制用 network 类型
  const effectiveType: ErrorType = !isOnline ? 'network' : type;
  const copy = DEFAULT_COPY[effectiveType];

  const finalTitle = title || copy.title;
  const finalDesc = description || copy.desc;

  return (
    <View style={[styles.container, style]}>
      <View style={styles.iconWrap}>
        <Text style={styles.icon}>{copy.icon}</Text>
      </View>
      <Text style={styles.title}>{finalTitle}</Text>
      {finalDesc ? <Text style={styles.desc}>{finalDesc}</Text> : null}
      {onRetry ? (
        <RetryButton text={retryText} onPress={onRetry} />
      ) : null}
    </View>
  );
}

function RetryButton({ text, onPress }: { text: string; onPress: () => void }) {
  const { TouchableOpacity } = require('react-native');
  return (
    <TouchableOpacity
      style={styles.retryBtn}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <Text style={styles.retryIcon}>🔄</Text>
      <Text style={styles.retryText}>{text}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xxxl,
  },
  iconWrap: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: palette.bg.subtle,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  icon: {
    fontSize: 48,
  },
  title: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: palette.text.primary,
    textAlign: 'center',
    marginBottom: spacing.xs,
  },
  desc: {
    fontSize: fontSize.md,
    color: palette.text.secondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: spacing.lg,
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.primary,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    marginTop: spacing.sm,
    ...shadow.brand,
  },
  retryIcon: {
    fontSize: 16,
    marginRight: 6,
  },
  retryText: {
    fontSize: fontSize.md,
    color: palette.text.inverse,
    fontWeight: fontWeight.semibold,
  },
});

export default ErrorState;
