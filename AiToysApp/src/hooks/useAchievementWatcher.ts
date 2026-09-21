/**
 * 勋章解锁检测 hook
 *
 * 用法：
 *   const { pendingAchievement, ackAchievement, reload } = useAchievementWatcher(childId);
 *
 *   return (
 *     <>
 *       <HomeContent />
 *       <AchievementUnlockModal
 *         achievement={pendingAchievement}
 *         onClose={ackAchievement}
 *       />
 *     </>
 *   );
 *
 * 行为：
 *  - 进入页面时拉取未查看勋章（isNew=true）
 *  - 第一个展示给用户（其余进队列）
 *  - 用户关闭后，自动展示下一个
 *  - 全部展示完后清空
 *  - 支持传入 childId 实时获取
 *  - 首次出队时同步触发本地通知（任务规范：勋章解锁通知）
 */

import { useEffect, useRef, useState, useCallback } from 'react';
import { achievementApi, type MedalItem } from '@/api/achievementApi';
import type { Achievement } from '@/types/achievement';
import { notifyMedalUnlocked } from '@/services/notification/notifiers';
import { useChildStore } from '@/store/useChildStore';

/** 将 MedalItem 转换为 Achievement 格式（兼容旧组件） */
function medalToAchievement(medal: MedalItem, userAchievementId: string): Achievement {
  return {
    id: medal.id,
    userAchievementId,
    code: medal.code,
    name: medal.name,
    description: medal.description,
    icon: medal.icon,
    category: medal.category,
    unlockedAt: medal.unlockDate || new Date().toISOString(),
    isViewed: medal.isViewed,
    isNew: medal.isNew,
  };
}

export function useAchievementWatcher(childId: number | undefined | null, autoLoad = true) {
  const [queue, setQueue] = useState<Achievement[]>([]);
  const [current, setCurrent] = useState<Achievement | null>(null);
  const [loading, setLoading] = useState(false);
  const loaded = useRef(false);
  const loadingRef = useRef(false);
  const childIdRef = useRef(childId);

  // 记录 childId 变化
  useEffect(() => {
    if (childId !== childIdRef.current) {
      childIdRef.current = childId ?? undefined;
      loaded.current = false; // 切换孩子时重新加载
      setQueue([]);
      setCurrent(null);
    }
  }, [childId]);

  const load = useCallback(async () => {
    const cid = childIdRef.current;
    if (!cid || loadingRef.current) return;

    loadingRef.current = true;
    setLoading(true);
    try {
      // 获取该孩子的已解锁勋章，筛选 isNew=true 的
      const medals = await achievementApi.getMedalList(cid);
      const newMedals = medals.filter(m => m.isNew && m.isUnlocked);

      // 转换为 Achievement 格式
      const achievements: Achievement[] = newMedals.map(medal => {
        const userAchievementId = medal.unlockDate || String(medal.id);
        return medalToAchievement(medal, userAchievementId);
      });

      setQueue(prev => {
        // 避免重复添加
        const existingIds = new Set(prev.map(a => a.userAchievementId));
        const unique = achievements.filter(a => !existingIds.has(a.userAchievementId));
        return [...prev, ...unique];
      });
    } catch {
      // 静默失败
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!autoLoad || loaded.current || !childIdRef.current) return;
    loaded.current = true;
    load();
  }, [autoLoad, load]);

  // 队列变化时自动出队
  useEffect(() => {
    if (!current && queue.length > 0) {
      const [next, ...rest] = queue;
      setCurrent(next);
      setQueue(rest);
      // 首次出队时同步触发本地通知（任务规范：勋章解锁通知）
      const childName = useChildStore.getState().currentChild?.name ?? '孩子';
      void notifyMedalUnlocked({
        medalId: next.id,
        medalName: next.name,
        medalIcon: next.icon,
        childName,
      });
    }
  }, [queue, current]);

  // 用户确认后从队列移除
  const ackAchievement = useCallback(() => {
    setCurrent(null);
  }, []);

  // 手动刷新
  const reload = useCallback(() => {
    loaded.current = false;
    setQueue([]);
    setCurrent(null);
    return load();
  }, [load]);

  return {
    pendingAchievement: current,
    ackAchievement,
    reload,
    loading,
  };
}
