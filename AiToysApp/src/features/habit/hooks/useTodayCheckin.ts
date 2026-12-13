
import { useCallback, useEffect, useState } from 'react';
import { habitApi, type TodayCheckin, type TodayTask, type CheckinResult } from '@/api/habitApi';
import { achievementApi } from '@/api/achievementApi';
import { eventBus, HabitEvents } from '@/utils/eventBusUtils';
import { useChildStore } from '@/store/useChildStore';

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
  const [loading, setLoading] = useState(true); // 初始 true 已在 constructor 阶段设定
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);
  const currentChild = useChildStore((s) => s.currentChild);

  const load = useCallback(
    async (replace: boolean) => {
      if (childId == null) {
        setLoading(false);
        return;
      }
      try {
        const result = await habitApi.getToday(childId);
        setData(replace ? result : result);
        setError(false);
      } catch {
        setError(true);
      } finally {
        setLoading(false);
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
    void load(true);
  }, [load]);

  const submitCheckin = useCallback(
    async (taskId: number): Promise<CheckinResult> => {
      // 乐观更新
      // 用对象承载回调里的快照，避免 TS 把闭包内赋值当成未发生
      const pending: { wasCompleted: boolean; taskSnapshot: TodayTask | null } = {
        wasCompleted: false,
        taskSnapshot: null,
      };
      setData((prev) => {
        if (!prev) return prev;
        const original = prev.tasks.find((t) => t.id === taskId);
        pending.taskSnapshot = original ?? null;
        pending.wasCompleted = original?.checkInStatus === 'completed';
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

      // 触发庆祝弹窗（仅当状态由 未完成 → 已完成）
      // 避免对已完成项重复点击时再次弹窗
      if (!pending.wasCompleted && pending.taskSnapshot) {
        const taskSnapshot = pending.taskSnapshot;
        const childName = currentChild?.name ?? taskSnapshot.taskName ?? '小明';
        eventBus.emit(HabitEvents.COMPLETED, {
          taskId,
          habitName: taskSnapshot.taskName,
          habitIcon: taskSnapshot.icon ?? '✨',
          childName,
          points: result.points,
          streak: result.streakDays,
          finishedAt: new Date().toISOString(),
        });

        // 检查勋章解锁（异步，不阻塞弹窗）
        if (childId) {
          achievementApi
            .checkMedalUnlocks(
              childId,
              result.streakDays ?? 1,
              (data?.completedCount ?? 0) + 1,
            )
            .then((newMedals) => {
              if (newMedals.length > 0) {
                eventBus.emit(HabitEvents.MEDAL_UNLOCKED, {
                  medals: newMedals.map((m) => ({
                    id: m.id,
                    code: m.code,
                    name: m.name,
                    icon: m.icon,
                    description: m.description,
                    category: m.category,
                  })),
                  childName,
                  streakDays: result.streakDays,
                  totalCheckins: (data?.completedCount ?? 0) + 1,
                });
              }
            })
            .catch(() => {});
        }
      }

      return result;
    },
    [childId, currentChild, data],
  );

  return { data, loading, error, refreshing, refresh, submitCheckin };
}

// 工具：从 useTodayCheckin 中取某个任务的最新状态
export function findTask(tasks: TodayTask[], id: number): TodayTask | undefined {
  return tasks.find((t) => t.id === id);
}
