/**
 * usePointsTransactions - 积分流水（分页 + 筛选 + 下拉刷新）
 *
 * 数据融合策略：
 *  - 远端流水（Mock 状态）作为基线
 *  - store 里的本地新增流水（id 为负数）合并到顶部，实时反映"今日打卡加分"
 *  - 通过 usePointsStore.addLocalTransaction 入库的打卡奖励会立即出现在明细最上方
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { pointsApi, type PointsType, type PointsRecord } from '../api';
import { usePointsStore } from '@/store/usePointsStore';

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

/** 把 store 里的 PointsTransaction 转成 PointsRecord（积分页 UI 期望的形态） */
function txToRecord(
  tx: {
    id: number;
    childId: number;
    amount: number;
    type: string;
    remark?: string;
    createdAt: string;
  },
  childId: number,
  fallbackTitle: string,
): PointsRecord {
  const meta = {
    TASK_REWARD: { title: '任务奖励' },
    ACHIEVEMENT_BONUS: { title: '勋章奖励' },
    REDEEM: { title: '积分兑换' },
    ADMIN_ADJUST: { title: '系统调整' },
  } as Record<string, { title: string }>;
  return {
    id: String(tx.id),
    type: (tx.type as PointsType) ?? 'TASK_REWARD',
    amount: tx.amount,
    title: tx.remark || meta[tx.type]?.title || fallbackTitle,
    remark: tx.remark,
    createdAt: tx.createdAt,
  };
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

  // 订阅 store 里的本地新增流水（不为空时把 store 的记录前置）
  const localTransactions = usePointsStore((s) => s.transactions);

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

        // 远端返回的列表（已按时间倒序）
        let pageList = res.list;

        // 合并 store 本地新增（id < 0）：统一去重 + 倒序
        const localAsRecords = localTransactions
          .filter((t) => t.childId === Number(childId))
          .map((t) => txToRecord(t, Number(childId), '任务奖励'));
        if (replace) {
          // 首页：本地记录 + 远端（去重，本地优先）
          const seen = new Set<string>();
          const merged: PointsRecord[] = [];
          for (const r of localAsRecords) {
            if (!seen.has(r.id)) {
              seen.add(r.id);
              merged.push(r);
            }
          }
          for (const r of pageList) {
            if (!seen.has(r.id)) {
              seen.add(r.id);
              merged.push(r);
            }
          }
          merged.sort(
            (a, b) =>
              new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
          );
          pageList = merged;
        }

        // 应用前端筛选
        let filtered = pageList;
        if (filter === 'income') filtered = filtered.filter((r) => r.amount > 0);
        else if (filter === 'expense') filtered = filtered.filter((r) => r.amount < 0);

        setList((prev) => (replace ? filtered : [...prev, ...filtered]));
        setTotal(filtered.length);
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
    [childId, filter, localTransactions],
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
