/**
 * WeeklyReportStore
 *
 * 周报持久化：本地 AsyncStorage
 *  - 每次调用 generate() 聚合本周数据生成一份周报
 *  - 自动写入/覆盖本周的 report
 *  - 保留最近 12 周
 *  - 支持手动测试"重新生成"
 *
 * 数据流：
 *  useWeekReportData (聚合) → generate() → saveWeeklyReport → setState
 */

import { create } from 'zustand';
import { setStorage, getStorage } from '@/utils/storageUtils';
import { weekKeyOf, todayKey, addDays, prevWeekStartKey, weekEndKeyOf, formatRange } from './utils/date';
import type {
  WeeklyReport,
  WeeklyReportInput,
} from './types';

const STORAGE_KEY = '@weekly_reports_v1';
const MAX_KEEP_WEEKS = 12;

interface ReportMap {
  /** key: childId → 数组（按 weekStart 倒序） */
  [childId: number]: WeeklyReport[];
}

interface WeeklyReportState {
  /** 所有孩子周报 */
  byChild: ReportMap;
  isLoading: boolean;

  /** 初始化（从 AsyncStorage 加载） */
  hydrate: () => Promise<void>;
  /** 生成一份本周周报（强制覆盖本周） */
  generateThisWeek: (input: WeeklyReportInput) => Promise<WeeklyReport>;
  /** 给定 childId 返回按倒序排列的列表 */
  getReports: (childId: number) => WeeklyReport[];
  /** 给定 childId + weekStart 取一份 */
  getReport: (childId: number, weekStart: string) => WeeklyReport | undefined;
  /** 当前本周 key */
  thisWeekKey: () => string;
  /** 是否有未读的"最新一期"周报（仅在本周尚未生成时） */
  hasUnreadReport: (childId: number) => boolean;
  /** 标记已读 */
  markRead: (childId: number) => void;
  /** 清空某孩子全部周报 */
  clear: (childId: number) => Promise<void>;
}

const EMPTY_LIST: never[] = [];

const initialState = {
  byChild: {} as ReportMap,
  isLoading: false,
};

async function persist(state: ReportMap): Promise<void> {
  try {
    await setStorage(STORAGE_KEY, state);
  } catch (e) {
    console.warn('[WeeklyReportStore] persist failed', e);
  }
}

/** 把传入的 input 构造成 WeeklyReport */
function buildReport(input: WeeklyReportInput): WeeklyReport {
  const weekStart = weekKeyOf();
  const weekEnd = weekEndKeyOf(weekStart);
  const lastWeekKey = prevWeekStartKey(weekStart);

  const rateChange = input.weeklyRate - input.lastWeekRate;

  const completedHabits = input.dailyRates.reduce((sum, d) => sum + d.completed, 0);
  const dailyRates = input.dailyRates.map((d, idx) => ({
    weekday: idx,
    rate: d.rate,
    completed: d.completed,
    total: d.total,
  }));

  // 亮点构建
  const highlights: string[] = [];
  if (rateChange > 0) {
    highlights.push(`完成率提升了 ${rateChange}%`);
  } else if (rateChange < 0) {
    highlights.push(`完成率下降了 ${Math.abs(rateChange)}%`);
  }
  if (input.newMedals.length > 0) {
    highlights.push(`获得了 ${input.newMedals.length} 枚新勋章`);
  }
  if (input.weeklyPoints >= 50) {
    highlights.push(`本周赚了 ${input.weeklyPoints} 积分`);
  }
  if (input.dialogueCount > 0) {
    highlights.push(`与小智对话了 ${input.dialogueCount} 次`);
  }

  // 主亮点（取最有分量的一条）
  let highlight = '本周表现稳定，继续保持 ✨';
  if (completedHabits - input.lastWeekCompletedHabits > 0) {
    highlight = `小明本周完成了 ${completedHabits} 个习惯，比上周多了 ${completedHabits - input.lastWeekCompletedHabits} 个！`;
  } else if (rateChange >= 10) {
    highlight = `本周完成率提升 ${rateChange}%，进步显著 🌟`;
  } else if (input.newMedals.length >= 2) {
    highlight = `本周解锁了 ${input.newMedals.length} 枚新勋章，了不起！`;
  } else if (input.weeklyPoints >= 100) {
    highlight = `本周累计获得 ${input.weeklyPoints} 积分，奖励自己吧！`;
  } else if (rateChange > 0) {
    highlight = `完成率小幅提升 ${rateChange}%，稳中进步 🌱`;
  } else if (rateChange === 0) {
    highlight = `本周表现稳定，跟上周持平 💪`;
  }

  // 下周展望
  let nextOutlook = '继续保持，每天进步一点点！';
  if (input.streakDays < 7 && input.streakDays > 0) {
    const need = 7 - input.streakDays;
    nextOutlook = `离『坚持 7 天』勋章还有 ${need} 天，继续加油！`;
  } else if (input.streakDays < 21 && input.streakDays >= 7) {
    const need = 21 - input.streakDays;
    nextOutlook = `离『坚持 21 天』勋章还有 ${need} 天，继续加油！`;
  } else if (input.streakDays >= 21) {
    nextOutlook = '太棒了！21 天勋章已经在路上 🏆';
  }

  // 金句：优先从 FavoriteQuoteStore 挑选本周被收藏的对话
  const goldenQuote = pickGoldenQuote(input.childId, lastWeekKey, input.favorites);

  return {
    weekStart,
    weekEnd,
    childId: input.childId,
    weekLabel: formatRange(weekStart, weekEnd),
    weeklyRate: input.weeklyRate,
    lastWeekRate: input.lastWeekRate,
    rateChange,
    completedHabits,
    lastWeekCompletedHabits: input.lastWeekCompletedHabits,
    streakDays: input.streakDays,
    weeklyPoints: input.weeklyPoints,
    totalPoints: input.totalPoints,
    dialogueCount: input.dialogueCount,
    newMedals: input.newMedals,
    dailyRates,
    emotionDist: input.emotionDist,
    highlight,
    highlights,
    nextOutlook,
    goldenQuote,
    generatedAt: new Date().toISOString(),
  };
}

