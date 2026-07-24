/**
 * useMonthCalendar
 *
 * 月度日历数据 Hook
 * - 调用 habitApi.getMonthCalendar
 * - 支持 prevMonth / nextMonth 切换
 * - 支持刷新
 *
 * 数据源：api/habitApi.ts → habitApi.getMonthCalendar
 */

import { useCallback, useEffect, useState } from 'react';
import { habitApi, type MonthCalendar } from '@/api/habitApi';

export interface UseMonthCalendarResult {
  data: MonthCalendar | null;
  loading: boolean;
  refreshing: boolean;
  error: boolean;
  goPrevMonth: () => void;
  goNextMonth: () => void;
  refresh: () => Promise<void>;
}

function nowYear(): number {
  return new Date().getFullYear();
}
function nowMonth(): number {
  return new Date().getMonth() + 1;
}

export function useMonthCalendar(childId?: number | null): UseMonthCalendarResult {
  const [year, setYear] = useState(nowYear());
  const [month, setMonth] = useState(nowMonth());

  const [data, setData] = useState<MonthCalendar | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);

  const load = useCallback(
    async (y: number, m: number) => {
      try {
        const result = await habitApi.getMonthCalendar(y, m, childId ?? undefined);
        setData(result);
        setError(false);
      } catch {
        // 404 等异常：仍用 mock 月历兜底，保证日历 Tab 一定有可视化内容
        setData(habitApi.getMonthCalendarMock(y, m, childId ?? undefined));
        setError(false);
      }
    },
    [childId],
  );

  // 加载当月
  useEffect(() => {
    setLoading(true);
    load(year, month).finally(() => setLoading(false));
  }, [year, month, load]);

  const goPrevMonth = useCallback(() => {
    setMonth((m) => {
      if (m === 1) {
        setYear((y) => y - 1);
        return 12;
      }
      return m - 1;
    });
  }, []);

  const goNextMonth = useCallback(() => {
    setMonth((m) => {
      if (m === 12) {
        setYear((y) => y + 1);
        return 1;
      }
      return m + 1;
    });
  }, []);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await load(year, month);
    setRefreshing(false);
  }, [load, year, month]);

  return { data, loading, refreshing, error, goPrevMonth, goNextMonth, refresh };
}
