/**
 * useWeekComparison
 *
 * 计算本周 vs 上周 完成率对比
 *
 * 用法：
 *   const { thisWeek, lastWeek, change, verdict } = useWeekComparison(childId);
 *
 * 返回：
 *   thisWeek: 本周完成率 0-100
 *   lastWeek: 上周完成率 0-100
 *   change: 差值（正数=进步，负数=退步，0=持平）
 *   verdict: 'improve' | 'same' | 'decline'
 *   loading: 是否加载中
 */

import { useMemo } from 'react';
import { useMonthCalendar } from './useMonthCalendar';
import type { HabitCalendarDay, CalendarDayStatus } from '@/api/habitApi';

export interface WeekComparison {
  thisWeek: number;   // 本周完成率 0-100
  lastWeek: number;   // 上周完成率 0-100
  change: number;     // 差值（正=进步，负=退步，0=持平）
  verdict: 'improve' | 'same' | 'decline';
  loading: boolean;
}

function weekNumberOfMonth(year: number, month: number, day: number): number {
  // 每月的第1周从该月1号所在的那一周开始
  // 1月1日 = 第1周
  // 返回 1-based 周号
  const firstDayOfMonth = new Date(year, month - 1, 1);
  // 该月1号是第几周（以1月1日为第1周起点）
  // dayOfYear = (前面月份天数) + day
  const daysBefore = [0, 31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30];
  const isLeap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  if (isLeap(year)) daysBefore[2] = 29;
  const dayOfYear = daysBefore.slice(0, month - 1).reduce((a, b) => a + b, 0) + day;
  // 第1周 = dayOfYear 从 1 开始的7天
  return Math.ceil(dayOfYear / 7);
}

function weekCompletionRate(days: HabitCalendarDay[]): number {
  const currentMonthDays = days.filter((d) => d.isCurrentMonth);
  if (currentMonthDays.length === 0) return 0;
  const completed = currentMonthDays.filter(
    (d) => d.status === 'completed' || d.status === 'partial',
  ).length;
  return Math.round((completed / currentMonthDays.length) * 100);
}

function weekCompletionRateFromDays(days: HabitCalendarDay[], weekNum: number): number {
  const weekDays = days.filter((d) => {
    if (!d.isCurrentMonth || d.status === 'future') return false;
    const date = new Date(d.date);
    return weekNumberOfMonth(date.getFullYear(), date.getMonth() + 1, date.getDate()) === weekNum;
  });
  if (weekDays.length === 0) return 0;
  const completed = weekDays.filter(
    (d) => d.status === 'completed' || d.status === 'partial',
  ).length;
  return Math.round((completed / weekDays.length) * 100);
}

function weekNumberFromDate(date: Date): number {
  return weekNumberOfMonth(date.getFullYear(), date.getMonth() + 1, date.getDate());
}

export function useWeekComparison(childId?: number | null): WeekComparison {
  const now = new Date();
  const thisWeekNum = weekNumberFromDate(now);

  // 复用 useMonthCalendar 加载当月日历（已经有 mock 数据）
  const { data, loading } = useMonthCalendar(childId);

  return useMemo(() => {
    if (!data) {
      return { thisWeek: 0, lastWeek: 0, change: 0, verdict: 'same', loading: true };
    }

    const days = data.days;
    const thisWeek = weekCompletionRateFromDays(days, thisWeekNum);
    const lastWeekNum = thisWeekNum - 1;
    const lastWeek = lastWeekNum > 0 ? weekCompletionRateFromDays(days, lastWeekNum) : 0;

    const change = thisWeek - lastWeek;
    const verdict = change > 0 ? 'improve' : change < 0 ? 'decline' : 'same';

    return { thisWeek, lastWeek, change, verdict, loading };
  }, [data, thisWeekNum, loading]);
}
