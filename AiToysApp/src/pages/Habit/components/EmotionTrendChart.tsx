/**
 * EmotionTrendChart - 本周情绪趋势图
 *
 * 展示：
 *   - X 轴：周一 → 周日（按用户实际时区，本周 = 本周一 00:00 至今）
 *   - Y 轴：情绪分值 [1, 5]
 *   - 每个点显示当天的 emoji，未记录的天显示"·"
 *   - 用 Path/SVG 折线连接已记录的点（未记录的天不连线）
 *   - 异常预警条（连续 3 天 ≤ 2 / 突然下降 / 持续很好）
 *
 * 数据源：useEmotion 的 history，按 ISO date 归类到周一-周日
 */

import React, { useMemo } from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { EMOTION_META, type EmotionType } from '@/pages/Habit/components/emotionMeta';
import { palette, spacing, radius } from '@/styles/designTokens';

const EMOTION_SCORE: Record<EmotionType, number> = {
  happy: 5,
  scared: 4,
  calm: 3,
  sad: 2,
  angry: 1,
};

const EMOTION_COLOR: Record<EmotionType, string> = {
  happy: '#22C55E',
  scared: '#94A3B8',
  calm: '#F59E0B',
  sad: '#F97316',
  angry: '#EF4444',
};

const CHART_WIDTH = 320;
const CHART_HEIGHT = 160;
const PAD_LEFT = 28;
const PAD_RIGHT = 16;
const PAD_TOP = 16;
const PAD_BOTTOM = 36;
const PLOT_W = CHART_WIDTH - PAD_LEFT - PAD_RIGHT;
const PLOT_H = CHART_HEIGHT - PAD_TOP - PAD_BOTTOM;

const DAY_LABELS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];

export interface EmotionTrendChartProps {
  /** 全部历史记录（已按时间倒序） */
  history: { emotionType: EmotionType; recordedAt: string }[];
  /** 孩子名字（用于预警文案） */
  childName?: string;
  /** 时间锚点（默认今天），用于计算"本周" */
  now?: Date;
}

type DayCell = {
  dayIdx: number; // 0=周一 … 6=周日
  emotion: EmotionType | null;
  isoDay: string;
};

function startOfThisWeek(d: Date): Date {
  const out = new Date(d);
  out.setHours(0, 0, 0, 0);
  const day = out.getDay(); // 0=Sun
  const diff = day === 0 ? 6 : day - 1;
  out.setDate(out.getDate() - diff);
  return out;
}

