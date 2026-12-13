import { useCallback, useEffect, useState } from 'react';
import { habitApi, type MonthCalendar } from '@/api/habitApi';

export interface UseMonthCalendarResult {
  data: MonthCalendar | null;
  year: number;
  month: number;
  loading: boolean;
  refreshing: boolean;
  error: boolean;
  goPrevMonth: () => void;
  goNextMonth: () => void;
  refresh: () => Promise<void>;
}

export function useMonthCalendar(childId?: number | null): UseMonthCalendarResult {
  const [year, setYear] = useState(() => new Date().getFullYear());
  const [month, setMonth] = useState(() => new Date().getMonth() + 1);

  const [data, setData] = useState<MonthCalendar | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);

  const load = useCallback(
    async (y: number, m: number) => {
      if (childId == null) {
        setData(null);
        setError(true);
        return;
      }
      try {
        const result = await habitApi.getMonthCalendar(y, m, childId);
        setData(result);
        setError(false);
      } catch {
        setError(true);
      }
    },
    [childId],
  );

  useEffect(() => {
    setLoading(true);
    void load(year, month).finally(() => setLoading(false));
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

  return { data, year, month, loading, refreshing, error, goPrevMonth, goNextMonth, refresh };
}
