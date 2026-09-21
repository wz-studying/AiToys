/**
 * FavoriteQuoteStore - 童言无忌收藏（标记有趣的对话）
 *
 * 数据结构：
 *   byChild: { [childId]: MarkedQuote[] }
 *
 * - 每条记录唯一键 = messageId（同一消息不会重复添加）
 * - 标记/取消都更新最近时间戳，方便按"最近被收藏"排序
 * - 持久化到 AsyncStorage
 *
 * 用途：
 *   - MessageBubble ❤️ 按钮
 *   - 首页童言无忌置顶
 *   - 收藏夹页（/favorite-quotes）
 *   - 周报"本周金句"挑选
 */

import { create } from 'zustand';
import { setStorage, getStorage } from '@/utils/storageUtils';
import { notifyFunnyQuote } from '@/services/notification/notifiers';
import { useChildStore } from './useChildStore';

const STORAGE_KEY = '@favorite_quotes_v1';

export interface MarkedQuote {
  /** 唯一 = messageId */
  id: string;
  /** 孩子 ID */
  childId: number;
  /** 会话 ID（用于跳回） */
  sessionId: string;
  /** 消息角色 */
  role: 'user' | 'assistant';
  /** 对话内容 */
  content: string;
  /** 原始消息 ISO 时间 */
  createdAt: string;
  /** 被收藏的时间（用于排序） */
  markedAt: string;
}

interface FavoriteState {
  byChild: Record<number, MarkedQuote[]>;
  isLoading: boolean;

  hydrate: () => Promise<void>;
  /** 标记（已存在则 noop，仅更新 markedAt） */
  mark: (q: Omit<MarkedQuote, 'markedAt'>) => void;
  /** 取消标记 */
  unmark: (childId: number, messageId: string) => void;
  /** 是否已标记 */
  isMarked: (childId: number, messageId: string) => boolean;
  /** 取一个孩子的全部标记（按 markedAt 倒序） */
  listForChild: (childId: number) => MarkedQuote[];
  /** 在某会话内已标记的 messageId Set（用于消息气泡快速判断） */
  markedSetForSession: (childId: number, sessionId: string) => Set<string>;
  /** 取被标记的某条 */
  getQuote: (childId: number, messageId: string) => MarkedQuote | undefined;
  /** 清空 */
  clearChild: (childId: number) => Promise<void>;
}

const initialState = {
  byChild: {} as Record<number, MarkedQuote[]>,
  isLoading: false,
};

async function persist(byChild: Record<number, MarkedQuote[]>) {
  try {
    await setStorage(STORAGE_KEY, byChild);
  } catch (e) {
    console.warn('[FavoriteQuoteStore] persist failed', e);
  }
}

export const useFavoriteQuoteStore = create<FavoriteState>()((set, get) => ({
  ...initialState,

  hydrate: async () => {
    set({ isLoading: true });
    try {
      const saved = await getStorage<Record<number, MarkedQuote[]>>(STORAGE_KEY);
      if (saved && typeof saved === 'object') set({ byChild: saved });
    } catch (e) {
      console.warn('[FavoriteQuoteStore] hydrate failed', e);
    } finally {
      set({ isLoading: false });
    }
  },

  mark: (q) => {
    const list = get().byChild[q.childId] ?? [];
    const idx = list.findIndex((x) => x.id === q.id);
    let next: MarkedQuote[];
    if (idx >= 0) {
      // 已存在：刷新 markedAt
      next = list.slice();
      next[idx] = { ...next[idx], markedAt: new Date().toISOString() };
    } else {
      next = [{ ...q, markedAt: new Date().toISOString() }, ...list];
      // ===== 触发童言无忌通知（任务规范）=====
      // 只在"新增"时通知；重复收藏不通知
      const childName = useChildStore.getState().currentChild?.name ?? '孩子';
      void notifyFunnyQuote({
        dialogueId: q.id,
        childName,
        preview: q.content,
      });
    }
    const byChild = { ...get().byChild, [q.childId]: next };
    set({ byChild });
    persist(byChild);
  },

  unmark: (childId, messageId) => {
    const list = get().byChild[childId] ?? [];
    const next = list.filter((x) => x.id !== messageId);
    const byChild = { ...get().byChild, [childId]: next };
    set({ byChild });
    persist(byChild);
  },

  isMarked: (childId, messageId) => {
    const list = get().byChild[childId] ?? [];
    return list.some((x) => x.id === messageId);
  },

  listForChild: (childId) => {
    const list = get().byChild[childId] ?? [];
    return list.slice().sort((a, b) => (a.markedAt < b.markedAt ? 1 : -1));
  },

  markedSetForSession: (childId, sessionId) => {
    const list = get().byChild[childId] ?? [];
    const set = new Set<string>();
    for (const q of list) if (q.sessionId === sessionId) set.add(q.id);
    return set;
  },

  getQuote: (childId, messageId) => {
    const list = get().byChild[childId] ?? [];
    return list.find((x) => x.id === messageId);
  },

  clearChild: async (childId) => {
    const next = { ...get().byChild };
    delete next[childId];
    set({ byChild: next });
    await persist(next);
  },
}));