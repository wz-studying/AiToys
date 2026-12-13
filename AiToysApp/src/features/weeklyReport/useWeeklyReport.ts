import { useCallback, useEffect, useMemo, useState } from 'react';

import {
  weeklyStatsApi,
  formatYMD,
  formatWeekRange,
  FALLBACK_ENCOURAGEMENTS,
  getWeekStart,
  type DayStats,
  type WeeklyStats,
} from '@/api/weeklyStatsApi';
import { pointsApi } from '@/api/pointsApi';
import { useChildStore } from '@/store';

function pickFallbackEncouragement(): string {
  return FALLBACK_ENCOURAGEMENTS[Math.floor(Math.random() * FALLBACK_ENCOURAGEMENTS.length)];
}

/** 周报数据装载：周切换、勋章/积分合并、激励语兜底 */
export function useWeeklyReport() {
  const { currentChild, children, fetchChildren, selectChild } = useChildStore();

  const [weekStart, setWeekStart] = useState<Date>(getWeekStart());
  const [stats, setStats] = useState<WeeklyStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [switchingWeek, setSwitchingWeek] = useState(false);
  const [encouragement, setEncouragement] = useState<string>(pickFallbackEncouragement);

  const childId = currentChild?.id;
  const childName = currentChild?.childName;

  useEffect(() => {
    fetchChildren();
  }, [fetchChildren]);

  useEffect(() => {
    if (!currentChild && children.length > 0) selectChild(children[0].id);
  }, [currentChild, children, selectChild]);

  const loadStats = useCallback(
    async (week: Date) => {
      if (!childId) return;
      setLoading(true);
      setSwitchingWeek(true);
      try {
        const [data, achievements, weeklyPoints, enc] = await Promise.all([
          weeklyStatsApi.getWeeklyStats(childId, formatYMD(week), childName || '小星星'),
          weeklyStatsApi.getWeeklyAchievements(childId, formatYMD(week)),
          pointsApi.getWeeklyPoints(childId, formatYMD(week)),
          weeklyStatsApi.getRandomEncouragement(),
        ]);
        if (data) {
          data.achievementUnlocked = achievements;
          data.pointsEarned = weeklyPoints > 0 ? weeklyPoints : data.pointsEarned;
        }
        setStats(data);
        setEncouragement(enc ?? pickFallbackEncouragement());
      } catch {
        setEncouragement(pickFallbackEncouragement());
      } finally {
        setLoading(false);
        setSwitchingWeek(false);
      }
    },
    [childId, childName],
  );

  useEffect(() => {
    if (childId) loadStats(weekStart);
  }, [childId, weekStart, loadStats]);

  const weekEnd = useMemo(() => {
    const d = new Date(weekStart);
    d.setDate(d.getDate() + 6);
    return d;
  }, [weekStart]);

  const weekRangeText = useMemo(
    () => `${weekStart.getFullYear()}年${formatWeekRange(weekStart, weekEnd)}`,
    [weekStart, weekEnd],
  );

  /** 补齐 7 天，缺口用空数据占位 */
  const weekDays = useMemo(() => {
    const arr: DayStats[] = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(weekStart);
      d.setDate(d.getDate() + i);
      const date = formatYMD(d);
      const found = stats?.dailyStats?.find((s) => s.date === date);
      arr.push(found || { date, habitDone: 0, habitTotal: 0, emotionType: undefined });
    }
    return arr;
  }, [stats, weekStart]);

  const hasAnyData =
    !!stats &&
    ((stats.dailyStats?.length ?? 0) > 0 ||
      stats.pointsEarned > 0 ||
      (stats.habitCompletionRate ?? 0) > 0);

  const goCurrentWeek = useCallback(() => setWeekStart(getWeekStart()), []);

  return {
    currentChild,
    weekStart,
    setWeekStart,
    stats,
    loading,
    switchingWeek,
    encouragement,
    weekRangeText,
    weekDays,
    hasAnyData,
    goCurrentWeek,
  };
}
