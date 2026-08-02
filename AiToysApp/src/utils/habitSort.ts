/**
 * 习惯智能排序工具
 *
 * 排序规则（按优先级降序）：
 *   1. 已完成 → 排到最后
 *   2. 紧急度标签：
 *      - 🔔 该做了（已到计划时间 或 已过时间）
 *      - ⏰ 马上到（计划时间 ≤ 30 分钟内）
 *      - 普通（其他）
 *   3. 计划时间升序（越早越靠前）
 *
 * 用法：
 *   import { habitSortByUrgency, getHabitUrgency, UrgencyLevel } from '@/utils/habitSort';
 *   const sorted = habitSortByUrgency(todayHabits);
 *   const level = getHabitUrgency('07:30');           // 当前时间决定
 *   const level = getHabitUrgency('07:30', new Date()); // 可指定时间（便于测试）
 */

export type UrgencyLevel = 'now' | 'soon' | 'normal';

export interface HabitWithTime {
  id: string;
  time?: string;       // 'HH:mm'
  status?: 'done' | 'todo';
}

/** 把 'HH:mm' 转成今天的分钟数（0-1440） */
function toMinutes(time: string | undefined): number | null {
  if (!time) return null;
  const m = /^(\d{1,2}):(\d{2})$/.exec(time);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h < 0 || h > 23 || min < 0 || min > 59) return null;
  return h * 60 + min;
}

/**
 * 计算单个习惯的紧急度
 * @param time 习惯计划时间 'HH:mm'
 * @param now 当前时间（默认 new Date()）
 */
export function getHabitUrgency(
  time: string | undefined,
  now: Date = new Date(),
): UrgencyLevel {
  const targetMin = toMinutes(time);
  if (targetMin == null) return 'normal';

  const curMin = now.getHours() * 60 + now.getMinutes();
  const diff = targetMin - curMin;

  // 已到时间（包含超时 60 分钟内仍算「该做了」）
  if (diff <= 0 && diff > -60) return 'now';
  // 30 分钟内到
  if (diff > 0 && diff <= 30) return 'soon';
  return 'normal';
}

/** 紧急度排序权重：now(0) < soon(1) < normal(2) */
const URGENCY_WEIGHT: Record<UrgencyLevel, number> = {
  now: 0,
  soon: 1,
  normal: 2,
};

/**
 * 按时间紧急度对习惯列表排序
 * 已完成的会沉到底部；进行中按紧急度 + 时间正序。
 */
export function habitSortByUrgency<T extends HabitWithTime>(
  habits: T[],
  now: Date = new Date(),
): T[] {
  return habits.slice().sort((a, b) => {
    // 已完成 → 始终在底部
    if (a.status === 'done' && b.status !== 'done') return 1;
    if (b.status === 'done' && a.status !== 'done') return -1;

    // 已完成之间按完成时间倒序（最近完成的在最上）
    if (a.status === 'done' && b.status === 'done') return 0;

    // 按紧急度
    const ua = URGENCY_WEIGHT[getHabitUrgency(a.time, now)];
    const ub = URGENCY_WEIGHT[getHabitUrgency(b.time, now)];
    if (ua !== ub) return ua - ub;

    // 紧急度相同 → 按计划时间升序
    const ma = toMinutes(a.time) ?? 9999;
    const mb = toMinutes(b.time) ?? 9999;
    return ma - mb;
  });
}

/**
 * 给紧急度对应的展示标签
 *  - now  → { emoji: '🔔', text: '该做了' }
 *  - soon → { emoji: '⏰', text: '马上到' }
 *  - normal → null
 */
export function getUrgencyLabel(level: UrgencyLevel): {
  emoji: string;
  text: string;
} | null {
  if (level === 'now') return { emoji: '🔔', text: '该做了' };
  if (level === 'soon') return { emoji: '⏰', text: '马上到' };
  return null;
}