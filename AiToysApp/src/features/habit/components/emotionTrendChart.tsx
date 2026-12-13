import React, { useMemo } from 'react';
import { View, Text } from 'react-native';
import { EMOTION_META, type EmotionType } from './emotionMeta';
import { useSemanticColors } from '@/styles/useThemedStyles';
import { useEmotionTrendStyles } from './emotionTrendStyles';
import { emotionChartColors } from './emotionTrendGeometry';
import {
  CHART_WIDTH,
  CHART_HEIGHT,
  PAD_LEFT,
  PAD_RIGHT,
  PAD_TOP,
  PAD_BOTTOM,
  PLOT_W,
  PLOT_H,
  DAY_LABELS,
  emotionScore,
} from './emotionTrendGeometry';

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
  const styles = useEmotionTrendStyles();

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

  const alert = useMemo(() => {
    const recorded = cells.filter((c) => c.emotion) as { emotion: EmotionType; dayIdx: number }[];
    if (recorded.length === 0) return null;

    // 连续 3 天低分
    let lowStreak = 0;
    let maxLowStreak = 0;
    for (const c of cells) {
      if (c.emotion && emotionScore(c.emotion) <= 2) {
        lowStreak++;
        maxLowStreak = Math.max(maxLowStreak, lowStreak);
      } else {
        lowStreak = 0;
      }
    }
    if (maxLowStreak >= 3) {
      return '💕 ' + childName + '最近几天情绪不太好，多陪陪他吧';
    }

    // 与前一天相差 ≥ 3 分
    for (let i = 1; i < 7; i++) {
      const a = cells[i - 1].emotion;
      const b = cells[i].emotion;
      if (a && b) {
        const diff = emotionScore(a) - emotionScore(b);
        if (diff >= 3) {
          return '🌱 今天情绪有点低落，发生了什么吗？';
        }
      }
    }

    // 一周内 ≥ 4 天开心且无低分
    const happyCount = cells.filter((c) => c.emotion === 'happy').length;
    const lowCount = cells.filter((c) => c.emotion && emotionScore(c.emotion) <= 2).length;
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

      <View style={styles.chartWrap}>
        <EmotionLineChart cells={cells} />
      </View>

      {alert ? (
        <View style={styles.alertBox}>
          <Text style={styles.alertText}>{alert}</Text>
        </View>
      ) : null}

      <View style={styles.daysRow}>
        {cells.map((cell, idx) => (
          <View key={cell.isoDay} style={styles.dayCell}>
            <Text style={styles.dayLabel}>{DAY_LABELS[idx]}</Text>
            <Text style={styles.dayEmoji}>
              {cell.emotion ? EMOTION_META[cell.emotion].emoji : '·'}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

// 纯 View 折线图，坐标按 7 天等距排布
function EmotionLineChart({ cells }: { cells: DayCell[] }) {
  const styles = useEmotionTrendStyles();
  const c = useSemanticColors();
  const colors = emotionChartColors(c);

  const points = cells.map((cell, i) => ({
    x: PAD_LEFT + (PLOT_W * i) / 6,
    y: PAD_TOP + PLOT_H - ((cell.emotion ? emotionScore(cell.emotion) : 3) - 1) * (PLOT_H / 4),
    emotion: cell.emotion,
    recorded: cell.emotion !== null,
  }));

  // 仅连接相邻两天都有记录的点
  const segments: string[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    if (points[i].recorded && points[i + 1].recorded) {
      segments.push(
        `M ${points[i].x.toFixed(1)} ${points[i].y.toFixed(1)} L ${points[i + 1].x.toFixed(1)} ${points[i + 1].y.toFixed(1)}`,
      );
    }
  }

  const gridLines = [5, 4, 3, 2, 1].map((score) => ({
    score,
    y: PAD_TOP + PLOT_H - ((score - 1) * PLOT_H) / 4,
  }));

  return (
    <View style={[styles.svg, { width: CHART_WIDTH, height: CHART_HEIGHT }]}>
      {gridLines.map((g) => (
        <View
          key={`g${g.score}`}
          style={[
            styles.gridLine,
            {
              top: g.y,
              left: PAD_LEFT,
              width: PLOT_W,
              backgroundColor: g.score === 3 ? colors.gridMajor : colors.grid,
            },
          ]}
        />
      ))}
      {gridLines.map((g) => (
        <Text key={`yl${g.score}`} style={[styles.yLabel, { top: g.y - 6, left: 4 }]}>
          {g.score}
        </Text>
      ))}

      {segments.map((seg, idx) => (
        <LineSegment key={`seg${idx}`} d={seg} color={colors.line} />
      ))}

      {points.map((p, idx) => (
        <View key={`pt${idx}`} style={styles.pointHost}>
          <View
            style={[
              styles.point,
              {
                left: p.x - 6,
                top: p.y - 6,
                backgroundColor: p.recorded ? colors.series[p.emotion!] : colors.empty,
                borderColor: colors.pointBorder,
              },
            ]}
          />
          <Text style={[styles.pointEmoji, { left: p.x - 8, top: p.y - 28 }]}>
            {p.recorded ? EMOTION_META[p.emotion!].emoji : ''}
          </Text>
        </View>
      ))}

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

// 单段线：解析 "M x y L x y" 后用旋转 View 画
function LineSegment({ d, color }: { d: string; color: string }) {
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
        backgroundColor: color,
        transform: [{ rotate: `${angle}deg` }],
        transformOrigin: '0% 50%',
      }}
    />
  );
}
