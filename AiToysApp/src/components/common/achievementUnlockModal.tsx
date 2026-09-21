/**
 * @ts-nocheck
 * 勋章解锁庆祝弹窗
 *
 * 视觉：
 *  - 全屏 Modal 浅色遮罩
 *  - 顶部持续飘落五彩纸屑
 *  - 中间：大号勋章 + 圆形背景 + 🎉
 *  - 标题 + 勋章名 + 描述
 *  - "太棒了！" 按钮 → 关闭 + 调 markViewed
 *
 * 用法：
 *   <AchievementUnlockModal
 *     achievement={current}
 *     onClose={() => setCurrent(null)}
 *   />
 */

import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Pressable,
  Dimensions,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withRepeat,
  withDelay,
  Easing,
} from 'react-native-reanimated';
import {
  palette,
  radius,
  spacing,
  fontSize,
  fontWeight,
  shadow,
} from '@/styles/designTokens';
import { Button } from '@/components/ui';
import { achievementApi } from '@/api/achievementApi';
import {
  Achievement,
  CATEGORY_THEME,
} from '@/types/achievement';
import { BTN, MSG } from '@/constants/messages';

const { width: SCREEN_W } = Dimensions.get('window');

const CONFETTI_POOL = ['🎉', '🎊', '⭐', '🌟', '✨', '💫', '🎈', '🌈', '🎀', '💖'];

interface ConfettiSpec {
  id: number;
  emoji: string;
  x: number;
  delay: number;
  duration: number;
  size: number;
  swing: number;
}

function generateConfetti(count = 24): ConfettiSpec[] {
  return Array.from({ length: count }).map((_, i) => ({
    id: i,
    emoji: CONFETTI_POOL[Math.floor(Math.random() * CONFETTI_POOL.length)],
    x: Math.random() * SCREEN_W,
    delay: Math.random() * 1500,
    duration: 2400 + Math.random() * 1200,
    size: 14 + Math.random() * 14,
    swing: 30 + Math.random() * 50,
  }));
}

interface Props {
  achievement: Achievement | null;
  onClose: () => void;
}