function ymd(d: Date): string {
  const pad = (n: number) => `${n}`.padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function EmotionTrendChart({
  history,
  childName = '孩子',
  now = new Date(),
}: EmotionTrendChartProps) {
  const cells = useMemo<DayCell[]>(() => {
    const monday = startOfThisWeek(now);
    const result: DayCell[] = [];
    for (let i = 0; i < 7; i++) {
      const day = new Date(monday);
      day.setDate(monday.getDate() + i);
      const iso = ymd(day);
      const match = history.find((h) => {
        const t = new Date(h.recordedAt);
        const tIso = `${t.getFullYear()}-${`${t.getMonth() + 1}`.padStart(2, '0')}-${`${t.getDate()}`.padStart(2, '0')}`;
        return tIso === iso;
      });
      result.push({
        dayIdx: i,
        emotion: (match?.emotionType as EmotionType) ?? null,
        isoDay: iso,
      });
    }
    return result;
  }, [history, now]);

  // 异常预警计算
  const alert = useMemo(() => {
    const recorded = cells.filter((c) => c.emotion) as { emotion: EmotionType; dayIdx: number }[];
    if (recorded.length === 0) return null;

    // 1. 连续 3 天 ≤ 2
    let lowStreak = 0;
    let maxLowStreak = 0;
    for (const c of cells) {
      if (c.emotion && EMOTION_SCORE[c.emotion] <= 2) {
        lowStreak++;
        maxLowStreak = Math.max(maxLowStreak, lowStreak);
      } else {
        lowStreak = 0;
      }
    }
    if (maxLowStreak >= 3) {
      return '💕 ' + childName + '最近几天情绪不太好，多陪陪他吧';
    }

    // 2. 情绪突然下降（与前一天相差 ≥ 3 分）
    for (let i = 1; i < 7; i++) {
      const a = cells[i - 1].emotion;
      const b = cells[i].emotion;
      if (a && b) {
        const diff = EMOTION_SCORE[a] - EMOTION_SCORE[b];
        if (diff >= 3) {
          return '🌱 今天情绪有点低落，发生了什么吗？';
        }
      }
    }

    // 3. 本周情绪持续很好（≥ 4 天是 happy 且无 ≤ 2）
    const happyCount = cells.filter((c) => c.emotion === 'happy').length;
    const lowCount = cells.filter((c) => c.emotion && EMOTION_SCORE[c.emotion] <= 2).length;
    if (happyCount >= 4 && lowCount === 0) {
      return '🌈 本周情绪超棒！' + childName + '一定过得很开心！';
    }

    return null;
  }, [cells, childName]);

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>📈 本周情绪趋势</Text>
        <Text style={styles.headerHint}>每天点一下，孩子情绪更清晰</Text>
      </View>

      {/* 图表 */}
      <View style={styles.chartWrap}>
        <SvgChart cells={cells} />
      </View>

      {/* 预警/鼓励 */}
      {alert ? (
        <View style={styles.alertBox}>
          <Text style={styles.alertText}>{alert}</Text>
        </View>
      ) : null}

      {/* 7 天 emoji 行（移动端友好展示） */}
      <View style={styles.daysRow}>
        {cells.map((c, idx) => (
          <View key={c.isoDay} style={styles.dayCell}>
            <Text style={styles.dayLabel}>{DAY_LABELS[idx]}</Text>
            <Text style={styles.dayEmoji}>
              {c.emotion ? EMOTION_META[c.emotion].emoji : '·'}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

// ============ 折线图（纯 RN View）============
function SvgChart({ cells }: { cells: DayCell[] }) {
  const scoreOf = (e: EmotionType | null) => (e ? EMOTION_SCORE[e] : null);
  const colorOf = (e: EmotionType) => EMOTION_COLOR[e];

  // 点的坐标
  const points = cells.map((c, i) => ({
    x: PAD_LEFT + (PLOT_W * i) / 6,
    y: PAD_TOP + PLOT_H - ((scoreOf(c.emotion) ?? 3) - 1) * (PLOT_H / 4),
    emotion: c.emotion,
    recorded: c.emotion !== null,
  }));

  // 折线（仅连接相邻两天都记录了）
  const segments: string[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    if (points[i].recorded && points[i + 1].recorded) {
      segments.push(`M ${points[i].x.toFixed(1)} ${points[i].y.toFixed(1)} L ${points[i + 1].x.toFixed(1)} ${points[i + 1].y.toFixed(1)}`);
    }
  }

  // 网格线（5 / 4 / 3 / 2 / 1 五条横线）
  const gridLines = [5, 4, 3, 2, 1].map((score) => {
    const y = PAD_TOP + PLOT_H - ((score - 1) * PLOT_H) / 4;
    return { score, y };
  });

  return (
    <View
      style={[
        styles.svg,
        { width: CHART_WIDTH, height: CHART_HEIGHT },
      ]}
    >
      {/* 网格 */}
      {gridLines.map((g) => (
        <View
          key={`g${g.score}`}
          style={[
            styles.gridLine,
            {
              top: g.y,
              left: PAD_LEFT,
              width: PLOT_W,
              backgroundColor: g.score === 3 ? '#E2E8F0' : '#F1F5F9',
            },
          ]}
        />
      ))}
      {/* Y 轴标签 */}
      {gridLines.map((g) => (
        <Text
          key={`yl${g.score}`}
          style={[styles.yLabel, { top: g.y - 6, left: 4 }]}
        >
          {g.score}
        </Text>
      ))}

      {/* 折线（用 View 转角度的简版：用多段细 View 模拟） */}
      {segments.map((seg, idx) => (
        <LineSegment key={`seg${idx}`} d={seg} />
      ))}

      {/* 数据点 */}
      {points.map((p, idx) => (
        <View key={`pt${idx}`} style={styles.pointHost}>
          <View
            style={[
              styles.point,
              {
                left: p.x - 6,
                top: p.y - 6,
                backgroundColor: p.recorded ? colorOf(p.emotion!) : '#E2E8F0',
                borderColor: p.recorded ? '#FFFFFF' : '#FFFFFF',
              },
            ]}
          />
          <Text
            style={[
              styles.pointEmoji,
              { left: p.x - 8, top: p.y - 28 },
            ]}
          >
            {p.recorded ? EMOTION_META[p.emotion!].emoji : ''}
          </Text>
        </View>
      ))}

      {/* X 轴：周一到周日 */}
      <View style={[styles.xAxis, { left: PAD_LEFT, width: PLOT_W, top: PAD_TOP + PLOT_H + 4 }]}>
        {DAY_LABELS.map((d) => (
          <Text key={d} style={styles.xLabel}>
            {d}
          </Text>
        ))}
      </View>
    </View>
  );
}

/** 简化：把单段 SVG path 渲染为旋转的 View — 为避免 RN 直接用 SVG 库的依赖，原生 View 模式仅能表达近似。
 *  这里在 Web 端使用绝对定位的 <div> 模拟；原生端使用 @react-native-svg 兜底（如果存在）。
 */
function LineSegment({ d }: { d: string }) {
  // 解析 "M x y L x y"
  const match = d.match(/M\s*([\d.]+)\s+([\d.]+)\s+L\s*([\d.]+)\s+([\d.]+)/);
  if (!match) return null;
  const [, x1, y1, x2, y2] = match.map(Number);
  const dx = x2 - x1;
  const dy = y2 - y1;
  const length = Math.sqrt(dx * dx + dy * dy);
  const angle = Math.atan2(dy, dx) * (180 / Math.PI);
  return (
    <View
      style={{
        position: 'absolute',
        left: x1,
        top: y1 - 1,
        width: length,
        height: 2,
        backgroundColor: '#94A3B8',
        transform: [{ rotate: `${angle}deg` }],
        transformOrigin: '0% 50%',
      }}
    />
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: radius.card,
    padding: spacing.md,
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
    ...Platform.select({
      web: { boxShadow: '0 2px 8px rgba(0,0,0,0.06)' },
      default: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 6,
        elevation: 2,
      },
    }),
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: palette.text.primary,
  },
  headerHint: {
    fontSize: 11,
    color: palette.text.tertiary,
  },
  chartWrap: {
    alignItems: 'center',
    marginVertical: 4,
  },
  svg: {
    position: 'relative',
    backgroundColor: '#FAFBFC',
    borderRadius: 8,
  },
  gridLine: {
    position: 'absolute',
    height: 1,
  },
  yLabel: {
    position: 'absolute',
    fontSize: 10,
    color: '#94A3B8',
    width: 16,
    textAlign: 'center',
  },
  pointHost: {
    position: 'absolute',
  },
  point: {
    position: 'absolute',
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
  },
  pointEmoji: {
    position: 'absolute',
    fontSize: 16,
    width: 16,
    textAlign: 'center',
  },
  xAxis: {
    position: 'absolute',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  xLabel: {
    fontSize: 10,
    color: '#94A3B8',
    width: 28,
    textAlign: 'center',
  },
  alertBox: {
    backgroundColor: '#FEF3C7',
    borderRadius: 8,
    padding: 8,
    marginTop: 4,
    marginBottom: 8,
  },
  alertText: {
    fontSize: 13,
    color: '#92400E',
    fontWeight: '500',
  },
  daysRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingHorizontal: 4,
  },
  dayCell: {
    alignItems: 'center',
    minWidth: 32,
  },
  dayLabel: {
    fontSize: 11,
    color: '#94A3B8',
    marginBottom: 4,
  },
  dayEmoji: {
    fontSize: 18,
  },
});