/**
 * AnimatedProgressRing
 *
 * 带动画的进度环（打卡完成时触发）
 * - React Native Animated API 实现圆环填充动画
 * - 0 → target 数字滚动 + 圆弧从 0° 扩展到 target%
 * - 可独立使用，也可配合 CelebrationModal 使用
 *
 * @example
 * <AnimatedProgressRing percent={75} size={160} animated={true} />
 */

import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Easing, Platform } from 'react-native';
import { palette } from '@/styles/designTokens';

interface Props {
  /** 当前百分比 0~100 */
  percent: number;
  /** 圆环尺寸（默认 140） */
  size?: number;
  /** 是否播放动画（默认 false，静默更新不触发动画） */
  animated?: boolean;
  /** 动画时长 ms（默认 800） */
  duration?: number;
  /** 圆弧颜色（默认 brand） */
  activeColor?: string;
  /** 轨道颜色 */
  trackColor?: string;
  /** 圆弧粗细（默认 12） */
  strokeWidth?: number;
  /** 自定义内容（放在圆环中央） */
  children?: React.ReactNode;
}

export function AnimatedProgressRing({
  percent,
  size = 140,
  animated = false,
  duration = 800,
  activeColor = palette.brand,
  trackColor = palette.bg.subtle,
  strokeWidth = 12,
  children,
}: Props) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const segments = 24;
  const dotSize = Math.max(6, strokeWidth - 4);
  const radiusPx = (size - dotSize * 2) / 2;

  // 数字动画
  const numberAnim = useRef(new Animated.Value(0)).current;
  // 脉冲动画（完成时触发）
  const pulseAnim = useRef(new Animated.Value(1)).current;
  // 粒子扩散动画
  const particleAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (animated && clamped > 0) {
      // 数字滚动动画
      Animated.timing(numberAnim, {
        toValue: clamped,
        duration,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }).start();

      // 脉冲效果（圆环扩大后回弹）
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.08,
          duration: duration * 0.3,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.spring(pulseAnim, {
          toValue: 1,
          friction: 6,
          tension: 100,
          useNativeDriver: Platform.OS !== 'web',
        }),
      ]).start();

      // 粒子扩散
      Animated.timing(particleAnim, {
        toValue: 1,
        duration: duration * 0.6,
        delay: duration * 0.2,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: Platform.OS !== 'web',
      }).start(() => {
        // 重置粒子
        setTimeout(() => particleAnim.setValue(0), 100);
      });
    } else {
      numberAnim.setValue(clamped);
    }
  }, [clamped, animated, duration, numberAnim, pulseAnim, particleAnim]);

  const activeCount = Math.round((clamped / 100) * segments);

  // 生成粒子
  const particles = Array.from({ length: 8 }).map((_, i) => {
    const angle = (i / 8) * 2 * Math.PI;
    const distance = size * 0.6;
    return {
      x: Math.cos(angle) * distance * 0.5,
      y: Math.sin(angle) * distance * 0.5,
      scale: particleAnim.interpolate({
        inputRange: [0, 0.5, 1],
        outputRange: [0, 1.2, 0],
      }),
      opacity: particleAnim.interpolate({
        inputRange: [0, 0.3, 1],
        outputRange: [0, 1, 0],
      }),
    };
  });

  return (
    <View style={[styles.wrap, { width: size, height: size }]}>
      {/* 粒子层 */}
      {particles.map((p, i) => (
        <Animated.View
          key={i}
          style={[
            styles.particle,
            {
              left: size / 2 + p.x - 4,
              top: size / 2 + p.y - 4,
              transform: [{ scale: p.scale }],
              opacity: p.opacity,
              backgroundColor: activeColor,
            },
          ]}
        />
      ))}

      {/* 圆环 */}
      <Animated.View
        style={[
          styles.ringWrap,
          { width: size, height: size, transform: [{ scale: pulseAnim }] },
        ]}
      >
        {Array.from({ length: segments }).map((_, i) => {
          const angle = (i / segments) * 2 * Math.PI - Math.PI / 2;
          const x = Math.cos(angle) * radiusPx;
          const y = Math.sin(angle) * radiusPx;
          return (
            <View
              key={i}
              style={{
                position: 'absolute',
                left: size / 2 + x - dotSize / 2,
                top: size / 2 + y - dotSize / 2,
                width: dotSize,
                height: dotSize,
                borderRadius: dotSize / 2,
                backgroundColor:
                  i < activeCount ? activeColor : trackColor,
              }}
            />
          );
        })}

        {/* 中央内容 */}
        <View style={styles.center}>
          {children ? (
            children
          ) : (
            <AnimatedNumber
              animValue={numberAnim}
              total={segments > 0 ? Math.round(segments * (clamped / 100)) : 0}
            />
          )}
        </View>
      </Animated.View>
    </View>
  );
}

function AnimatedNumber({
  animValue,
  total,
}: {
  animValue: Animated.Value;
  total: number;
}) {
  const displayRef = useRef<number>(0);
  const [display, setDisplay] = React.useState(0);

  useEffect(() => {
    const listener = animValue.addListener(({ value }) => {
      displayRef.current = Math.round(value);
      setDisplay(Math.round(value));
    });
    return () => animValue.removeListener(listener);
  }, [animValue]);

  return (
    <View style={styles.numWrap}>
      <Text style={styles.numDone}>{display}</Text>
      <Text style={styles.numSlash}>/</Text>
      <Text style={styles.numTotal}>{total}</Text>
    </View>
  );
}

// ===== 标签文字（首页用） =====
export function ProgressRingLabel({ text }: { text: string }) {
  return <Text style={styles.ringLabel}>{text}</Text>;
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  numWrap: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  numDone: {
    fontSize: 36,
    fontWeight: '800',
    color: palette.brand,
  },
  numSlash: {
    fontSize: 24,
    color: palette.text.tertiary,
    marginHorizontal: 2,
  },
  numTotal: {
    fontSize: 22,
    fontWeight: '600',
    color: palette.text.secondary,
  },
  ringLabel: {
    fontSize: 11,
    color: palette.text.secondary,
    marginTop: 4,
    textAlign: 'center',
  },
  particle: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