export function AchievementUnlockModal({ achievement, onClose }: Props) {
  const [confetti] = useState(() => generateConfetti(24));

  // 入场动画
  const cardScale = useSharedValue(0);
  const cardOpacity = useSharedValue(0);
  const medalScale = useSharedValue(0);
  const titleY = useSharedValue(20);
  const titleOpacity = useSharedValue(0);

  // 勋章持续呼吸
  const breathe = useSharedValue(1);

  useEffect(() => {
    if (!achievement) {
      // 复位
      cardScale.value = 0;
      cardOpacity.value = 0;
      medalScale.value = 0;
      titleY.value = 20;
      titleOpacity.value = 0;
      breathe.value = 1;
      return;
    }

    cardOpacity.value = withTiming(1, { duration: 200 });
    cardScale.value = withSpring(1, { damping: 8, stiffness: 100 });

    medalScale.value = withDelay(
      150,
      withSpring(1, { damping: 5, stiffness: 110 }),
    );

    titleOpacity.value = withDelay(300, withTiming(1, { duration: 250 }));
    titleY.value = withDelay(300, withSpring(0, { damping: 8, stiffness: 120 }));

    // 勋章呼吸（loop）
    breathe.value = withDelay(
      500,
      withRepeat(
        withTiming(1.08, {
          duration: 900,
          easing: Easing.inOut(Easing.cubic),
        }),
        -1,
        true,
      ),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [achievement]);

  const cardStyle = useAnimatedStyle(() => ({
    opacity: cardOpacity.value,
    transform: [{ scale: cardScale.value }],
  }));

  const medalStyle = useAnimatedStyle(() => ({
    transform: [{ scale: medalScale.value * breathe.value }],
  }));

  const titleStyle = useAnimatedStyle(() => ({
    opacity: titleOpacity.value,
    transform: [{ translateY: titleY.value }],
  }));

  const handleClose = async () => {
    if (achievement?.userAchievementId !== undefined) {
      try {
        await achievementApi.markViewed(achievement.userAchievementId);
      } catch {
        // 静默失败，本地也会标记
      }
    }
    onClose();
  };

  if (!achievement) return null;

  const theme = CATEGORY_THEME[achievement.category];

  return (
    <Modal visible={!!achievement} transparent statusBarTranslucent animationType="none">
      <View style={styles.overlay}>
        {/* 持续飘落彩纸 */}
        {confetti.map(c => (
          <FallingConfetti key={c.id} spec={c} />
        ))}

        <Animated.View style={[styles.card, cardStyle]}>
          {/* 标题 */}
          <Animated.Text style={[styles.title, titleStyle]}>
            🎉 解锁新勋章！
          </Animated.Text>

          {/* 大勋章 */}
          <Animated.View
            style={[
              styles.medalOuter,
              { backgroundColor: theme.bg },
              medalStyle,
            ]}
          >
            <View style={[styles.medalInner, { backgroundColor: theme.accent }]}>
              <Text style={styles.medalIcon}>{achievement.icon}</Text>
            </View>
          </Animated.View>

          {/* 勋章名 */}
          <Text style={styles.medalName}>{achievement.name}</Text>

          {/* 分类标签 */}
          <View style={[styles.categoryTag, { backgroundColor: theme.bg }]}>
            <Text style={[styles.categoryText, { color: theme.accent }]}>
              {theme.icon} {theme.label}勋章
            </Text>
          </View>

          {/* 描述 */}
          <Text style={styles.description}>{achievement.description}</Text>

          {/* 按钮 */}
          <Button
            title={BTN.CollectMedal || '太棒了！'}
            onPress={handleClose}
            variant="primary"
            size="md"
            style={styles.confirmBtn}
          />
        </Animated.View>

        {/* 点击空白关闭 */}
        <Pressable style={StyleSheet.absoluteFill} onPress={handleClose} />
      </View>
    </Modal>
  );
}

/* ── 单个飘落彩纸 ───────────────────────────── */
function FallingConfetti({ spec }: { spec: ConfettiSpec }) {
  const y = useSharedValue(-50);
  const x = useSharedValue(0);
  const rotate = useSharedValue(0);
  const opacity = useSharedValue(0);

  useEffect(() => {
    y.value = withDelay(
      spec.delay,
      withTiming(800, { duration: spec.duration, easing: Easing.linear }),
    );
    rotate.value = withDelay(
      spec.delay,
      withTiming(360, { duration: spec.duration, easing: Easing.linear }),
    );
    x.value = withDelay(
      spec.delay,
      withRepeat(
        withTiming(spec.swing, {
          duration: 600,
          easing: Easing.inOut(Easing.sin),
        }),
        -1,
        true,
      ),
    );
    opacity.value = withDelay(
      spec.delay,
      withTiming(1, { duration: 200 }),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [
      { translateX: x.value - spec.swing / 2 },
      { translateY: y.value },
      { rotate: `${rotate.value}deg` },
    ] as any,
  })) as any;

  return (
    <Animated.Text
      style={[
        styles.confetti,
        { left: spec.x, fontSize: spec.size },
        style,
      ]}
    >
      {spec.emoji}
    </Animated.Text>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  confetti: {
    position: 'absolute',
    top: 0,
  },
  card: {
    width: '85%',
    maxWidth: 380,
    backgroundColor: palette.bg.card,
    borderRadius: radius.xl,
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    ...shadow.large,
  },
  title: {
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
    color: palette.text.primary,
    marginBottom: spacing.lg,
  },
  medalOuter: {
    width: 160,
    height: 160,
    borderRadius: 80,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  medalInner: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.medium,
  },
  medalIcon: {
    fontSize: 64,
  },
  medalName: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: palette.text.primary,
    marginTop: spacing.xs,
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  categoryTag: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.pill,
    marginBottom: spacing.md,
  },
  categoryText: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.medium,
  },
  description: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: spacing.lg,
    paddingHorizontal: spacing.sm,
  },
  confirmBtn: {
    minWidth: 160,
  },
});
