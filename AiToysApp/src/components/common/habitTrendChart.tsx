
import React, { useMemo } from 'react';
import { View, Text, Platform, StyleSheet } from 'react-native';

import { type SemanticColors } from '@/styles/semanticTokens';
import { createThemedStyles, useSemanticColors } from '@/styles/useThemedStyles';
export interface TrendPoint {
  label: string;     // M/D
  date: string;      // YYYY-MM-DD
  rate: number;      // 0~100
}

interface Props {
  data: TrendPoint[];
  height?: number;
  primaryColor?: string;
}

const PADDING_L = 36;
const PADDING_R = 12;
const PADDING_T = 12;
const PADDING_B = 24;

function buildPath(data: TrendPoint[], width: number, height: number) {
  const plotW = Math.max(0, width - PADDING_L - PADDING_R);
  const plotH = Math.max(0, height - PADDING_T - PADDING_B);
  if (data.length === 0) return { line: '', dots: [] as Array<{ x: number; y: number; rate: number }> };

  const step = data.length === 1 ? 0 : plotW / (data.length - 1);
  const pts = data.map((d, i) => ({
    x: data.length === 1 ? PADDING_L + plotW / 2 : PADDING_L + i * step,
    y: PADDING_T + plotH - (Math.max(0, Math.min(100, d.rate)) / 100) * plotH,
    rate: d.rate,
  }));

  // 平滑折线（用简单按段直线）
  const line = pts
    .map((p, i) => (i === 0 ? `M ${p.x} ${p.y}` : `L ${p.x} ${p.y}`))
    .join(' ');

  return { line, dots: pts };
}

export const HabitTrendChart = React.memo(function HabitTrendChart({
  data,
  height = 180,
  primaryColor,
}: Props) {
  const styles = useStyles();
  const c = useSemanticColors();
  const activeColor = primaryColor ?? c.success;
  const width = 320; // 实际会被父级 stretch；这里只是 SVG 自身 viewBox
  const { line, dots } = useMemo(() => buildPath(data, width, height), [data, height]);

  // X 轴标签（首 / 中 / 末，避免拥挤）
  const xLabels = useMemo(() => {
    if (data.length === 0) return [] as Array<{ x: number; label: string }>;
    if (data.length === 1) return [{ x: PADDING_L + (width - PADDING_L - PADDING_R) / 2, label: data[0].label }];
    const plotW = width - PADDING_L - PADDING_R;
    const step = plotW / (data.length - 1);
    const mid = Math.floor(data.length / 2);
    return [
      { x: PADDING_L, label: data[0].label },
      { x: PADDING_L + mid * step, label: data[mid].label },
      { x: PADDING_L + plotW, label: data[data.length - 1].label },
    ];
  }, [data, width]);

  if (data.length === 0) {
    return (
      <View style={[styles.empty, { height }]}>
        <Text style={styles.emptyText}>暂无数据</Text>
      </View>
    );
  }

  // Y 轴标签：0/50/100 三档
  const yLabels = [
    { y: PADDING_T, label: '100%' },
    { y: PADDING_T + (height - PADDING_T - PADDING_B) / 2, label: '50%' },
    { y: height - PADDING_B, label: '0%' },
  ];

  if (Platform.OS === 'web') {
    return (
      <View style={{ width: '100%', height }}>
        <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
          {/* 网格横线 */}
          {yLabels.map((g, i) => (
            <line
              key={i}
              x1={PADDING_L}
              y1={g.y}
              x2={width - PADDING_R}
              y2={g.y}
              stroke={c.divider}
              strokeWidth={1}
              strokeDasharray="3,3"
            />
          ))}
          {/* Y 轴文字 */}
          {yLabels.map((g, i) => (
            <text
              key={i}
              x={PADDING_L - 6}
              y={g.y + 3}
              textAnchor="end"
              fill={c.textTertiary}
              fontSize={10}
            >
              {g.label}
            </text>
          ))}
          {/* X 轴文字 */}
          {xLabels.map((g, i) => (
            <text
              key={i}
              x={g.x}
              y={height - 6}
              textAnchor="middle"
              fill={c.textTertiary}
              fontSize={10}
            >
              {g.label}
            </text>
          ))}
          {/* 折线 */}
          <path d={line} fill="none" stroke={activeColor} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          {/* 节点 */}
          {dots.map((p, i) => (
            <circle key={i} cx={p.x} cy={p.y} r={3} fill={activeColor} />
          ))}
        </svg>
      </View>
    );
  }

  // ===== Native：View 模式（折线近似）=====
  const plotW = width - PADDING_L - PADDING_R;
  const plotH = height - PADDING_T - PADDING_B;
  return (
    <View style={{ width: '100%', height }}>
      {/* Y 轴网格 */}
      {yLabels.map((g, i) => (
        <View
          key={i}
          style={{
            position: 'absolute',
            left: PADDING_L,
            right: PADDING_R,
            top: g.y,
            height: 1,
            backgroundColor: c.divider,
          }}
        />
      ))}
      {/* 折线段 */}
      {dots.map((d, i) => {
        if (i === dots.length - 1) return null;
        const next = dots[i + 1];
        const dx = next.x - d.x;
        const dy = next.y - d.y;
        const seg = Math.hypot(dx, dy);
        const angle = Math.atan2(dy, dx) * (180 / Math.PI);
        return (
          <View
            key={i}
            style={{
              position: 'absolute',
              left: d.x,
              top: d.y - 1,
              width: seg,
              height: 2,
              backgroundColor: activeColor,
              transform: [{ translateX: 0 }, { rotate: `${angle}deg` }],
              transformOrigin: '0% 50%',
            }}
          />
        );
      })}
      {/* 节点 */}
      {dots.map((d, i) => (
        <View
          key={`dot-${i}`}
          style={{
            position: 'absolute',
            left: d.x - 4,
            top: d.y - 4,
            width: 8,
            height: 8,
            borderRadius: 4,
            backgroundColor: activeColor,
          }}
        />
      ))}
      {/* X 轴标签 */}
      {xLabels.map((g, i) => (
        <Text
          key={`xl-${i}`}
          style={[styles.xLabel, { left: g.x - 14, top: height - 14 + PADDING_B - 20, width: 28 }]}
        >
          {g.label}
        </Text>
      ))}
      {/* Y 轴标签 */}
      {yLabels.map((g, i) => (
        <Text
          key={`yl-${i}`}
          style={[styles.yLabel, { top: g.y - 6, left: 0, width: PADDING_L - 8 }]}
        >
          {g.label}
        </Text>
      ))}
      {/* 留白高度 */}
      <View style={{ height: plotH }} />
    </View>
  );
});

const makeStyles = (c: SemanticColors) =>
  StyleSheet.create({
  empty: { alignItems: 'center', justifyContent: 'center' },
  emptyText: { color: c.textTertiary, fontSize: 12 },
  xLabel: {
    position: 'absolute',
    fontSize: 10,
    color: c.textTertiary,
    textAlign: 'center',
  },
  yLabel: {
    position: 'absolute',
    fontSize: 10,
    color: c.textTertiary,
    textAlign: 'right',
  },
});

const useStyles = createThemedStyles(makeStyles);
