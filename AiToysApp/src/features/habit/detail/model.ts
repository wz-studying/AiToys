import type { HabitCalendarDay } from '@/api/habitApi';

export const WEEKDAY_LABELS = ['日', '一', '二', '三', '四', '五', '六'];

export type TaskState = 'active' | 'paused' | 'completed' | 'expired';

export type StatusBadgeType = 'success' | 'warning' | 'danger' | 'info';

export const STATUS_LABEL: Record<TaskState, { text: string; type: StatusBadgeType }> = {
  active: { text: '进行中', type: 'success' },
  paused: { text: '已暂停', type: 'warning' },
  completed: { text: '已完成', type: 'info' },
  expired: { text: '已过期', type: 'danger' },
};

function pad2(n: number): string {
  return `${n}`.padStart(2, '0');
}

export function dateKey(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function todayKey(): string {
  return dateKey(new Date());
}

export function mapStatus(status?: 1 | 2 | 3): TaskState {
  if (status === 2) return 'paused';
  if (status === 3) return 'expired';
  return 'active';
}

export function frequencyLabel(repeatType?: 1 | 2 | 3): string {
  switch (repeatType) {
    case 2:
      return '每周';
    case 3:
      return '每月';
    default:
      return '每天';
  }
}

export function formatRemindTime(t?: string | null): string {
  if (!t) return '';
  return t.length >= 5 ? t.slice(0, 5) : t;
}

export function pickHabitEmoji(taskName: string): string {
  return taskName.match(/^\p{Emoji}/u)?.[0] ?? '📌';
}

export interface MonthStats {
  completed: number;
  total: number;
  rate: number;
  longest: number;
}

/** 只统计本月已过去的日期，未来日期不计入分母 */
export function computeMonthStats(days: HabitCalendarDay[]): MonthStats {
  const today = todayKey();
  const past = days.filter((d) => d.isCurrentMonth && d.date <= today);
  const completed = past.filter((d) => d.status === 'completed').length;
  const total = past.length;
  const rate = total === 0 ? 0 : Math.round((completed / total) * 100);

  let longest = 0;
  let cur = 0;
  for (const d of past) {
    if (d.status === 'completed') {
      cur += 1;
      if (cur > longest) longest = cur;
    } else {
      cur = 0;
    }
  }

  return { completed, total, rate, longest };
}

/** 从今天往回数连续完成天数 */
export function computeStreak(days: HabitCalendarDay[]): number {
  const byDate = new Map(days.map((d) => [d.date, d]));
  const cursor = new Date();
  let n = 0;
  while (true) {
    const day = byDate.get(dateKey(cursor));
    if (!day || day.status !== 'completed') break;
    n += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return n;
}

export type CalendarCellStatus = 'completed' | 'partial' | 'missed' | 'pending' | 'future';

export interface CalendarCell {
  date: Date;
  key: string;
  day: number;
  isCurrentMonth: boolean;
  isToday: boolean;
  status: CalendarCellStatus;
}

/** 补齐 6 行网格：上月末 + 本月 + 下月初 */
export function buildMonthGrid(year: number, month: number, days: HabitCalendarDay[]): CalendarCell[] {
  const byDate = new Map(days.map((d) => [d.date, d]));
  const firstDay = new Date(year, month - 1, 1);
  const startWeekday = firstDay.getDay();
  const today = todayKey();
  const start = new Date(year, month - 1, 1 - startWeekday);

  const cells: CalendarCell[] = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const key = dateKey(d);
    const apiDay = byDate.get(key);
    cells.push({
      date: d,
      key,
      day: d.getDate(),
      isCurrentMonth: d.getMonth() === month - 1,
      isToday: key === today,
      status: apiDay?.status ?? (key > today ? 'future' : 'pending'),
    });
  }
  return cells;
}
