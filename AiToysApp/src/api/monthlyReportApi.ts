/**
 * 月报 - 数据聚合层
 *
 * 后端目前没有月度统计接口，本模块通过循环拉取 /children/{id}/weekly-stats
 * 拼出自然月每天的完成率，叠加勋章/情绪数据。
 *
 * 设计要点：
 *  - 月份范围为该月 1 号 00:00:00 到下月 1 号 00:00:00（不包含）
 *  - 习惯每日数据 = 包含该天的所有周报 dailystats 取并
 *  - 情绪分布按天去重（一天只算一次情绪）
 *  - 勋章按 unlockDate 落在月份内
 *  - 接口失败 / 后端未实现时使用本地 Mock 兜底
 *  - 对话消息数 / 姿态提醒 / 主动纠正优先 mock 占位，标 0
 */

import { weeklyStatsApi, EMOTION_KEY_MAP, type EmotionKey, type DayStats } from '@/api/weeklyStatsApi';
import { achievementApi } from '@/api/achievementApi';

// ---------- 类型 ----------

/** 每日完成率（折线图与日历通用） */
export interface MonthDayPoint {
  date: string;        // YYYY-MM-DD
  label: string;       // 显示用 M/D
  rate: number;        // 0~100
  habitDone: number;
  habitTotal: number;
  emotionType?: EmotionKey;
}

/** 情绪分布 */
export interface MonthEmotionDistribution {
  1: number; 2: number; 3: number; 4: number; 5: number;
}

/** 勋章（本月解锁） */
export interface MonthMedal {
  id: string | number;
  name: string;
  description: string;
  icon: string;
  unlockDate: string;
}

/** 其他统计块（无后端时给 0） */
export interface MonthOtherStats {
  chatMessages: number;
  postureReminders: number;
  selfCorrections: number;
}

/** 月报完整数据 */
export interface MonthlyReport {
  year: number;
  month: number;       // 1~12
  childId: number;
  monthLabel: string;  // "2026年7月"
  monthStart: string;  // YYYY-MM-DD
  monthEnd: string;    // YYYY-MM-DD（自然月最后一天）
  /** 4 概览指标 */
  habitDone: number;
  habitTotal: number;
  habitCompletionRate: number; // 0~100
  pointsEarned: number;
  /** 每日数据 */
  dailyPoints: MonthDayPoint[];
  /** 情绪 */
  emotionDistribution: MonthEmotionDistribution;
  dominantEmotion: EmotionKey | null;
  /** 本月勋章 */
  medals: MonthMedal[];
  /** 其他 */
  other: MonthOtherStats;
}

// ---------- 工具 ----------

export function getMonthStart(year: number, month: number): Date {
  return new Date(year, month - 1, 1, 0, 0, 0, 0);
}

export function getMonthEnd(year: number, month: number): Date {
  // 下月 1 号 00:00
  return new Date(year, month, 1, 0, 0, 0, 0);
}

