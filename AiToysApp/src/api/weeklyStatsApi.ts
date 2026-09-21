/**
 * 周报 / 统计 API
 *
 * 规范路径：
 *  GET /children/{childId}/weekly-stats?week_start=YYYY-MM-DD
 *  GET /encouragement-phrases/random
 *
 * 后端可能尚未实现，本模块统一在 catch 时返回空数据，UI 走空态
 */

import { apiClient, ApiError } from './clientApi';
import type { ApiResponse } from '@/types';
import { formatDate } from '@/utils/dateUtils';

// ---------- 情绪枚举映射 ----------
export type EmotionKey = 1 | 2 | 3 | 4 | 5;
export const EMOTION_KEY_MAP: Record<
  EmotionKey,
  { label: string; emoji: string; color: string }
> = {
  1: { label: '开心', emoji: '😊', color: '#FFD93D' },
  2: { label: '平静', emoji: '😐', color: '#74B9FF' },
  3: { label: '难过', emoji: '😢', color: '#A29BFE' },
  4: { label: '生气', emoji: '😡', color: '#FF7675' },
  5: { label: '害怕', emoji: '😨', color: '#B2BEC3' },
};

// ---------- 类型 ----------
export interface DayStats {
  date: string; // YYYY-MM-DD
  habitDone: number;
  habitTotal: number;
  emotionType?: EmotionKey;
}

export interface EmotionDistribution {
  1: number;
  2: number;
  3: number;
  4: number;
  5: number;
}

export interface WeeklyStats {
  weekStart: string; // YYYY-MM-DD
  weekEnd: string;
  habitCompletionRate: number; // 0~100
  dominantEmotion: EmotionKey | null;
  pointsEarned: number;
  achievementUnlocked: number;
  dailyStats: DayStats[]; // 长度 7
  emotionDistribution: EmotionDistribution;
  analysisSummary?: string;
  suggestions?: string[];
}

// ---------- Mock 数据生成器 ----------
function generateMockWeeklyStats(weekStartDate: Date, childName: string = '小星星'): WeeklyStats {
  const weekStart = formatDate(weekStartDate);
  const weekEndDate = new Date(weekStartDate);
  weekEndDate.setDate(weekEndDate.getDate() + 6);
  const weekEnd = formatDate(weekEndDate);

  // 生成本周7天的数据
  const dailyStats: DayStats[] = [];
  const emotionDistribution: EmotionDistribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let totalHabitDone = 0;
  let totalHabitTotal = 0;

  // 预设的每日数据（模拟真实数据）
  const dailyPresets = [
    { habitDone: 4, habitTotal: 4, emotion: 1 as EmotionKey },
    { habitDone: 3, habitTotal: 4, emotion: 2 as EmotionKey },
    { habitDone: 4, habitTotal: 4, emotion: 1 as EmotionKey },
    { habitDone: 2, habitTotal: 4, emotion: 3 as EmotionKey },
    { habitDone: 4, habitTotal: 4, emotion: 1 as EmotionKey },
    { habitDone: 4, habitTotal: 4, emotion: 1 as EmotionKey },
    { habitDone: 3, habitTotal: 4, emotion: 2 as EmotionKey },
  ];

  for (let i = 0; i < 7; i++) {
    const date = new Date(weekStartDate);
    date.setDate(date.getDate() + i);
    const dateStr = formatDate(date);
    const preset = dailyPresets[i];

    dailyStats.push({
      date: dateStr,
      habitDone: preset.habitDone,
      habitTotal: preset.habitTotal,
      emotionType: preset.emotion,
    });

    totalHabitDone += preset.habitDone;
    totalHabitTotal += preset.habitTotal;
    emotionDistribution[preset.emotion]++;
  }

  const habitCompletionRate = totalHabitTotal > 0
    ? Math.round((totalHabitDone / totalHabitTotal) * 100)
    : 0;

  // 计算主导情绪
  let dominantEmotion: EmotionKey | null = null;
  let maxEmotionCount = 0;
  for (const [emotion, count] of Object.entries(emotionDistribution)) {
    if (count > maxEmotionCount) {
      maxEmotionCount = count;
      dominantEmotion = Number(emotion) as EmotionKey;
    }
  }

  // 生成分析总结
  const analysisSummary = generateAnalysisSummary(childName, habitCompletionRate, dominantEmotion, dailyStats);

  // 生成建议
  const suggestions = generateSuggestions(habitCompletionRate, dominantEmotion, dailyStats);

  return {
    weekStart,
    weekEnd,
    habitCompletionRate,
    dominantEmotion,
    pointsEarned: totalHabitDone * 5 + 10, // 每个任务5分 + 额外奖励
    achievementUnlocked: habitCompletionRate >= 80 ? 2 : 1,
    dailyStats,
    emotionDistribution,
    analysisSummary,
    suggestions,
  };
}

