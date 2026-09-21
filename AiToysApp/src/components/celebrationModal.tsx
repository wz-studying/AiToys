/**
 * CelebrationModal
 *
 * 打卡完成庆祝弹窗
 * - 展示完成的动作 + 获得积分
 * - 大号 emoji + 温情文案 + 小智点评
 * - 自动消失（3秒）或手动关闭
 *
 * @example
 * <CelebrationModal
 *   visible={show}
 *   habitName="刷牙清洁"
 *   points={+10}
 *   aiComment="今天比昨天早了5分钟，太厉害了！"
 *   onClose={() => setShow(false)}
 * />
 */

import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Easing,
  Platform,
} from 'react-native';
import { palette, radius, spacing, fontSize } from '@/styles/designTokens';

interface Props {
  /** 控制显示 */
  visible: boolean;
  /** 完成的习惯名称 */
  habitName: string;
  /** 获得积分（正数） */
  points?: number;
  /** 小智点评文案 */
  aiComment?: string;
  /** 关闭回调 */
  onClose: () => void;
  /** 自动关闭时间 ms（默认 3000） */
  autoCloseMs?: number;
}

// 小智点评文案池（随机选一条）
const AI_COMMENTS = [
  '今天比昨天早了5分钟，太厉害了！',
  '起床速度像小火箭！',
  '自己穿衣服，真是大哥哥了！',
  '早上精神这么好，今天一定很棒！',
  '动作干净利落，给小明点赞！',
  '坚持就是胜利，小明真棒！',
  '完成得又快又好，继续保持哦～',
  '小智为你骄傲！',
];

export function CelebrationModal({
  visible,
  habitName,
  points = 10,
  aiComment,
  onClose,
  autoCloseMs = 3000,
}: Props) {
  const scaleAnim = useRef(new Animated.Value(0.3)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const sparkleAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      // 重置
      scaleAnim.setValue(0.3);
      opacityAnim.setValue(0);
      rotateAnim.setValue(0);
      sparkleAnim.setValue(0);

      // 入场动画
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 6,
          tension: 80,
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(rotateAnim, {
          toValue: 1,
          duration: 600,
          easing: Easing.out(Easing.back(1.5)),
          useNativeDriver: Platform.OS !== 'web',
        }),
      ]).start();

      // 闪烁动画
      Animated.loop(
        Animated.sequence([
          Animated.timing(sparkleAnim, {
            toValue: 1,
            duration: 400,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: Platform.OS !== 'web',
          }),
          Animated.timing(sparkleAnim, {
            toValue: 0,
            duration: 400,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: Platform.OS !== 'web',
          }),
        ])
      ).start();

      // 自动关闭
      const timer = setTimeout(() => {
        handleClose();
      }, autoCloseMs);

      return () => clearTimeout(timer);
    } else {
      sparkleAnim.stopAnimation();
    }
  }, [visible, autoCloseMs, scaleAnim, opacityAnim, rotateAnim, sparkleAnim]);

  const handleClose = () => {
    Animated.parallel([
      Animated.timing(scaleAnim, {
        toValue: 0.8,
        duration: 150,
        useNativeDriver: Platform.OS !== 'web',
      }),
      Animated.timing(opacityAnim, {
        toValue: 0,
        duration: 150,
        useNativeDriver: Platform.OS !== 'web',
      }),
    ]).start(() => {
      onClose();
    });
  };

  const finalComment =
    aiComment ?? AI_COMMENTS[Math.floor(Math.random() * AI_COMMENTS.length)];

  const rotate = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['-15deg', '0deg'],
  });

  const sparkleScale = sparkleAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.8, 1.2],
  });

  if (!visible) return null;

  return (
    <Modal
      transparent
      visible={visible}
      animationType="none"
      onRequestClose={handleClose}
    >
      <TouchableOpacity
        style={styles.overlay}
        activeOpacity={1}
        onPress={handleClose}
      >
        <Animated.View
          style={[
            styles.modal,
            {
              opacity: opacityAnim,
              transform: [
                { scale: scaleAnim },
                { rotate },
              ],
            },
          ]}
        >
          {/* 顶部装饰：星星 + 奖杯 */}
          <Animated.View
            style={[styles.sparkleRow, { transform: [{ scale: sparkleScale }] }]}
          >
            <Text style={styles.sparkle}>✨</Text>
            <Text style={styles.trophy}>🏆</Text>
            <Text style={styles.sparkle}>✨</Text>
          </Animated.View>

          {/* 标题 */}
          <Text style={styles.title}>完成啦！</Text>
          <Text style={styles.subtitle}>
            {habitName} · 小明太棒了
          </Text>

          {/* 积分 */}
          <View style={styles.pointsRow}>
            <Text style={styles.pointsPlus}>+{points}</Text>
            <Text style={styles.pointsLabel}>积分</Text>
          </View>

          {/* 小智点评 */}
          <View style={styles.aiCommentBox}>
            <View style={styles.aiCommentHeader}>
              <Text style={styles.aiAvatar}>🤖</Text>
              <Text style={styles.aiLabel}>小智说：</Text>
            </View>
            <Text style={styles.aiComment}>"{finalComment}"</Text>
          </View>

          {/* 关闭提示 */}
          <Text style={styles.hint}>点击任意处关闭</Text>
        </Animated.View>
      </TouchableOpacity>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modal: {
    backgroundColor: '#FFFFFF',
    borderRadius: radius.largeCard,
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    width: '80%',
    maxWidth: 320,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 10,
  },
  sparkleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
    gap: spacing.sm,
  },
  sparkle: {
    fontSize: 24,
  },
  trophy: {
    fontSize: 56,
  },
  title: {
    fontSize: fontSize.xxl,
    fontWeight: '800',
    color: palette.brand,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: fontSize.md,
    color: palette.text.secondary,
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  pointsRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    backgroundColor: palette.successLight,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    marginBottom: spacing.md,
    gap: 4,
  },
  pointsPlus: {
    fontSize: 28,
    fontWeight: '800',
    color: palette.success,
  },
  pointsLabel: {
    fontSize: fontSize.md,
    fontWeight: '600',
    color: palette.success,
  },
  aiCommentBox: {
    backgroundColor: palette.brandLight,
    borderRadius: radius.card,
    padding: spacing.md,
    width: '100%',
    marginBottom: spacing.md,
    borderLeftWidth: 3,
    borderLeftColor: palette.brand,
  },
  aiCommentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  aiAvatar: {
    fontSize: 16,
    marginRight: 6,
  },
  aiLabel: {
    fontSize: fontSize.sm,
    fontWeight: '600',
    color: palette.brand,
  },
  aiComment: {
    fontSize: fontSize.sm,
    color: palette.brandDark,
    lineHeight: 22,
    fontStyle: 'italic',
  },
  hint: {
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
    marginTop: spacing.xs,
  },
});
