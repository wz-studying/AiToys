/**
 * useTodayCheckin
 *
 * 今日打卡数据 Hook
 * - 调用 habitApi.getToday
 * - 提交打卡后刷新（optimistic update：先把状态置为 completed，再调 API）
 *
 * 数据源：api/habitApi.ts → habitApi.getToday
 */

import { useCallback, useEffect, useState } from 'react';
import { habitApi, type TodayCheckin, type TodayTask, type CheckinResult } from '@/api/habitApi';

export interface UseTodayCheckinResult {
  data: TodayCheckin | null;
  loading: boolean;
  error: boolean;
  refreshing: boolean;
  /** 刷新（替换） */
  refresh: () => Promise<void>;
  /** 提交打卡（乐观更新 + API 调用） */
  submitCheckin: (taskId: number) => Promise<CheckinResult>;
}

export function useTodayCheckin(childId?: number | null): UseTodayCheckinResult {
  const [data, setData] = useState<TodayCheckin | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);

  const load = useCallback(
    async (replace: boolean) => {
      try {
        const result = await habitApi.getToday(childId ?? undefined);
        setData(replace ? result : result);
        setError(false);
      } catch {
        setError(true);
      }
    },
    [childId],
  );

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await load(true);
    setRefreshing(false);
  }, [load]);

  useEffect(() => {
    setLoading(true);
    load(true).finally(() => setLoading(false));
  }, [load]);

  const submitCheckin = useCallback(
    async (taskId: number): Promise<CheckinResult> => {
      // 乐观更新
      setData((prev) => {
        if (!prev) return prev;
        const tasks = prev.tasks.map((t) =>
          t.id === taskId
            ? { ...t, checkInStatus: 'completed' as const, completedAt: new Date().toISOString() }
            : t,
        );
        const completedCount = tasks.filter((t) => t.checkInStatus === 'completed').length;
        return {
          ...prev,
          tasks,
          completedCount,
          completionRate: tasks.length === 0 ? 0 : completedCount / tasks.length,
        };
      });

      const result = await habitApi.checkin({ taskId, childId: childId ?? undefined });
      // 实际接口返回后再次同步（防止 mock 与真实积分差异）
      setData((prev) => {
        if (!prev) return prev;
        const tasks = prev.tasks.map((t) =>
          t.id === taskId
            ? { ...t, rewardPoints: result.points ?? t.rewardPoints }
            : t,
        );
        return { ...prev, tasks };
      });
      return result;
    },
    [childId],
  );

  return { data, loading, error, refreshing, refresh, submitCheckin };
}

// 工具：从 useTodayCheckin 中取某个任务的最新状态
export function findTask(tasks: TodayTask[], id: number): TodayTask | undefined {
  return tasks.find((t) => t.id === id);
}
