/**
 * useSessionList - 会话列表数据 Hook
 *
 * 数据源：chatApi.listSessions（page=1 = 最新一页）
 * 回退：api 失败时使用 Mock 数据
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { chatApi, type ChatSession } from '../api';

const PAGE_SIZE = 20;

export interface UseSessionListResult {
  list: ChatSession[];
  total: number;
  page: number;
  hasMore: boolean;

  loading: boolean;
  loadingMore: boolean;
  refreshing: boolean;
  error: boolean;

  loadMore: () => void;
  refresh: () => Promise<void>;
  setDate: (date: string | null) => void;
  selectedDate: string | null;
  /**
   * 局部更新列表中某条会话（如重命名后即时刷新标题）
   */
  updateSession: (
    sessionId: string,
    patch: Partial<ChatSession>,
  ) => void;
}

export function useSessionList(
  childId?: string | number | null,
): UseSessionListResult {
  const [list, setList] = useState<ChatSession[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  // 用 ref 锁定每次 fetch 的参数，避免 childId 切换导致旧请求乱入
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
        const data = await chatApi.listSessions({
          childId,
          page: pageNum,
          size: PAGE_SIZE,
          date: selectedDate ?? undefined,
        });
        // 若期间 childId/date/page 已变更，丢弃结果
        if (myReqId !== reqIdRef.current) return;

        setList((prev) =>
          replace ? data.list : [...prev, ...data.list],
        );
        setTotal(data.total);
        setHasMore(data.hasMore);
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
    [childId, selectedDate],
  );

  // 重置 + 加载第一页（childId 或 selectedDate 变更时）
  useEffect(() => {
    setLoading(true);
    setList([]);
    setPage(1);
    setHasMore(true);
    reqIdRef.current++; // 让上一次的迟到结果不再覆盖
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

  const setDate = useCallback((date: string | null) => {
    setSelectedDate(date);
  }, []);

  const updateSession = useCallback(
    (sessionId: string, patch: Partial<ChatSession>) => {
      setList((prev) =>
        prev.map((s) => (s.id === sessionId ? { ...s, ...patch } : s)),
      );
    },
    [],
  );

  return {
    list,
    total,
    page,
    hasMore,
    loading,
    loadingMore,
    refreshing,
    error,
    loadMore,
    refresh,
    setDate,
    selectedDate,
    updateSession,
  };
}
