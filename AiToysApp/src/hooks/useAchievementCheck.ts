/**
 * 打卡完成时触发勋章检测 hook
 *
 * 用法：
 * ```tsx
 * // 在打卡页面或打卡成功后调用
 * const { triggerAchievementCheck, refAchievementReload } = useAchievementCheck(childId);
 *
 * // 打卡成功后
 * const handleCheckIn = async () => {
 *   await checkIn(taskId);
 *   await triggerAchievementCheck(); // 触发后端检查新解锁
 *   refAchievementReload?.(); // 通知首页刷新勋章弹窗
 * };
 * ```
 *
 * 注意：
 * - 真实场景由后端定时任务检测并写入 user_achievement (is_viewed=false)
 * - 前端仅负责触发检测（通知后端）和通知首页刷新
 * - 此 hook 提供了 mock 逻辑，待后端接入时可替换
 */

import { useCallback, useEffect, useRef } from 'react';
import { achievementApi } from '@/api/achievementApi';
import { apiClient } from '@/api/clientApi';

interface AchievementCheckResult {
  /** 是否有新解锁 */
  hasNewUnlock: boolean;
  /** 新解锁的勋章数量 */
  newCount: number;
}

/**
 * 触发后端检查新解锁的勋章
 *
 * 真实接口：POST /children/{childId}/achievements/check
 * 后端检测完成后写入 user_achievement (is_viewed=false)
 *
 * Mock 逻辑：直接返回已解锁的勋章（演示用）
 */
async function checkAndUnlockAchievements(
  childId: number,
): Promise<AchievementCheckResult> {
  try {
    // 真实场景调用后端检查接口
    // await apiClient.post(`/children/${childId}/achievements/check`);

    // Mock：返回已解锁的勋章数量（实际由后端计算）
    const medals = await achievementApi.getMedalList(childId);
    const newMedals = medals.filter(m => m.isNew && m.isUnlocked);

    return {
      hasNewUnlock: newMedals.length > 0,
      newCount: newMedals.length,
    };
  } catch {
    return { hasNewUnlock: false, newCount: 0 };
  }
}

export function useAchievementCheck(
  childId: number | undefined | null,
) {
  const achievementReloadRef = useRef<(() => void) | null>(null);
  const lastCheckTime = useRef<number>(0);

  /**
   * 打卡完成后调用此方法触发勋章检测
   *
   * @param options.onNewUnlock 新解锁时的回调（可选）
   * @returns 是否有新解锁
   */
  const triggerAchievementCheck = useCallback(
    async (options?: {
      onNewUnlock?: (count: number) => void;
    }): Promise<AchievementCheckResult> => {
      if (!childId) {
        return { hasNewUnlock: false, newCount: 0 };
      }

      // 防抖：5秒内不重复检查
      const now = Date.now();
      if (now - lastCheckTime.current < 5000) {
        return { hasNewUnlock: false, newCount: 0 };
      }
      lastCheckTime.current = now;

      const result = await checkAndUnlockAchievements(childId);

      if (result.hasNewUnlock) {
        // 通知首页刷新勋章弹窗
        achievementReloadRef.current?.();

        // 调用回调
        options?.onNewUnlock?.(result.newCount);
      }

      return result;
    },
    [childId],
  );

  /**
   * 注册首页的刷新函数（由首页调用）
   */
  const registerAchievementReload = useCallback((reloadFn: () => void) => {
    achievementReloadRef.current = reloadFn;
    return () => {
      achievementReloadRef.current = null;
    };
  }, []);

  return {
    triggerAchievementCheck,
    registerAchievementReload,
  };
}
