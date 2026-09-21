/**
 * ActivityLogStore - 小智主动沟通日志
 *
 * 任务规范：「活人感」——家长应该看到"今天小智主动问候了 N 次"
 *
 * 数据结构：
 *   byChild: { [childId]: ActivityEntry[] }
 *
 * - 每次 `device:activity` 推送更新时，调用 recordActivity(...)
 * - 仅保留"主动型"动作（与孩子聊天/问候/讲故事等），过滤掉"被动型"（待机/睡眠）
 * - 派生 todayCount(childId) 返回今日主动动作次数
 * - 持久化到 AsyncStorage，跨会话保留
 *
 * "主动型"判定：以关键词白名单方式匹配 activity 文本，避免误把"待机中"算成主动问候。
 */

import { create } from 'zustand';
import { setStorage, getStorage } from '@/utils/storageUtils';

const STORAGE_KEY = '@device_activity_log_v1';
const MAX_ENTRIES_PER_CHILD = 200;

/** 主动型动作关键词（命中即算"主动问候/陪伴"） */
const PROACTIVE_KEYWORDS = [
  '问候',
  '聊天',
  '讲故事',
  '听',
  '陪',
  '讲',
  '找',
  '叫',
  '问候',
  '提醒',
  'greet',
  'chat',
  'story',
];

export interface ActivityEntry {
  /** ISO 时间 */
  at: string;
  /** 动作文案 */
  activity: string;
}

interface ActivityLogState {
  byChild: Record<number, ActivityEntry[]>;

  hydrate: () => Promise<void>;
  /** 记录一次主动动作；非主动型直接 noop */
  record: (childId: number, activity: string) => void;
  /** 今日主动动作次数 */
  todayCount: (childId: number) => number;
  /** 今日主动动作列表（按时间倒序） */
  todayEntries: (childId: number) => ActivityEntry[];
  /** 清空某个孩子的记录 */
  clearChild: (childId: number) => Promise<void>;
}

function isProactive(text: string): boolean {
  if (!text) return false;
  return PROACTIVE_KEYWORDS.some((k) => text.includes(k));
}

function todayKey(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

async function persist(byChild: Record<number, ActivityEntry[]>) {
  try {
    await setStorage(STORAGE_KEY, byChild);
  } catch (e) {
    if (__DEV__) console.warn('[ActivityLog] persist failed', e);
  }
}

export const useActivityLogStore = create<ActivityLogState>()((set, get) => ({
  byChild: {},

  hydrate: async () => {
    try {
      const data = await getStorage(STORAGE_KEY);
      if (data && typeof data === 'object') {
        set({ byChild: data as Record<number, ActivityEntry[]> });
      }
    } catch (e) {
      if (__DEV__) console.warn('[ActivityLog] hydrate failed', e);
    }
  },

  record: (childId, activity) => {
    if (!isProactive(activity)) return;
    const list = get().byChild[childId] ?? [];
    const entry: ActivityEntry = {
      at: new Date().toISOString(),
      activity,
    };
    // 去重：30s 内相同 activity 不重复记
    const last = list[0];
    if (
      last &&
      last.activity === activity &&
      Date.now() - new Date(last.at).getTime() < 30 * 1000
    ) {
      return;
    }
    const next = [entry, ...list].slice(0, MAX_ENTRIES_PER_CHILD);
    const byChild = { ...get().byChild, [childId]: next };
    set({ byChild });
    persist(byChild);
  },

  todayCount: (childId) => {
    const list = get().byChild[childId] ?? [];
    const key = todayKey();
    return list.filter((e) => e.at.startsWith(key)).length;
  },

  todayEntries: (childId) => {
    const list = get().byChild[childId] ?? [];
    const key = todayKey();
    return list.filter((e) => e.at.startsWith(key));
  },

  clearChild: async (childId) => {
    const byChild = { ...get().byChild };
    delete byChild[childId];
    set({ byChild });
    await persist(byChild);
  },
}));