/**
 * usePointsOverview - 积分总览
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { pointsApi, type PointsOverview } from '../api';

export function usePointsOverview(childId?: string | number | null) {
  const [overview, setOverview] = useState<PointsOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const reqIdRef = useRef(0);

  const refresh = useCallback(async () => {
    if (!childId) {
      setOverview(null);
      setLoading(false);
      return;
    }
    const myReqId = ++reqIdRef.current;
    setLoading(true);
    try {
      const data = await pointsApi.getOverview(childId);
      if (myReqId !== reqIdRef.current) return;
      setOverview(data);
    } catch {
      if (myReqId !== reqIdRef.current) return;
      setOverview(null);
    } finally {
      if (myReqId === reqIdRef.current) setLoading(false);
    }
  }, [childId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { overview, loading, refresh };
}
