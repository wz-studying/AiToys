
import React from 'react';
import { View, StyleSheet, StyleProp, ViewStyle } from 'react-native';
import { useSemanticColors } from '@/styles/useThemedStyles';

interface ProgressRingProps {
  /** 0 ~ 1 */
  progress: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  backgroundColor?: string;
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function ProgressRing({
  progress,
  size = 72,
  strokeWidth = 6,
  color,
  backgroundColor,
  children,
  style,
}: ProgressRingProps) {
  const c = useSemanticColors();
  const activeColor = color ?? c.brand;
  const trackColor = backgroundColor ?? c.border;
  const clamped = Math.min(1, Math.max(0, progress));
  // 圆点大小近似原 SVG strokeWidth
  const dotSize = Math.max(4, Math.round(strokeWidth));
  // 半径：保留 strokeWidth 视觉厚度
  const radius = (size - dotSize * 2) / 2;
  const segments = Math.max(16, Math.min(48, Math.round(size / 4)));
  const activeCount = Math.round(clamped * segments);

  return (
    <View style={[styles.container, { width: size, height: size }, style]}>
      {Array.from({ length: segments }).map((_, i) => {
        const angle = (i / segments) * 2 * Math.PI - Math.PI / 2;
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius;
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
              backgroundColor: i < activeCount ? activeColor : trackColor,
            }}
          />
        );
      })}
      {children ? (
        <View style={[styles.content, { pointerEvents: 'none' }]}>{children}</View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    ...(StyleSheet as any).absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
