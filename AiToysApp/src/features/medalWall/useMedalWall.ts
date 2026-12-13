import { useCallback, useEffect, useRef, useState } from 'react';

import { achievementApi, type MedalItem } from '@/api/achievementApi';
import type { AchievementCategory } from '@/types/achievement';
import { useChildStore } from '@/store';

/** 勋章墙数据：加载、分类过滤、未读标记、庆祝弹窗触发 */
export function useMedalWall() {
  const { currentChild } = useChildStore();

  const [medals, setMedals] = useState<MedalItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeCategory, setActiveCategory] = useState<AchievementCategory | 'all'>('all');
  const [selectedMedal, setSelectedMedal] = useState<MedalItem | null>(null);
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [celebrationMedal, setCelebrationMedal] = useState<MedalItem | null>(null);

  const hasShownCelebration = useRef(false);

  const load = useCallback(async () => {
    if (!currentChild?.id) return;
    try {
      const data = await achievementApi.getMedalList(currentChild.id);
      setMedals(data);

      if (!hasShownCelebration.current) {
        const newUnlocked = data.find((m) => m.isNew && m.isUnlocked);
        if (newUnlocked) {
          setCelebrationMedal(newUnlocked);
          hasShownCelebration.current = true;
        }
      }
    } catch (error) {
      console.error('[MedalWall] load error:', error);
    }
  }, [currentChild?.id]);

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, [load]);

  const refresh = useCallback(async () => {
    hasShownCelebration.current = false;
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  /** 查看后标记已读，本地同步 isNew/isViewed */
  const markViewed = useCallback(
    (medal: MedalItem) => {
      if (!medal.isNew || !medal.isUnlocked) return;
      const row = medals.find((m) => m.id === medal.id && m.isUnlocked);
      if (row?.userAchievementId == null) return;
      achievementApi.markViewed(row.userAchievementId);
      setMedals((prev) =>
        prev.map((m) => (m.id === medal.id ? { ...m, isNew: false, isViewed: true } : m)),
      );
    },
    [medals],
  );

  const openMedal = useCallback(
    (medal: MedalItem) => {
      setSelectedMedal(medal);
      setDetailModalVisible(true);
      markViewed(medal);
    },
    [markViewed],
  );

  const closeDetail = useCallback(() => {
    setDetailModalVisible(false);
    setSelectedMedal(null);
  }, []);

  const closeCelebration = useCallback(() => {
    if (celebrationMedal) markViewed(celebrationMedal);
    setCelebrationMedal(null);
  }, [celebrationMedal, markViewed]);

  const filteredMedals =
    activeCategory === 'all' ? medals : medals.filter((m) => m.category === activeCategory);

  const total = medals.length;
  const unlocked = medals.filter((m) => m.isUnlocked).length;
  const percent = total > 0 ? Math.round((unlocked / total) * 100) : 0;

  return {
    medals,
    filteredMedals,
    loading,
    refreshing,
    activeCategory,
    setActiveCategory,
    selectedMedal,
    detailModalVisible,
    celebrationMedal,
    stats: { total, unlocked, percent },
    refresh,
    openMedal,
    closeDetail,
    closeCelebration,
  };
}
