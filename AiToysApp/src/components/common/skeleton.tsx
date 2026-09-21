/**
 * Skeleton 骨架屏
 *
 * 用法：
 *   <Skeleton width={200} height={16} />
 *   <SkeletonCircle size={40} />
 *   <SkeletonList rows={5} />
 *   <SkeletonCard />
 *
 * 通过呼吸动画（opacity 0.4 ↔ 1）暗示加载中
 */

import React, { useEffect, useRef } from 'react';
import {
  View,
  Animated,
  StyleSheet,
  ViewStyle,
  StyleProp,
  Platform,
} from 'react-native';
import { palette, radius } from '@/styles/designTokens';

interface SkeletonProps {
  width?: number;
  height?: number;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
}

export function Skeleton({
  width = '100%' as unknown as number,
  height = 12,
  borderRadius = 4,
  style,
}: SkeletonProps) {
  const opacity = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 700,
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(opacity, {
          toValue: 0.4,
          duration: 700,
          useNativeDriver: Platform.OS !== 'web',
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={[
        styles.box,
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

export function SkeletonCircle({
  size = 40,
  style,
}: {
  size?: number;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Skeleton
      width={size}
      height={size}
      borderRadius={size / 2}
      style={style}
    />
  );
}

/**
 * 列表骨架（横条）
 */
export function SkeletonList({
  rows = 5,
  rowHeight = 60,
  spacing = 12,
}: {
  rows?: number;
  rowHeight?: number;
  spacing?: number;
}) {
  return (
    <View>
      {Array.from({ length: rows }).map((_, i) => (
        <View key={i} style={{ marginBottom: i === rows - 1 ? 0 : spacing }}>
          <Skeleton height={rowHeight} borderRadius={radius.card} />
        </View>
      ))}
    </View>
  );
}

/**
 * 卡片骨架（矩形块）
 * @param rows - 行数
 * @param count - 卡片数量（用于多个卡片场景）
 */
export function SkeletonCard({ rows = 3, count = 1 }: { rows?: number; count?: number }) {
  const cards = Array.from({ length: count });
  return (
    <View>
      {cards.map((_, cardIndex) => (
        <View key={cardIndex} style={[styles.card, cardIndex > 0 && { marginTop: 12 }]}>
          <View style={styles.cardHead}>
            <SkeletonCircle size={40} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Skeleton width={100} height={14} />
              <View style={{ height: 8 }} />
              <Skeleton width={60} height={10} />
            </View>
          </View>
          {Array.from({ length: rows }).map((_, i) => (
            <Skeleton
              key={i}
              height={12}
              width={i === rows - 1 ? 120 : 180}
              style={{ marginTop: 12 }}
            />
          ))}
        </View>
      ))}
    </View>
  );
}

/**
 * 文字段落骨架（多行文本占位）
 */
export function SkeletonText({
  lines = 3,
  lastLineWidth = '60%',
}: {
  lines?: number;
  lastLineWidth?: string | number;
}) {
  return (
    <View>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton
          key={i}
          width={i === lines - 1 ? (typeof lastLineWidth === 'number' ? lastLineWidth : (lastLineWidth as unknown as number)) : '100%' as unknown as number}
          height={12}
          style={{ marginBottom: 8 }}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    backgroundColor: palette.gray[200],
  },
  card: {
    backgroundColor: palette.bg.card,
    borderRadius: radius.card,
    padding: 16,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
});
