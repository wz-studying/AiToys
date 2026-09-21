/**
 * ProgressRing
 *
 * 极简进度环（不依赖 reanimated / svg）
 * - 用 N 段弧形小圆点组成环形进度指示
 * - 0~100% 比例 → 渲染 (ratio*N) 段为 active 色，其余为 track 色
 *
 * 适合小尺寸（<80px），用于统计卡里的"本周完成率"
 */

import React from 'react';
import { View, Text } from 'react-native';
import { palette } from '@/styles/designTokens';

interface Props {
  /** 0~100 */
  percent: number;
  size?: number;
  /** 圆点段数（默认 12）*/
  segments?: number;
  /** 文字（默认显示百分号）*/
  showLabel?: boolean;
  /** 主色（未传则用 brand）*/
  activeColor?: string;
  trackColor?: string;
}

export function ProgressRing({
  percent,
  size = 56,
  segments = 12,
  showLabel = true,
  activeColor = palette.brand,
  trackColor = palette.bg.subtle,
}: Props) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const activeCount = Math.round((clamped / 100) * segments);
  const dotSize = 5;
  const radius = (size - dotSize * 2) / 2;
  const innerSize = size - dotSize * 2 - 4;

  return (
    <View
      style={{
        width: size,
        height: size,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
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
      {showLabel && (
        <View style={{ width: innerSize, alignItems: 'center' }}>
          <Text style={{ fontSize: 14, fontWeight: '700', color: palette.brand }}>
            {clamped}
            <Text style={{ fontSize: 10, fontWeight: '500', color: palette.text.tertiary }}>
              %
            </Text>
          </Text>
        </View>
      )}
    </View>
  );
}
