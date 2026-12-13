
import React, { useMemo } from 'react';
import { View, Text, Platform, StyleSheet } from 'react-native';


import { type SemanticColors } from '@/styles/semanticTokens';
import { createThemedStyles, useSemanticColors } from '@/styles/useThemedStyles';
export interface PieDatum {
  key: string | number;
  label: string;
  value: number;
  color: string;
}

interface Props {
  data: PieDatum[];
  size?: number;
  innerRatio?: number; // 0~1，中心空心比例
}

export const EmotionPieChart = React.memo(function EmotionPieChart({
  data,
  size = 140,
  innerRatio = 0.55,
}: Props) {
  const styles = useStyles();
  const c = useSemanticColors();

  const total = useMemo(() => data.reduce((s, d) => s + d.value, 0), [data]);

  const r = size / 2;
  const cx = r;
  const cy = r;

  if (total === 0) {
    return (
      <View
        style={[
          styles.empty,
          { width: size, height: size, borderRadius: r },
        ]}
      >
        <Text style={styles.emptyText}>暂无</Text>
      </View>
    );
  }

  if (Platform.OS === 'web') {
    // 累加弧度画扇形
    let startAngle = -Math.PI / 2; // 从 12 点方向开始
    const segments = data.map((d) => {
      const angle = (d.value / total) * Math.PI * 2;
      const endAngle = startAngle + angle;
      const largeArc = angle > Math.PI ? 1 : 0;
      const x1 = cx + r * Math.cos(startAngle);
      const y1 = cy + r * Math.sin(startAngle);
      const x2 = cx + r * Math.cos(endAngle);
      const y2 = cy + r * Math.sin(endAngle);
      const path =
        angle >= Math.PI * 2
          ? `M ${cx - r} ${cy} A ${r} ${r} 0 1 1 ${cx + r} ${cy} A ${r} ${r} 0 1 1 ${cx - r} ${cy} Z`
          : `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`;
      startAngle = endAngle;
      return { color: d.color, path };
    });
    return (
      <View style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          {segments.map((s, i) => (
            <path key={i} d={s.path} fill={s.color} />
          ))}
          {/* 中心空心圆 */}
          <circle cx={cx} cy={cy} r={r * innerRatio} fill={c.card} />
        </svg>
      </View>
    );
  }

  // ===== Native 回退：使用渐变百分比堆叠 + 中心数字 =====
  return (
    <View style={[styles.fallback, { width: size, height: size, borderRadius: r }]}>
      {/* 伪饼图：横向堆叠 */}
      <View style={styles.barWrap}>
        {data.map((d, i) => {
          const pct = (d.value / total) * 100;
          if (pct <= 0) return null;
          return (
            <View
              key={i}
              style={{
                width: `${pct}%`,
                height: '100%',
                backgroundColor: d.color,
              }}
            />
          );
        })}
      </View>
      {/* 中心圈 */}
      <View
        style={[
          styles.centerHole,
          {
            width: size * innerRatio * 1.4,
            height: size * innerRatio * 1.4,
            borderRadius: (size * innerRatio * 1.4) / 2,
          },
        ]}
      >
        <Text style={styles.centerNum}>{total}</Text>
        <Text style={styles.centerLabel}>次</Text>
      </View>
    </View>
  );
});

const makeStyles = (c: SemanticColors) => StyleSheet.create({
  empty: {
    backgroundColor: c.divider,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: { color: c.textTertiary, fontSize: 12 },
  fallback: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.divider,
    overflow: 'hidden',
  },
  barWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: '50%',
    height: 14,
    marginTop: -7,
    flexDirection: 'row',
  },
  centerHole: {
    backgroundColor: c.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerNum: { fontSize: 18, fontWeight: '700', color: c.textPrimary },
  centerLabel: { fontSize: 10, color: c.textTertiary },
});

const useStyles = createThemedStyles(makeStyles);
