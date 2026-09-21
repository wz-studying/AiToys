/**
 * useMessages - 会话详情消息数据 Hook
 *
 * 数据源：chatApi.getSessionDetail（page=1 = 最新一页）
 * 翻页策略：用户向上滚动 → 点击"加载更早" → 拉取更早页 → prepend 到列表头
 *
 * 内置：
 *  - loading：首次加载状态
 *  - loadingMore：是否在加载更早
 *  - hasMore：是否还有更早消息
 *  - loadEarlier()：触发加载更早
 *  - refresh()：重置并从最新页开始
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { chatApi, type MessageListResponse } from '../api';
import type { ExtendedMessage } from '@/api/aiChatApi';

const PAGE_SIZE = 20;

export interface UseMessagesResult {
  session: MessageListResponse['session'] | null;
  messages: ExtendedMessage[];
  loading: boolean;
  loadingMore: boolean;
  error: boolean;
  hasMore: boolean;
  loadEarlier: () => Promise<void>;
  refresh: () => Promise<void>;
  /**
   * 局部更新会话（如重命名后即时刷新标题）
   * 使用浅合并：未传入的字段保留原值
   */
  setSession: (
    updater:
      | Partial<MessageListResponse['session']>
      | ((
          prev: MessageListResponse['session'] | null,
        ) => MessageListResponse['session'] | null),
  ) => void;
}

export function useMessages(
  sessionId?: string | null,
  childId?: string | number | null,
): UseMessagesResult {
  const [session, setSession] = useState<
    MessageListResponse['session'] | null
  >(null);
  const [messages, setMessages] = useState<ExtendedMessage[]>([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(false);
  const [hasMore, setHasMore] = useState(true);

  // 防止过期请求乱入
  const reqIdRef = useRef(0);

  const fetchPage = useCallback(
    async (pageNum: number, replace: boolean) => {
      if (!sessionId) return;
      const myReqId = ++reqIdRef.current;
      try {
        const data = await chatApi.getSessionDetail({
          sessionId,
          childId: childId ?? 1,
          page: pageNum,
          size: PAGE_SIZE,
        });
        if (myReqId !== reqIdRef.current) return;

        if (replace) {
          setSession(data.session);
        }
        // 当前约定：messages 单页内按时间正序（old → new）
        // 加载更早时把更早页 prepend 到前面
        setMessages((prev) =>
          replace ? data.messages : [...data.messages, ...prev],
        );
        setHasMore(data.hasMore);
        setPage(pageNum);
        setError(false);
      } catch {
        if (myReqId !== reqIdRef.current) return;
        setError(true);
      } finally {
        if (myReqId === reqIdRef.current) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [sessionId, childId],
  );

  // 切换会话 → 重置 + 加载第一页
  useEffect(() => {
    if (!sessionId) {
      // 没有 sessionId 时直接清空并停止 loading，避免骨架屏卡死
      setLoading(false);
      setMessages([]);
      setSession(null);
      setHasMore(false);
      setPage(1);
      return;
    }
    setLoading(true);
    setMessages([]);
    setSession(null);
    setHasMore(true);
    setPage(1);
    reqIdRef.current++;
    fetchPage(1, true);
  }, [fetchPage]);

  const loadEarlier = useCallback(async () => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    await fetchPage(page + 1, false);
  }, [loadingMore, hasMore, page, fetchPage]);

  const refresh = useCallback(async () => {
    setLoading(true);
    reqIdRef.current++;
    setMessages([]);
    setSession(null);
    setHasMore(true);
    setPage(1);
    await fetchPage(1, true);
  }, [fetchPage]);

  return {
    session,
    messages,
    loading,
    loadingMore,
    error,
    hasMore,
    loadEarlier,
    refresh,
    setSession: (updater) => {
      setSession((prev) => {
        if (typeof updater === 'function') {
          return (updater as (
            p: MessageListResponse['session'] | null,
          ) => MessageListResponse['session'] | null)(prev);
        }
        if (!prev) return prev;
        return { ...prev, ...updater };
      });
    },
  };
}