export function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function formatYMD(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function formatYMDHM(d: Date): string {
  return `${formatYMD(d)} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

/** 计算当前月（用于页面初始化） */
export function getCurrentMonth(): { year: number; month: number } {
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() + 1 };
}

/** 计算月份下标（year*12 + month-1），用于比较先后 */
function monthIndex(year: number, month: number): number {
  return year * 12 + month - 1;
}

/** 是否允许切到指定月（不允许未来月） */
export function canGoNextMonth(year: number, month: number): boolean {
  const cur = getCurrentMonth();
  return monthIndex(year, month) < monthIndex(cur.year, cur.month);
}

// ---------- Mock 兜底 ----------

/** 构造指定月的 mock 每日数据 */
function buildMockMonth(
  year: number,
  month: number,
  childName: string,
): MonthDayPoint[] {
  const days = getDaysInMonth(year, month);
  const seed = (year * 13 + month * 7) % 100;
  const arr: MonthDayPoint[] = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(year, month - 1, i + 1);
    const dow = d.getDay();
    // 周末任务更多
    const total = dow === 0 || dow === 6 ? 5 : 4;
    // 用种子产生半随机完成度
    const r = (i * 17 + seed) % 100;
    let done: number;
    if (r < 55) done = total;
    else if (r < 80) done = Math.max(0, total - 1);
    else if (r < 92) done = Math.max(0, total - 2);
    else done = 0;
    arr.push({
      date: formatYMD(d),
      label: `${d.getMonth() + 1}/${d.getDate()}`,
      rate: Math.round((done / total) * 100),
      habitDone: done,
      habitTotal: total,
      emotionType: ((i + seed) % 7 === 0 ? 3 : (i + seed) % 5) as EmotionKey,
    });
  }
  return arr;
}

function buildMockEmotion(daily: MonthDayPoint[]): MonthEmotionDistribution {
  const dist: MonthEmotionDistribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  daily.forEach((d) => {
    if (d.emotionType) dist[d.emotionType]++;
  });
  return dist;
}

function buildMockMedals(): MonthMedal[] {
  // 选 3 个静态勋章，日期落在当前月初 / 中 / 末
  const now = new Date();
  const sample: MonthMedal[] = [
    {
      id: 'ach-1',
      name: '刷牙小卫士',
      description: '连续7天完成刷牙打卡',
      icon: '🦷',
      unlockDate: formatYMDHM(new Date(now.getFullYear(), now.getMonth(), 5)),
    },
    {
      id: 'ach-7',
      name: '快乐小星星',
      description: '连续7天记录开心情绪',
      icon: '⭐',
      unlockDate: formatYMDHM(new Date(now.getFullYear(), now.getMonth(), 12)),
    },
    {
      id: 'ach-3',
      name: '本周勇士',
      description: '本周完成全部习惯打卡',
      icon: '🏅',
      unlockDate: formatYMDHM(new Date(now.getFullYear(), now.getMonth(), 20)),
    },
  ];
  // 只取日期在本月范围内的
  const y = now.getFullYear();
  const m = now.getMonth() + 1;
  return sample.filter((medal) => {
    const d = new Date(medal.unlockDate);
    return d.getFullYear() === y && d.getMonth() + 1 === m;
  });
}

// ---------- 主入口 ----------

/**
 * 获取月报数据
 * - 内部循环拉取范围覆盖月份的若干周（每月最多 5 周）
 * - 后端任何一周失败则回退整月 Mock
 */
export const monthlyReportApi = {
  async getMonthlyReport(
    childId: number,
    year: number,
    month: number,
    childName: string = '小星星',
  ): Promise<MonthlyReport> {
    const monthStart = getMonthStart(year, month);
    const monthEnd = getMonthEnd(year, month);
    const monthLabel = `${year}年${month}月`;
    const monthEndDay = formatYMD(new Date(year, month, 0)); // 本月最后一天

    // 收集每月日数据（如有失败，整体降级到 mock）
    let dailyMap = new Map<string, MonthDayPoint>();
    let pointsEarned = 0;
    let useMock = false;
    let medals: MonthMedal[] = [];

    try {
      // 本月覆盖的周区间：从月头所在周的周一往前一周，到月末所在周的周日再往后一周
      const fromWeek = (weeklyStatsApi as any).getWeekStart(monthStart);
      const toWeekStart = (weeklyStatsApi as any).getWeekStart(monthEnd);
      const weeks: Date[] = [];
      for (let d = new Date(fromWeek); d <= toWeekStart; d.setDate(d.getDate() + 7)) {
        weeks.push(new Date(d));
      }

      const results = await Promise.all(
        weeks.map((w) =>
          weeklyStatsApi.getWeeklyStats(childId, formatYMD(w), childName),
        ),
      );

      results.forEach((wk) => {
        if (!wk) return;
        pointsEarned += wk.pointsEarned ?? 0;
        wk.dailyStats?.forEach((d: DayStats) => {
          // 只保留自然月内的天
          const ts = new Date(d.date).getTime();
          if (ts < monthStart.getTime() || ts >= monthEnd.getTime()) return;
          dailyMap.set(d.date, {
            date: d.date,
            label: `${new Date(d.date).getMonth() + 1}/${new Date(d.date).getDate()}`,
            rate: d.habitTotal > 0 ? Math.round((d.habitDone / d.habitTotal) * 100) : 0,
            habitDone: d.habitDone,
            habitTotal: d.habitTotal,
            emotionType: d.emotionType,
          });
        });
      });
    } catch {
      useMock = true;
    }

    if (useMock || dailyMap.size === 0) {
      // 整月用 mock 兜底
      const mockDaily = buildMockMonth(year, month, childName);
      dailyMap = new Map(mockDaily.map((d) => [d.date, d]));
      pointsEarned = mockDaily.reduce((s, d) => s + d.habitDone * 5, 0);
    }

    // 排序生成 dailyPoints 数组
    const dailyPoints = Array.from(dailyMap.values()).sort((a, b) =>
      a.date.localeCompare(b.date),
    );

    // 习惯累计
    let habitDone = 0;
    let habitTotal = 0;
    dailyPoints.forEach((d) => {
      habitDone += d.habitDone;
      habitTotal += d.habitTotal;
    });
    const habitCompletionRate =
      habitTotal > 0 ? Math.round((habitDone / habitTotal) * 100) : 0;

    // 情绪分布（按天去重累加）
    const emotionDistribution: MonthEmotionDistribution = {
      1: 0, 2: 0, 3: 0, 4: 0, 5: 0,
    };
    dailyPoints.forEach((d) => {
      if (d.emotionType) emotionDistribution[d.emotionType]++;
    });
    let dominantEmotion: EmotionKey | null = null;
    let maxCnt = 0;
    (Object.keys(emotionDistribution) as unknown as EmotionKey[]).forEach((k) => {
      if (emotionDistribution[k] > maxCnt) {
        maxCnt = emotionDistribution[k];
        dominantEmotion = k;
      }
    });

    // 勋章月内筛选
    try {
      const all = await achievementApi.getMedalList(childId);
      medals = all
        .filter((m) => m.isUnlocked && m.unlockDate)
        .filter((m) => {
          const ts = new Date(m.unlockDate!).getTime();
          return ts >= monthStart.getTime() && ts < monthEnd.getTime();
        })
        .map((m) => ({
          id: m.id,
          name: m.name,
          description: m.description,
          icon: m.icon,
          unlockDate: m.unlockDate!,
        }));
    } catch {
      medals = [];
    }

    // 兜底：如果勋章为空且使用 mock，给 3 个
    if (useMock && medals.length === 0) {
      medals = buildMockMedals();
    }

    return {
      year,
      month,
      childId,
      monthLabel,
      monthStart: formatYMD(monthStart),
      monthEnd: monthEndDay,
      habitDone,
      habitTotal,
      habitCompletionRate,
      pointsEarned,
      dailyPoints,
      emotionDistribution,
      dominantEmotion,
      medals,
      other: {
        chatMessages: 0,
        postureReminders: 0,
        selfCorrections: 0,
      },
    };
  },
};

/** 情绪色（按需求文档固定颜色） */
export const EMOTION_PIE_COLORS: Record<EmotionKey, string> = {
  1: '#4CAF50', // 开心
  2: '#2196F3', // 平静
  3: '#FFC107', // 难过
  4: '#FF5722', // 生气
  5: '#9C27B0', // 害怕
};

export const EMOTION_LABEL: Record<EmotionKey, string> = {
  1: '开心',
  2: '平静',
  3: '难过',
  4: '生气',
  5: '害怕',
};