/** 稳定挑一条金句
 *  优先：本周被收藏的对话（favorites）
 *  兜底：内置金句库按 (childId, weekKey) hash 选一条
 */
function pickGoldenQuote(
  childId: number,
  weekKey: string,
  favorites?: { content: string }[],
): string {
  if (favorites && favorites.length > 0) {
    const seed = hashString(`${childId}|${weekKey}`);
    return favorites[seed % favorites.length].content;
  }
  const quotes = require('./types').GOLDEN_QUOTES as string[];
  const seed = hashString(`${childId}|${weekKey}`);
  return quotes[seed % quotes.length];
}

function hashString(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = (h * 31 + s.charCodeAt(i)) >>> 0;
  }
  return h;
}

export const useWeeklyReportStore = create<WeeklyReportState>()((set, get) => ({
  ...initialState,

  hydrate: async () => {
    set({ isLoading: true });
    try {
      const saved = await getStorage<ReportMap>(STORAGE_KEY);
      if (saved && typeof saved === 'object') {
        set({ byChild: saved });
      }
    } catch (e) {
      console.warn('[WeeklyReportStore] hydrate failed', e);
    } finally {
      set({ isLoading: false });
    }
  },

  generateThisWeek: async (input) => {
    const report = buildReport(input);
    const childReports = get().byChild[input.childId] ?? EMPTY_LIST;
    // 过滤掉已存在的本周（覆盖）
    const filtered = childReports.filter((r) => r.weekStart !== report.weekStart);
    const next = [report, ...filtered]
      .sort((a, b) => (a.weekStart < b.weekStart ? 1 : -1))
      .slice(0, MAX_KEEP_WEEKS);

    const byChild = { ...get().byChild, [input.childId]: next };
    set({ byChild });
    await persist(byChild);
    return report;
  },

  getReports: (childId) => get().byChild[childId] ?? EMPTY_LIST,

  getReport: (childId, weekStart) => {
    const list = get().byChild[childId] ?? EMPTY_LIST;
    return list.find((r) => r.weekStart === weekStart);
  },

  thisWeekKey: () => weekKeyOf(),

  hasUnreadReport: (childId) => {
    const list = get().byChild[childId] ?? EMPTY_LIST;
    if (list.length === 0) return false;
    return list[0].weekStart === weekKeyOf();
  },

  markRead: (childId) => {
    // 当前实现：read 状态隐式通过"列表第一项"判断，本方法用于触发重渲染
    set((state) => ({ byChild: { ...state.byChild } }));
  },

  clear: async (childId) => {
    const next = { ...get().byChild };
    delete next[childId];
    set({ byChild: next });
    await persist(next);
  },
}));