/**
 * 通知预警状态管理
 */

import { create } from 'zustand';
import type { Notice, NoticeQuery, NoticeStats, UnreadCount } from '@/types';
import { noticeApi } from '@/api';

interface NoticeState {
  // 状态
  notices: Notice[];
  stats: NoticeStats | null;
  unreadCount: UnreadCount | null;
  isLoading: boolean;
  isSubmitting: boolean;
  error: string | null;
  hasMore: boolean;

  // 操作
  fetchNotices: (query: NoticeQuery) => Promise<void>;
  loadMoreNotices: () => Promise<void>;
  markRead: (noticeIds: string[]) => Promise<void>;
  markAllRead: (childId?: string) => Promise<void>;
  deleteNotice: (noticeId: string) => Promise<void>;
  fetchStats: () => Promise<void>;
  fetchUnreadCount: () => Promise<void>;
  refresh: () => Promise<void>;
  clearError: () => void;
  reset: () => void;
}

const initialState = {
  notices: [],
  stats: null,
  unreadCount: null,
  isLoading: false,
  isSubmitting: false,
  error: null,
  hasMore: false,
};

export const useNoticeStore = create<NoticeState>()((set, get) => ({
  ...initialState,

  fetchNotices: async (query: NoticeQuery) => {
    set({ isLoading: true, error: null });
    try {
      const data = await noticeApi.getNotices(query);
      set({
        notices: data?.list || [],
        hasMore: data.list.length >= (query.pageSize ?? 20),
        isLoading: false,
      });
    } catch (error) {
      set({ error: '获取通知列表失败', isLoading: false });
    }
  },

  loadMoreNotices: async () => {
    const { notices, hasMore, isLoading } = get();
    
    if (!hasMore || isLoading) return;
    
    const query: NoticeQuery = {
      page: Math.floor(notices.length / 20) + 1,
      pageSize: 20,
    };
    
    set({ isLoading: true });
    try {
      const data = await noticeApi.getNotices(query);
      set({
        notices: [...notices, ...data.list],
        hasMore: data.list.length >= (query.pageSize ?? 20),
        isLoading: false,
      });
    } catch (error) {
      set({ error: '加载更多失败', isLoading: false });
    }
  },

  markRead: async (noticeIds: string[]) => {
    set({ isSubmitting: true, error: null });
    try {
      await noticeApi.markRead({ noticeIds });
      const { notices } = get();
      set({
        notices: notices.map(n => 
          noticeIds.includes(n.id) ? { ...n, status: 'read' as const } : n
        ),
        isSubmitting: false,
      });
      await get().fetchUnreadCount();
    } catch (error) {
      set({ error: '标记已读失败', isSubmitting: false });
    }
  },

  markAllRead: async (childId?: string) => {
    set({ isSubmitting: true, error: null });
    try {
      await noticeApi.markAllRead(childId);
      const { notices } = get();
      set({
        notices: notices.map(n => ({ ...n, status: 'read' as const })),
        isSubmitting: false,
      });
      await get().fetchUnreadCount();
    } catch (error) {
      set({ error: '标记全部已读失败', isSubmitting: false });
    }
  },

  deleteNotice: async (noticeId: string) => {
    set({ isLoading: true, error: null });
    try {
      await noticeApi.deleteNotice(noticeId);
      const { notices } = get();
      set({
        notices: notices.filter(n => n.id !== noticeId),
        isLoading: false,
      });
      await get().fetchUnreadCount();
    } catch (error) {
      set({ error: '删除通知失败', isLoading: false });
    }
  },

  fetchStats: async () => {
    try {
      const data = await noticeApi.getStats();
      set({ stats: data });
    } catch (error) {
      console.error('获取通知统计失败', error);
    }
  },

  fetchUnreadCount: async () => {
    try {
      const data = await noticeApi.getUnreadCount();
      set({ unreadCount: data });
    } catch (error) {
      console.error('获取未读数失败', error);
    }
  },

  refresh: async () => {
    const query: NoticeQuery = { page: 1, pageSize: 20 };
    await get().fetchNotices(query);
    await get().fetchStats();
    await get().fetchUnreadCount();
  },

  clearError: () => set({ error: null }),

  reset: () => set(initialState),
}));
