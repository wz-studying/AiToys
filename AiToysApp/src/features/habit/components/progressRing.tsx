import React from 'react';
import { View, Text } from 'react-native';
import { useSemanticColors } from '@/styles/useThemedStyles';

interface Props {
  /** 0~100 */
  percent: number;
  size?: number;
  /** 圆点段数（默认 12）*/
  segments?: number;
  /** 文字（默认显示百分号）*/
  showLabel?: boolean;
  /** 主色，未传跟随品牌色 */
  activeColor?: string;
  trackColor?: string;
}

export function ProgressRing({
  percent,
  size = 56,
  segments = 12,
  showLabel = true,
  activeColor,
  trackColor,
}: Props) {
  const c = useSemanticColors();
  const active = activeColor ?? c.brand;
  const track = trackColor ?? c.cardAlt;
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
              backgroundColor: i < activeCount ? active : track,
            }}
          />
        );
      })}
      {showLabel && (
        <View style={{ width: innerSize, alignItems: 'center' }}>
          <Text style={{ fontSize: 14, fontWeight: '700', color: c.brand }}>
            {clamped}
            <Text style={{ fontSize: 10, fontWeight: '500', color: c.textTertiary }}>
              %
            </Text>
          </Text>
        </View>
      )}
    </View>
  );
}