function generateAnalysisSummary(
  childName: string,
  habitCompletionRate: number,
  dominantEmotion: EmotionKey | null,
  dailyStats: DayStats[]
): string {
  const emotionLabel = dominantEmotion ? EMOTION_KEY_MAP[dominantEmotion].label : '平稳';
  const emotionCount = dominantEmotion ? dailyStats.filter(d => d.emotionType === dominantEmotion).length : 0;

  if (habitCompletionRate >= 80) {
    return `本周${childName}表现非常棒！习惯完成率高达${habitCompletionRate}%，主导情绪为「${emotionLabel}」出现${emotionCount}天。继续保持好状态！`;
  } else if (habitCompletionRate >= 50) {
    return `本周${childName}表现不错！完成了${habitCompletionRate}%的习惯，主导情绪为「${emotionLabel}」。继续加油！`;
  }
  return `本周${childName}习惯完成率为${habitCompletionRate}%，主导情绪为「${emotionLabel}」。多陪伴孩子一起成长~`;
}

function generateSuggestions(
  habitCompletionRate: number,
  dominantEmotion: EmotionKey | null,
  dailyStats: DayStats[]
): string[] {
  const tips: string[] = [];

  if (habitCompletionRate < 70) {
    tips.push('习惯完成率偏低，可以试着把任务拆小一点、设置更具体的奖励');
  } else if (habitCompletionRate < 100) {
    tips.push('继续保持，争取下周100%完成所有习惯');
  } else {
    tips.push('太棒了！习惯坚持得很好，可以给孩子解锁一个新挑战了');
  }

  // 检查负面情绪
  const negativeDays = dailyStats.filter(d => d.emotionType === 3 || d.emotionType === 4);
  if (negativeDays.length > 0) {
    tips.push('本周出现了负面情绪，建议多和孩子聊聊、安排户外活动');
  }

  if (dominantEmotion === 5) {
    tips.push('本周出现了害怕情绪，关注孩子的具体焦虑来源');
  }

  return tips;
}

