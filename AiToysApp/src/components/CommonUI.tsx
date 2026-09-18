/**
 * 全局通用组件库
 * - CelebrationModal: 习惯完成庆祝弹窗
 * - Skeleton: 骨架屏加载状态
 * - EmptyState: 空状态展示
 * - NetworkError: 网络错误状态
 */

import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Animated,
  Easing,
  Platform,
} from 'react-native';
import { palette, radius, spacing } from '@/styles/designTokens';

// 兼容旧字段名映射
const colors = {
  ...palette,
  primary: palette.primary,
  text: palette.text.primary,
  textSecondary: palette.text.secondary,
  textLight: palette.text.tertiary,
  cardBg: palette.bg.card,
  border: palette.border.default,
  shadow: '#0F172A',
};

// ===== 庆祝弹窗 =====

interface CelebrationModalProps {
  visible: boolean;
  habitName: string;
  childName: string;
  onClose: () => void;
}

export function CelebrationModal({ visible, habitName, childName, onClose }: CelebrationModalProps) {
  const confettiAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.3)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      // 重置动画
      confettiAnim.setValue(0);
      scaleAnim.setValue(0.3);
      opacityAnim.setValue(0);

      // 弹窗入场动画
      Animated.parallel([
        Animated.timing(scaleAnim, {
          toValue: 1,
          duration: 400,
          easing: Easing.elastic(1.2),
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: Platform.OS !== 'web',
        }),
      ]).start();

      // 彩纸屑动画
      Animated.loop(
        Animated.timing(confettiAnim, {
          toValue: 1,
          duration: 2000,
          easing: Easing.linear,
          useNativeDriver: Platform.OS !== 'web',
        })
      ).start();

      // 1.5秒后自动关闭
      const timer = setTimeout(() => {
        onClose();
      }, 1500);

      return () => clearTimeout(timer);
    } else {
      confettiAnim.stopAnimation();
    }
  }, [visible, confettiAnim, scaleAnim, opacityAnim, onClose]);

  if (!visible) return null;

  // 彩纸屑配置
  const confettiPieces = ['🎉', '✨', '🌟', '💫', '⭐', '🎊', '💖', '🌈'];
  const confettiItems = Array.from({ length: 12 }).map((_, i) => ({
    emoji: confettiPieces[i % confettiPieces.length],
    left: `${(i * 8.33) % 100}%`,
    delay: i * 100,
  }));

  const rotate = confettiAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const translateY = confettiAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-20, 40],
  });

  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.celebrationOverlay}>
          <Animated.View
            style={[
              styles.celebrationContent,
              {
                opacity: opacityAnim,
                transform: [{ scale: scaleAnim }],
              },
            ]}
          >
            {/* 彩纸屑背景 */}
            {confettiItems.map((item, index) => (
              <Animated.Text
                key={index}
                style={[
                  styles.confettiPiece,
                  {
                    left: item.left,
                    top: -20,
                    transform: [{ rotate }, { translateY }],
                  } as any,
                ]}
              >
                {item.emoji}
              </Animated.Text>
            ))}

            {/* 内容 */}
            <Text style={styles.celebrationTitle}>太棒了！</Text>
            <Text style={styles.celebrationHabit}>{habitName}</Text>
            <Text style={styles.celebrationSubtitle}>
              {childName}已经完成了{habitName}！
            </Text>
            <Text style={styles.celebrationHint}>点击任意处关闭</Text>
          </Animated.View>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

// ===== 骨架屏 =====

interface SkeletonProps {
  width?: number | string;
  height?: number;
  borderRadius?: number;
  style?: object;
}

export function Skeleton({ width = '100%', height = 20, borderRadius = 8, style }: SkeletonProps) {
  const shimmerAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(shimmerAnim, {
          toValue: 1,
          duration: 1200,
          easing: Easing.ease,
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(shimmerAnim, {
          toValue: 0,
          duration: 1200,
          easing: Easing.ease,
          useNativeDriver: Platform.OS !== 'web',
        }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [shimmerAnim]);

  const opacity = shimmerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 0.7],
  });

  return (
    <Animated.View
      style={[
        styles.skeleton,
        {
          width,
          height,
          borderRadius,
          opacity,
        },
        style,
      ]}
    />
  );
}

// 骨架屏卡片
export function SkeletonCard() {
  return (
    <View style={styles.skeletonCard}>
      <View style={styles.skeletonHeader}>
        <Skeleton width={120} height={24} />
      </View>
      <View style={styles.skeletonBody}>
        <Skeleton width={60} height={60} borderRadius={30} />
        <View style={styles.skeletonTextGroup}>
          <Skeleton width="60%" height={16} style={{ marginBottom: 8 }} />
          <Skeleton width="40%" height={14} />
        </View>
      </View>
      <View style={styles.skeletonBody}>
        <Skeleton width={60} height={60} borderRadius={30} />
        <View style={styles.skeletonTextGroup}>
          <Skeleton width="55%" height={16} style={{ marginBottom: 8 }} />
          <Skeleton width="35%" height={14} />
        </View>
      </View>
    </View>
  );
}

