
import { useEffect, useMemo, useState } from 'react';
import { useMonthCalendar } from '@/features/habit/hooks/useMonthCalendar';
import { useHabitStore } from '@/store/useHabitStore';
import { usePointsStore } from '@/store/usePointsStore';
import { useChildStore } from '@/store/useChildStore';
import { useFavoriteQuoteStore } from '@/store/useFavoriteQuoteStore';
import { habitApi, type CalendarDayStatus, type MonthCalendar } from '@/api/habitApi';
import { weekKeyOf, weekDays, prevWeekStartKey, todayKey, addDays } from '../utils/date';
import type { WeeklyReportInput, WeekMedal, EmotionDist } from '../types';

/** 取当月 + 上一月（用于跨月） */
function monthOfDate(date: Date): { year: number; month: number } {
  return { year: date.getFullYear(), month: date.getMonth() + 1 };
}

export function useWeeklyReportData(childId?: number | null) {
  const today = new Date();
  const wk = weekKeyOf(today);
  const monday = new Date(wk);
  const sunday = addDays(monday, 6);
  const lastWeekMonday = addDays(monday, -7);
  const lastWeekSunday = addDays(monday, -1);

  const curMonth = monthOfDate(monday);
  const lastMonth = monthOfDate(lastWeekSunday);

  // 当月日历（已有 useMonthCalendar）
  const cur = useMonthCalendar(childId);

  // 上月日历（异步拉取，避免阻塞首屏）
  const [lastMonthCalendar, setLastMonthCalendar] = useState<MonthCalendar | null>(null);
  useEffect(() => {
    if (!childId) {
      setLastMonthCalendar(null);
      return;
    }
    let cancelled = false;
    habitApi
      .getMonthCalendar(lastMonth.year, lastMonth.month, childId)
      .then((cal) => {
        if (!cancelled) setLastMonthCalendar(cal);
      })
      .catch(() => {
        if (!cancelled) setLastMonthCalendar(null);
      });
    return () => {
      cancelled = true;
    };
  }, [childId, lastMonth.year, lastMonth.month]);

  // 习惯任务数（用于 daily total 估算）
  const tasks = useHabitStore((s) => s.tasks);

  // 积分账户
  const pointsAccount = usePointsStore((s) => s.account);

  // 孩子
  const currentChild = useChildStore((s) => s.currentChild);

  // 本周被收藏的对话（按 markedAt 倒序，过滤掉非本周的）
  // 直接选 byChild（稳定引用），避免 selector 内部 slice+sort 触发无限循环
  const allQuotesByChild = useFavoriteQuoteStore((s) => s.byChild);
  const allFavorites = useMemo(() => {
    if (childId == null) return [];
    const list = allQuotesByChild[childId] ?? [];
    return [...list].sort((a, b) => (a.markedAt < b.markedAt ? 1 : -1));
  }, [allQuotesByChild, childId]);
  const favoritesThisWeek = useMemo(() => {
    const mondayMs = new Date(monday).getTime();
    return allFavorites
      .filter((q) => new Date(q.markedAt).getTime() >= mondayMs)
      .slice(0, 10);
  }, [allFavorites, monday]);

  // 本周情绪历史（用于 trend chart）
  const [emotionHistory, setEmotionHistory] = useState<
    { emotionType: string; recordedAt: string }[]
  >([]);
  useEffect(() => {
    if (!childId) return;
    let cancelled = false;
    (async () => {
      try {
        const { emotionApi } = await import('@/api/habitApi');
        const all = await emotionApi.list(childId);
        if (cancelled) return;
        const mondayMs = new Date(monday).getTime();
        const filtered = (all || []).filter(
          (r) => new Date(r.recordedAt).getTime() >= mondayMs,
        );
        setEmotionHistory(filtered);
      } catch {
        if (!cancelled) setEmotionHistory([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [childId, monday]);

  const input = useMemo<WeeklyReportInput | null>(() => {
    if (!childId || !cur.data) return null;

    const dueToday = tasks.filter((t) => t.status === 1).length || 3;

    // ====== 本周 7 天 ======
    const days = weekDays(wk);
    const dailyRates = days.map((d) => {
      const key = todayKey(d);
      // 本周日未来日子按已完成/应做比例估算（默认 70%）
      const isFuture = key > todayKey();
      const dayInfo = cur.data!.days.find((x) => x.date === key);
      let status: CalendarDayStatus = dayInfo?.status ?? (isFuture ? 'future' : 'pending');
      const total = dueToday;
      let completed = 0;
      if (status === 'completed') completed = total;
      else if (status === 'partial') completed = Math.max(1, Math.floor(total * 0.5));
      else if (status === 'missed') completed = 0;
      else if (isFuture) completed = 0;
      else completed = Math.floor(total * 0.3);
      const rate = total === 0 ? 0 : Math.round((completed / total) * 100);
      return { rate, completed, total };
    });

    const weeklyRate = Math.round(
      dailyRates.reduce((s, d) => s + d.rate, 0) / dailyRates.length,
    );

    // ====== 上周数据（mock seed） ======
    const lastWeekKey = prevWeekStartKey(wk);
    const seed = (childId * 7 + hash(lastWeekKey)) % 100;
    const lastWeekRate = Math.max(20, Math.min(95, weeklyRate - 5 + ((seed % 30) - 15)));
    const lastWeekDailyRates = Array.from({ length: 7 }, (_, i) => {
      const d = addDays(lastWeekMonday, i);
      const key = todayKey(d);
      const dayInfo = lastMonthCalendar?.days.find((x) => x.date === key);
      const status: CalendarDayStatus = dayInfo?.status ?? 'pending';
      const total = dueToday;
      let completed = 0;
      if (status === 'completed') completed = total;
      else if (status === 'partial') completed = Math.max(1, Math.floor(total * 0.5));
      else completed = status === 'missed' ? 0 : Math.floor(total * 0.4);
      return { rate: total === 0 ? 0 : Math.round((completed / total) * 100), completed, total };
    });
    const lastWeekCompletedHabits = lastWeekDailyRates.reduce((s, d) => s + d.completed, 0);

    // ====== 累计积分 / 本周获得 ======
    const totalPoints = pointsAccount?.totalPoints ?? 200;
    const weeklyPoints = Math.round(POINTS_PER_TASK * dailyRates.reduce((s, d) => s + d.completed, 0));

    // ====== 连续打卡天数 ======
    const streakDays = computeStreak(dailyRates, cur.data.days, monday, today);

    // ====== 勋章（mock 一两条） ======
    const newMedals: WeekMedal[] = mockMedals(seed);

    // ====== 对话条数 ======
    const dialogueCount = 5 + (seed % 18);

    // ====== 情绪分布 ======
    const emotionDist = mockEmotionDist(seed);

    return {
      childId,
      childName: currentChild?.name,
      weeklyRate,
      lastWeekRate,
      dailyRates,
      streakDays,
      weeklyPoints,
      totalPoints,
      dialogueCount,
      newMedals,
      emotionDist,
      lastWeekCompletedHabits,
      favorites: favoritesThisWeek,
    };
  }, [childId, currentChild?.name, cur.data, pointsAccount?.totalPoints, tasks, favoritesThisWeek]);

  return { input, emotionHistory };
}

// ======== helpers ========

const POINTS_PER_TASK = 10;

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

/**
 * 计算 streakDays（从今天往前数连续完成天数）
 */
function computeStreak(
  dailyRates: { rate: number; completed: number; total: number }[],
  monthDays: { date: string; status: CalendarDayStatus; isCurrentMonth: boolean }[],
  monday: Date,
  today: Date,
): number {
  let streak = 0;
  const cur = new Date(today);
  cur.setHours(0, 0, 0, 0);
  // 跳过今天（如果今天还没打卡），从昨天开始
  while (true) {
    const key = todayKey(cur);
    const info = monthDays.find((d) => d.date === key);
    if (!info) break;
    if (info.status === 'completed') {
      streak++;
    } else if (info.status === 'partial') {
      streak++; // partial 也算
    } else {
      if (key === todayKey()) {
        // 今天不计入断签
      } else {
        break;
      }
    }
    cur.setDate(cur.getDate() - 1);
    if (cur < monday && streak === 0) break;
  }
  // 至少 1 天
  return Math.max(1, streak || (dailyRates[dailyRates.length - 1].rate > 0 ? 1 : 0));
}

function mockMedals(seed: number): WeekMedal[] {
  const all: WeekMedal[] = [
    { icon: '🌈', name: '坚持7天勋章' },
    { icon: '📚', name: '阅读小达人勋章' },
    { icon: '💧', name: '每天喝水平安' },
    { icon: '🧹', name: '家务小帮手' },
    { icon: '🎨', name: '创意艺术家' },
    { icon: '🏃', name: '运动小达人' },
  ];
  const n = (seed % 3); // 0..2 枚
  const list: WeekMedal[] = [];
  for (let i = 0; i < n; i++) list.push(all[(seed + i) % all.length]);
  return list;
}

function mockEmotionDist(seed: number): EmotionDist[] {
  const all: EmotionDist[] = [
    { emotion: 'happy', count: 3 + ((seed + 1) % 4) },
    { emotion: 'calm', count: 1 + ((seed + 2) % 3) },
    { emotion: 'sad', count: ((seed + 3) % 2) },
    { emotion: 'angry', count: ((seed + 5) % 2) },
    { emotion: 'scared', count: 0 },
  ];
  return all;
}