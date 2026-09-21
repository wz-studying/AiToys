/**
 * useSessionStats - 会话统计概览
 *
 * 拉取一页会话后聚合得到：今日 / 本周 / 总计
 */

import { useCallback, useEffect, useState } from 'react';
import { chatApi, type SessionStats } from '../api';

export function useSessionStats(childId?: string | number | null) {
  const [stats, setStats] = useState<SessionStats | null>(null);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!childId) {
      setStats(null);
      return;
    }
    setLoading(true);
    try {
      const data = await chatApi.getStats(childId);
      setStats(data);
    } catch {
      setStats(null);
    } finally {
      setLoading(false);
    }
  }, [childId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { stats, loading, refresh };
}
