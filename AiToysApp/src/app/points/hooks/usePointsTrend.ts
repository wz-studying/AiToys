/**
 * usePointsTrend - 近 N 天积分趋势
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { pointsApi, type PointsTrendPoint } from '../api';

export function usePointsTrend(
  childId?: string | number | null,
  days = 7,
) {
  const [trend, setTrend] = useState<PointsTrendPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const reqIdRef = useRef(0);

  const refresh = useCallback(async () => {
    if (!childId) {
      setTrend([]);
      setLoading(false);
      return;
    }
    const myReqId = ++reqIdRef.current;
    setLoading(true);
    try {
      const data = await pointsApi.getTrend(childId, days);
      if (myReqId !== reqIdRef.current) return;
      setTrend(data);
    } catch {
      if (myReqId !== reqIdRef.current) return;
      setTrend([]);
    } finally {
      if (myReqId === reqIdRef.current) setLoading(false);
    }
  }, [childId, days]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { trend, loading, refresh };
}
