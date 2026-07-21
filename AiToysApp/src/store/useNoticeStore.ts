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

export const useNoticeStore = create<NoticeState>((set, get) => ({
  ...initialState,

  fetchNotices: async (query: NoticeQuery) => {
    set({ isLoading: true, error: null });
    try {
      const res = await noticeApi.getNotices(query);
      if (res.code === 0) {
        set({
          notices: res.data.items,
          hasMore: res.data.hasMore,
          isLoading: false,
        });
      } else {
        set({ error: res.message, isLoading: false });
      }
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
      const res = await noticeApi.getNotices(query);
      if (res.code === 0) {
        set({
          notices: [...notices, ...res.data.items],
          hasMore: res.data.hasMore,
          isLoading: false,
        });
      } else {
        set({ error: res.message, isLoading: false });
      }
    } catch (error) {
      set({ error: '加载更多失败', isLoading: false });
    }
  },

  markRead: async (noticeIds: string[]) => {
    set({ isSubmitting: true, error: null });
    try {
      const res = await noticeApi.markRead({ noticeIds });
      if (res.code === 0) {
        const { notices } = get();
        set({
          notices: notices.map(n => 
            noticeIds.includes(n.id) ? { ...n, status: 'read' as const } : n
          ),
          isSubmitting: false,
        });
        // 更新未读数
        await get().fetchUnreadCount();
      } else {
        set({ error: res.message, isSubmitting: false });
      }
    } catch (error) {
      set({ error: '标记已读失败', isSubmitting: false });
    }
  },

  markAllRead: async (childId?: string) => {
    set({ isSubmitting: true, error: null });
    try {
      const res = await noticeApi.markAllRead(childId);
      if (res.code === 0) {
        const { notices } = get();
        set({
          notices: notices.map(n => ({ ...n, status: 'read' as const })),
          isSubmitting: false,
        });
        await get().fetchUnreadCount();
      } else {
        set({ error: res.message, isSubmitting: false });
      }
    } catch (error) {
      set({ error: '标记全部已读失败', isSubmitting: false });
    }
  },

  deleteNotice: async (noticeId: string) => {
    set({ isLoading: true, error: null });
    try {
      const res = await noticeApi.deleteNotice(noticeId);
      if (res.code === 0) {
        const { notices } = get();
        set({
          notices: notices.filter(n => n.id !== noticeId),
          isLoading: false,
        });
        await get().fetchUnreadCount();
      } else {
        set({ error: res.message, isLoading: false });
      }
    } catch (error) {
      set({ error: '删除通知失败', isLoading: false });
    }
  },

  fetchStats: async () => {
    try {
      const res = await noticeApi.getStats();
      if (res.code === 0) {
        set({ stats: res.data });
      }
    } catch (error) {
      console.error('获取通知统计失败', error);
    }
  },

  fetchUnreadCount: async () => {
    try {
      const res = await noticeApi.getUnreadCount();
      if (res.code === 0) {
        set({ unreadCount: res.data });
      }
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
