
import { useEffect, useMemo, useState } from 'react';
import { useMonthCalendar } from '@/features/habit/hooks/useMonthCalendar';
import { useHabitStore } from '@/store/useHabitStore';
import { usePointsStore } from '@/store/usePointsStore';
import { useChildStore } from '@/store/useChildStore';
import { useFavoriteQuoteStore } from '@/store/useFavoriteQuoteStore';
import { habitApi, type CalendarDayStatus, type MonthCalendar } from '@/api/habitApi';
import { achievementApi } from '@/api/achievementApi';
import { sessionApi } from '@/api/aiChatApi';
import { weekKeyOf, weekDays, todayKey, addDays } from '../utils/date';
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
  // 本周新勋章与对话数（来自远端）
  const [newMedals, setNewMedals] = useState<WeekMedal[]>([]);
  const [dialogueCount, setDialogueCount] = useState(0);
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
      try {
        const medals = await achievementApi.getMedalList(childId);
        if (cancelled) return;
        const mondayMs = new Date(monday).getTime();
        setNewMedals(
          medals
            .filter((m) => m.isUnlocked && m.unlockDate && new Date(m.unlockDate).getTime() >= mondayMs)
            .map((m) => ({ icon: m.icon, name: m.name })),
        );
      } catch {
        if (!cancelled) setNewMedals([]);
      }
      try {
        const sessions = await sessionApi.getChildSessions(childId, 100);
        if (cancelled) return;
        const mondayMs = new Date(monday).getTime();
        setDialogueCount(
          sessions.filter((s) => new Date(s.createdAt).getTime() >= mondayMs).length,
        );
      } catch {
        if (!cancelled) setDialogueCount(0);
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

    // ====== 上周数据 ======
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
    const lastWeekRate = Math.round(
      lastWeekDailyRates.reduce((s, d) => s + d.rate, 0) / lastWeekDailyRates.length,
    );

    // ====== 累计积分 / 本周获得 ======
    const totalPoints = pointsAccount?.totalPoints ?? 0;
    const weeklyPoints = Math.round(POINTS_PER_TASK * dailyRates.reduce((s, d) => s + d.completed, 0));

    // ====== 连续打卡天数 ======
    const streakDays = computeStreak(dailyRates, cur.data.days, monday, today);

    // ====== 情绪分布 ======
    const emotionDist = buildEmotionDist(emotionHistory);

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
  }, [childId, currentChild?.name, cur.data, pointsAccount?.totalPoints, tasks, favoritesThisWeek, emotionHistory, newMedals, dialogueCount, lastMonthCalendar]);

  return { input, emotionHistory };
}

// ======== helpers ========

const POINTS_PER_TASK = 10;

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

/** 情绪记录聚合为分布 */
function buildEmotionDist(
  history: { emotionType: string; recordedAt: string }[],
): EmotionDist[] {
  const keys: EmotionDist['emotion'][] = ['happy', 'calm', 'sad', 'angry', 'scared'];
  const counts = new Map<string, number>();
  for (const r of history) {
    counts.set(r.emotionType, (counts.get(r.emotionType) ?? 0) + 1);
  }
  return keys.map((emotion) => ({ emotion, count: counts.get(emotion) ?? 0 }));
}