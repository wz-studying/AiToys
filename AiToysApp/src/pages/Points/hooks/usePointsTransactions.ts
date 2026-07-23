/**
 * usePointsTransactions - 积分流水（分页 + 筛选 + 下拉刷新）
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { pointsApi, type PointsType, type PointsRecord } from '../api';

export type FilterTab = 'all' | 'income' | 'expense';

const PAGE_SIZE = 20;

export interface UsePointsTransactionsResult {
  list: PointsRecord[];
  total: number;
  page: number;
  hasMore: boolean;
  loading: boolean;
  loadingMore: boolean;
  refreshing: boolean;
  error: boolean;
  filter: FilterTab;
  setFilter: (tab: FilterTab) => void;
  loadMore: () => void;
  refresh: () => Promise<void>;
}

export function usePointsTransactions(
  childId?: string | number | null,
): UsePointsTransactionsResult {
  const [list, setList] = useState<PointsRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);
  const [filter, setFilter] = useState<FilterTab>('all');

  const reqIdRef = useRef(0);

  const fetchPage = useCallback(
    async (pageNum: number, replace: boolean) => {
      if (!childId) {
        setList([]);
        setTotal(0);
        setHasMore(false);
        setLoading(false);
        return;
      }
      const myReqId = ++reqIdRef.current;
      try {
        const res = await pointsApi.getTransactions({
          childId,
          page: pageNum,
          size: PAGE_SIZE,
        });
        if (myReqId !== reqIdRef.current) return;

        // 应用前端筛选（按收入/支出方向）
        let filtered = res.list;
        if (filter === 'income') filtered = res.list.filter((r) => r.amount > 0);
        else if (filter === 'expense')
          filtered = res.list.filter((r) => r.amount < 0);

        setList((prev) => (replace ? filtered : [...prev, ...filtered]));
        setTotal(filtered.length); // 客户端筛选过的 total
        setHasMore(res.hasMore && pageNum < 999);
        setPage(pageNum);
        setError(false);
      } catch {
        if (myReqId !== reqIdRef.current) return;
        setError(true);
      } finally {
        if (myReqId === reqIdRef.current) {
          setLoading(false);
          setRefreshing(false);
          setLoadingMore(false);
        }
      }
    },
    [childId, filter],
  );

  // childId 或 filter 变化 → 重置 + 加载第一页
  useEffect(() => {
    setLoading(true);
    setList([]);
    setPage(1);
    setHasMore(true);
    reqIdRef.current++;
    fetchPage(1, true);
  }, [fetchPage]);

  const loadMore = useCallback(() => {
    if (loadingMore || !hasMore || loading || error) return;
    setLoadingMore(true);
    fetchPage(page + 1, false);
  }, [loadingMore, hasMore, loading, error, page, fetchPage]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    reqIdRef.current++;
    setList([]);
    setPage(1);
    setHasMore(true);
    await fetchPage(1, true);
  }, [fetchPage]);

  return {
    list,
    total,
    page,
    hasMore,
    loading,
    loadingMore,
    refreshing,
    error,
    filter,
    setFilter,
    loadMore,
    refresh,
  };
}
