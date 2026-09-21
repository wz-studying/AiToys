/**
 * 勋章卡片（含 NEW 角标 + 呼吸光效）
 *
 * 用法：
 *   <MedalCard achievement={ach} onPress={...} />
 *
 * 行为：
 *  - isNew=true 时显示右上 NEW 角标（呼吸光效 + 缩放）
 *  - 整体 card 在 isNew=true 时有轻微外发光（shadow.heavy）
 *  - 圆形背景按 category 着色
 */

import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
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
import { Achievement, CATEGORY_THEME } from '@/types/achievement';

interface Props {
  achievement: Achievement;
  onPress?: () => void;
  /** 紧凑模式（用于小尺寸网格） */
  compact?: boolean;
}

export function MedalCard({ achievement, onPress, compact }: Props) {
  const theme = CATEGORY_THEME[achievement.category];
  const isNew = achievement.isNew;

  // 呼吸光效
  const glow = useSharedValue(0);

  useEffect(() => {
    if (!isNew) return;
    glow.value = withRepeat(
      withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.cubic) }),
      -1,
      true,
    );
  }, [isNew, glow]);

  const badgeStyle = useAnimatedStyle(() => ({
    opacity: 0.85 + glow.value * 0.15,
    transform: [{ scale: 0.95 + glow.value * 0.12 }],
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: 0.15 + glow.value * 0.25,
    transform: [{ scale: 1 + glow.value * 0.06 }],
  }));

  return (
    <Pressable onPress={onPress}>
      <View style={[styles.card, compact && styles.cardCompact]}>
        {/* NEW 光晕 */}
        {isNew && (
          <Animated.View
            style={[
              styles.glowRing,
              { backgroundColor: theme.accent },
              glowStyle,
            ]}
          />
        )}

        {/* 勋章圆形 */}
        <View
          style={[
            styles.medalCircle,
            compact && styles.medalCircleCompact,
            { backgroundColor: theme.bg },
          ]}
        >
          <View
            style={[
              styles.medalInner,
              compact && styles.medalInnerCompact,
              { backgroundColor: theme.accent },
            ]}
          >
            <Text style={[styles.icon, compact && styles.iconCompact]}>
              {achievement.icon}
            </Text>
          </View>
        </View>

        {/* 名称 */}
        <Text
          numberOfLines={1}
          style={[styles.name, compact && styles.nameCompact]}
        >
          {achievement.name}
        </Text>

        {/* NEW 角标 */}
        {isNew && (
          <Animated.View style={[styles.newBadge, badgeStyle]}>
            <Text style={styles.newText}>NEW</Text>
          </Animated.View>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    backgroundColor: palette.bg.card,
    borderRadius: radius.card,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    alignItems: 'center',
    position: 'relative',
    ...shadow.small,
  },
  cardCompact: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.xs,
  },
  glowRing: {
    position: 'absolute',
    top: -6,
    left: -6,
    right: -6,
    bottom: 24,
    borderRadius: radius.card,
  },
  medalCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  medalCircleCompact: {
    width: 56,
    height: 56,
    borderRadius: 28,
  },
  medalInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.medium,
  },
  medalInnerCompact: {
    width: 42,
    height: 42,
    borderRadius: 21,
  },
  icon: {
    fontSize: 32,
  },
  iconCompact: {
    fontSize: 22,
  },
  name: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
    color: palette.text.primary,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
  nameCompact: {
    fontSize: fontSize.xs,
  },
  newBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: palette.error,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    ...shadow.small,
  },
  newText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: fontWeight.bold,
    letterSpacing: 0.5,
  },
});