// ===== 空状态 =====

type EmptyStateType = 'habits' | 'dialogs' | 'medals' | 'default';

interface EmptyStateProps {
  type?: EmptyStateType;
  title?: string;
  description?: string;
  actionText?: string;
  onAction?: () => void;
}

const EMPTY_STATE_CONFIG: Record<EmptyStateType, { emoji: string; title: string; desc: string }> = {
  habits: {
    emoji: '🧸',
    title: '习惯列表空状态',
    desc: '小智还不知道小明喜欢什么，快来给他定个第一个小目标吧！',
  },
  dialogs: {
    emoji: '🌱',
    title: '对话列表空状态',
    desc: '小明今天还在和小智交朋友，多聊聊天吧！',
  },
  medals: {
    emoji: '🌟',
    title: '勋章空状态',
    desc: '完成第一个习惯，就会获得第一枚勋章哦！',
  },
  default: {
    emoji: '📭',
    title: '暂无内容',
    desc: '这里空空如也，快去添加些内容吧！',
  },
};

export function EmptyState({
  type = 'default',
  title,
  description,
  actionText,
  onAction,
}: EmptyStateProps) {
  const config = EMPTY_STATE_CONFIG[type];

  return (
    <View style={styles.emptyState}>
      <Text style={styles.emptyStateEmoji}>{config.emoji}</Text>
      <Text style={styles.emptyStateTitle}>{title || config.title}</Text>
      <Text style={styles.emptyStateDesc}>{description || config.desc}</Text>
      {actionText && onAction && (
        <TouchableOpacity style={styles.emptyStateBtn} onPress={onAction} activeOpacity={0.8}>
          <Text style={styles.emptyStateBtnText}>{actionText}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

// ===== 网络错误 =====

interface NetworkErrorProps {
  message?: string;
  onRetry?: () => void;
}

export function NetworkError({ message, onRetry }: NetworkErrorProps) {
  return (
    <View style={styles.networkError}>
      <Text style={styles.networkErrorEmoji}>🔌</Text>
      <Text style={styles.networkErrorTitle}>小智好像走丢了</Text>
      <Text style={styles.networkErrorDesc}>
        {message || '网络连接出了问题，重新连接一下？'}
      </Text>
      {onRetry && (
        <TouchableOpacity style={styles.networkErrorBtn} onPress={onRetry} activeOpacity={0.8}>
          <Text style={styles.networkErrorBtnText}>重新连接</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

// ===== 样式 =====

const styles = StyleSheet.create({
  // ===== 庆祝弹窗 =====
  celebrationOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  } as const,
  celebrationContent: {
    width: 280,
    backgroundColor: '#FFFFFF',
    borderRadius: radius.largeCard,
    padding: spacing.xxl,
    alignItems: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  confettiPiece: {
    position: 'absolute',
    fontSize: 24,
  },
  celebrationTitle: {
    fontSize: 36,
    fontWeight: '800',
    color: colors.primary,
    marginBottom: spacing.sm,
  },
  celebrationHabit: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.text,
    marginBottom: spacing.sm,
  },
  celebrationSubtitle: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  celebrationHint: {
    fontSize: 12,
    color: colors.textLight,
    marginTop: spacing.xxl,
  },

  // ===== 骨架屏 =====
  skeleton: {
    backgroundColor: colors.border,
  },
  skeletonCard: {
    backgroundColor: colors.cardBg,
    borderRadius: radius.small,
    padding: spacing.lg,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  skeletonHeader: {
    marginBottom: spacing.lg,
  },
  skeletonBody: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  skeletonTextGroup: {
    flex: 1,
    marginLeft: spacing.lg,
  },

  // ===== 空状态 =====
  emptyState: {
    alignItems: 'center',
    paddingVertical: spacing.xxxl,
    paddingHorizontal: spacing.lg,
  },
  emptyStateEmoji: {
    fontSize: 64,
    marginBottom: spacing.lg,
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.text,
    marginBottom: spacing.sm,
  },
  emptyStateDesc: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: spacing.lg,
  },
  emptyStateBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.xxl,
    paddingVertical: spacing.lg,
    borderRadius: radius.pill,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  emptyStateBtnText: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '600',
  },

  // ===== 网络错误 =====
  networkError: {
    alignItems: 'center',
    paddingVertical: spacing.xxxl,
    paddingHorizontal: spacing.lg,
  },
  networkErrorEmoji: {
    fontSize: 64,
    marginBottom: spacing.lg,
  },
  networkErrorTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.text,
    marginBottom: spacing.sm,
  },
  networkErrorDesc: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: spacing.lg,
  },
  networkErrorBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.xxl,
    paddingVertical: spacing.lg,
    borderRadius: radius.pill,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  networkErrorBtnText: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '600',
  },
});