// ---------- API ----------
export const weeklyStatsApi = {
  /**
   * 周报数据
   * 后端未实现时使用 Mock 数据
   */
  getWeeklyStats: async (
    childId: number | string,
    weekStart: string,
    childName: string = '小星星',
  ): Promise<WeeklyStats | null> => {
    try {
      const r: any = await apiClient.get<WeeklyStats | ApiResponse<WeeklyStats>>(
        `/children/${childId}/weekly-stats`,
        { week_start: weekStart } as any,
      );
      const data: any = (r as any).data ?? r;
      if (!data) return null;
      return {
        weekStart: data.week_start || data.weekStart || weekStart,
        weekEnd: data.week_end || data.weekEnd || weekStart,
        habitCompletionRate: Number(data.habit_completion_rate ?? data.habitCompletionRate ?? 0),
        dominantEmotion: (data.dominant_emotion ?? data.dominantEmotion ?? null) as EmotionKey | null,
        pointsEarned: Number(data.points_earned ?? data.pointsEarned ?? 0),
        achievementUnlocked: Number(
          data.achievement_unlocked ?? data.achievementUnlocked ?? 0,
        ),
        dailyStats: (data.daily_stats || data.dailyStats || []).map((d: any) => ({
          date: d.date,
          habitDone: Number(d.habit_done ?? d.habitDone ?? 0),
          habitTotal: Number(d.habit_total ?? d.habitTotal ?? 0),
          emotionType: d.emotion_type ?? d.emotionType,
        })),
        emotionDistribution: data.emotion_distribution || data.emotionDistribution || {
          1: 0,
          2: 0,
          3: 0,
          4: 0,
          5: 0,
        },
        analysisSummary: data.analysis_summary || data.analysisSummary,
        suggestions: data.suggestions || [],
      };
    } catch (e) {
      // NOT_IMPLEMENTED 错误静默处理（后端未实现），使用 Mock 数据
      if (!(e instanceof ApiError) || e.message !== 'NOT_IMPLEMENTED') {
        console.warn('[weeklyStatsApi.getWeeklyStats]', e);
      }
      // 使用 Mock 数据
      const weekStartDate = new Date(weekStart);
      if (Number.isNaN(weekStartDate.getTime())) {
        return null;
      }
      return generateMockWeeklyStats(weekStartDate, childName);
    }
  },

  /** 随机激励语 */
  getRandomEncouragement: async (): Promise<string | null> => {
    try {
      const r: any = await apiClient.get<string | ApiResponse<string>>(
        '/encouragement-phrases/random',
      );
      const data: any = (r as any).data ?? r;
      if (typeof data === 'string') return data;
      if (data && typeof data.text === 'string') return data.text;
      return null;
    } catch {
      // 回退到预设激励语
      return FALLBACK_ENCOURAGEMENTS[Math.floor(Math.random() * FALLBACK_ENCOURAGEMENTS.length)];
    }
  },

  /**
   * 获取周报数据（强制使用Mock数据，用于测试）
   */
  getMockWeeklyStats: (weekStart: string, childName: string = '小星星'): WeeklyStats => {
    const weekStartDate = new Date(weekStart);
    return generateMockWeeklyStats(weekStartDate, childName);
  },

  /**
   * 获取本周解锁的勋章数量
   *
   * 真实接口：GET /children/{childId}/achievements?week_start=YYYY-MM-DD
   * 返回本周新解锁的勋章列表
   *
   * @param childId 孩子ID
   * @param weekStart 本周起始日期 YYYY-MM-DD
   * @returns 本周解锁的勋章数量
   */
  getWeeklyAchievements: async (
    childId: number | string,
    weekStart: string,
  ): Promise<number> => {
    try {
      const { achievementApi } = await import('@/api/achievementApi');

      // 获取孩子的已解锁勋章
      const medals = await achievementApi.getMedalList(Number(childId));

      // 解析本周时间范围
      const weekStartDate = new Date(weekStart);
      const weekEndDate = new Date(weekStartDate);
      weekEndDate.setDate(weekStartDate.getDate() + 7);

      // 筛选本周解锁的勋章
      const weeklyUnlocked = medals.filter(m => {
        if (!m.unlockDate) return false;
        const unlockDate = new Date(m.unlockDate);
        return unlockDate >= weekStartDate && unlockDate < weekEndDate;
      });

      return weeklyUnlocked.length;
    } catch {
      return 0;
    }
  },
};

// ---------- 工具函数 ----------
/**
 * 计算某周（周一开始）的起始日期
 *  input: 任意 Date
 *  output: 起始 Date（周一 00:00:00）
 */
export function getWeekStart(d: Date = new Date()): Date {
  const day = d.getDay(); // 0=周日
  const diff = day === 0 ? -6 : 1 - day;
  const monday = new Date(d);
  monday.setDate(d.getDate() + diff);
  monday.setHours(0, 0, 0, 0);
  return monday;
}

/** YYYY-MM-DD */
export function formatYMD(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** 友好周范围显示：7月20日 - 7月26日 */
export function formatWeekRange(start: Date, end: Date): string {
  return `${start.getMonth() + 1}月${start.getDate()}日 - ${end.getMonth() + 1}月${end.getDate()}日`;
}

/** 默认激励语（接口未实现时回退） */
export const FALLBACK_ENCOURAGEMENTS = [
  '每一天都是新的成长，陪伴是最长情的告白',
  '你的努力，时间都看得见',
  '今天的你，比昨天更棒',
  '用心陪伴，静待花开',
  '每一个小习惯，都在塑造未来的你',
  '坚持的力量，超乎想象',
  '小小的坚持，大大的收获',
  '你是最棒的相信自己',
];