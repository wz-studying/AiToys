/**
 * MonthCalendar
 *
 * 月历组件
 * - 顶部：月份切换器（< 年月 >）
 * - 中部：周表头 + 42 格日历网格（周一为周表头第一天）
 * - 每格：日期数字 + 状态点（🟢🟡🔴⚪）
 * - 点击非 future 日期 → onPressDate(dateString)
 * - 底部：图例（全部完成/部分完成/未完成/未到）
 *
 * 字段映射（前端字段 ↔ 数据库字段 ↔ 表）：
 *  - date              ↔ habit_record.complete_date（按天聚合）
 *  - status            ↔ COUNT(DISTINCT task_id) 等
 *  - taskCount         ↔ 计划任务数（重复规则展开后）
 *  - completedCount    ↔ COUNT(habit_record.id WHERE is_finish=true)
 */

import React, { useMemo } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { habitStyles } from '../styles';
import type { MonthCalendar, HabitCalendarDay } from '@/api/habitApi';
import { HABIT } from '@/constants/messages';

interface Props {
  data: MonthCalendar;
  onPressDate?: (date: string, day: HabitCalendarDay) => void;
}

const WEEKDAY_LABELS = ['一', '二', '三', '四', '五', '六', '日'];

export const MonthCalendarView = React.memo(function MonthCalendarView({
  data,
  onPressDate,
}: Props) {
  const { year, month, days } = data;

  // 6 行 × 7 列 = 42
  const cells = useMemo(() => days.slice(0, 42), [days]);

  return (
    <View style={habitStyles.calendarCard}>
      {/* 表头 */}
      <View style={habitStyles.weekdayRow}>
        {WEEKDAY_LABELS.map((w, i) => (
          <Text key={i} style={habitStyles.weekdayCell}>
            {w}
          </Text>
        ))}
      </View>

      {/* 42 格 */}
      <View style={habitStyles.calendarGrid}>
        {cells.map((d, idx) => {
          const dot = getStatusDot(d.status);
          return (
            <TouchableOpacity
              key={`${d.date}-${idx}`}
              style={habitStyles.dayCell}
              activeOpacity={d.status === 'future' ? 1 : 0.7}
              disabled={d.status === 'future'}
              onPress={() => onPressDate?.(d.date, d)}
            >
              <Text
                style={[
                  habitStyles.dayNumber,
                  !d.isCurrentMonth && habitStyles.dayNumberMuted,
                  d.isToday && habitStyles.dayNumberToday,
                ]}
              >
                {d.day}
              </Text>
              <Text style={habitStyles.dayDot}>{dot}</Text>
              {d.isToday && <View style={habitStyles.dayTodayBadge} />}
            </TouchableOpacity>
          );
        })}
      </View>

      {/* 图例 */}
      <View style={habitStyles.legendRow}>
        <LegendItem label={HABIT.LegendCompleted} emoji="🟢" />
        <LegendItem label={HABIT.LegendPartial} emoji="🟡" />
        <LegendItem label={HABIT.LegendMissed} emoji="🔴" />
        <LegendItem label={HABIT.LegendFuture} emoji="⚪" />
      </View>
    </View>
  );
});

function LegendItem({ label, emoji }: { label: string; emoji: string }) {
  return (
    <View style={habitStyles.legendItem}>
      <Text style={habitStyles.legendDot}>{emoji}</Text>
      <Text style={habitStyles.legendText}>{label}</Text>
    </View>
  );
}

function getStatusDot(
  status: HabitCalendarDay['status'],
): string {
  switch (status) {
    case 'completed':
      return '🟢';
    case 'partial':
      return '🟡';
    case 'missed':
      return '🔴';
    case 'future':
    case 'pending':
    default:
      return '⚪';
  }
}

// 单独导出月份切换器，便于父组件控制
export interface CalendarHeaderProps {
  year: number;
  month: number;
  onPrev: () => void;
  onNext: () => void;
  /** 是否允许向前/向后翻越太远（默认 true） */
  disableNext?: boolean;
}

export const CalendarHeader = React.memo(function CalendarHeader({
  year,
  month,
  onPrev,
  onNext,
  disableNext,
}: CalendarHeaderProps) {
  return (
    <View style={habitStyles.calendarHeader}>
      <TouchableOpacity style={habitStyles.calendarNavBtn} onPress={onPrev} activeOpacity={0.7}>
        <Text style={habitStyles.calendarNavBtnText}>‹</Text>
      </TouchableOpacity>
      <Text style={habitStyles.calendarNavTitle}>
        {year}年{month}月
      </Text>
      <TouchableOpacity
        style={[habitStyles.calendarNavBtn, disableNext && { opacity: 0.4 }]}
        onPress={onNext}
        activeOpacity={0.7}
        disabled={disableNext}
      >
        <Text style={habitStyles.calendarNavBtnText}>›</Text>
      </TouchableOpacity>
    </View>
  );
});
