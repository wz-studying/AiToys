import { useCallback, useEffect, useState } from 'react';
import { habitApi, type CheckInRecord } from '@/api/habitTypes';

export interface UseHabitRecordsResult {
  records: CheckInRecord[];
  total: number;
  loading: boolean;
  error: boolean;
  reload: () => Promise<void>;
}

/** 打卡记录分页，首屏取 20 条 */
export function useHabitRecords(taskId: number, pageSize = 20): UseHabitRecordsResult {
  const [records, setRecords] = useState<CheckInRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    if (!Number.isFinite(taskId)) {
      setLoading(false);
      setError(true);
      return;
    }
    try {
      const res = await habitApi.getTaskRecords(taskId, 1, pageSize);
      setRecords(res.list ?? []);
      setTotal(res.total ?? res.list?.length ?? 0);
      setError(false);
    } catch {
      setRecords([]);
      setTotal(0);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [taskId, pageSize]);

  useEffect(() => {
    void load();
  }, [load]);

  const reload = useCallback(async () => {
    setLoading(true);
    await load();
  }, [load]);

  return { records, total, loading, error, reload };
}
