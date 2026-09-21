/**
 * useDayDetail
 *
 * 某一天打卡详情 Hook
 * - 数据源：habitApi.getDayDetail
 * - 失败回退到 buildDayDetail（mock 中已实现）
 */

import { useCallback, useEffect, useState } from 'react';
import { habitApi, type TodayTask } from '@/api/habitApi';

export interface DayDetail {
  date: string;
  tasks: TodayTask[];
}

export interface UseDayDetailResult {
  data: DayDetail | null;
  loading: boolean;
  error: boolean;
  refresh: () => Promise<void>;
}

export function useDayDetail(date?: string | null, childId?: number | null): UseDayDetailResult {
  const [data, setData] = useState<DayDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    if (!date) return;
    try {
      const result = await habitApi.getDayDetail(date, childId ?? undefined);
      setData(result);
      setError(false);
    } catch {
      // 异常兜底：使用 mock 数据，避免 UI 进入空态
      setData(habitApi.getDayDetailMock(date, childId ?? undefined));
      setError(false);
    }
  }, [date, childId]);

  useEffect(() => {
    if (!date) {
      setLoading(false);
      return;
    }
    setLoading(true);
    load().finally(() => setLoading(false));
  }, [load, date]);

  const refresh = useCallback(async () => {
    if (!date) return;
    setLoading(true);
    await load();
    setLoading(false);
  }, [load, date]);

  return { data, loading, error, refresh };
}
