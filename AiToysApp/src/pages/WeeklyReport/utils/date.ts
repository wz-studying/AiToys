/**
 * 周报日期工具
 *
 * 本周 = 周一到周日（中国常见）
 * 提供：
 *  - weekKeyOf(date) → 本周的 weekStart (YYYY-MM-DD)
 *  - formatRange(weekStart, weekEnd)
 *  - prevWeekStart(weekStart)
 *  - 7 天日期数组
 */

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function todayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = `${date.getMonth() + 1}`.padStart(2, '0');
  const d = `${date.getDate()}`.padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** 周一视为一周第一天（weekday=0..6，周一=0，周日=6） */
export function toMondayIndex(date: Date): number {
  const w = date.getDay();
  return (w + 6) % 7;
}

/** 传入任意日期，返回其所在周的周一 00:00:00 */
export function startOfWeek(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  const offset = toMondayIndex(d);
  d.setDate(d.getDate() - offset);
  return d;
}

/** 本周的 weekStart (YYYY-MM-DD) */
export function weekKeyOf(date = new Date()): string {
  return todayKey(startOfWeek(date));
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * MS_PER_DAY);
}

export function prevWeekStartKey(weekStart: string): string {
  const d = new Date(weekStart);
  return todayKey(addDays(d, -7));
}

export function nextWeekStartKey(weekStart: string): string {
  const d = new Date(weekStart);
  return todayKey(addDays(d, 7));
}

/** 一周 7 天日期数组（周一开始） */
export function weekDays(weekStart: string): Date[] {
  const d = new Date(weekStart);
  return Array.from({ length: 7 }, (_, i) => addDays(d, i));
}

/** 周一~周日 label 数组 */
export const WEEKDAY_LABELS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'] as const;

export function formatRange(weekStart: string, weekEnd: string): string {
  const [, sm] = weekStart.split('-');
  const [ed, em, edd] = weekEnd.split('-');
  return sm === em ? `${ed}.${sm}.${Number(weekStart.slice(8))} - ${ed}.${em}.${Number(edd)}` : `${weekStart} - ${weekEnd}`;
}

export function parseWeekKey(weekKey: string): { year: number; month: number; day: number } {
  const [y, m, d] = weekKey.split('-').map(Number);
  return { year: y, month: m, day: d };
}

export function weekEndKeyOf(weekStart: string): string {
  return todayKey(addDays(new Date(weekStart), 6));
}