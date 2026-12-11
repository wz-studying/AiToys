
import { useCallback, useEffect, useRef } from 'react';
import { achievementApi } from '@/api/achievementApi';
import { apiClient } from '@/api/clientApi';

interface AchievementCheckResult {
  /** 是否有新解锁 */
  hasNewUnlock: boolean;
  /** 新解锁的勋章数量 */
  newCount: number;
}

async function checkAndUnlockAchievements(
  childId: number,
): Promise<AchievementCheckResult> {
  try {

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
