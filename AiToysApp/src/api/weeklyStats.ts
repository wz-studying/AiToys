/**
 * 周报 / 统计 API
 *
 * 规范路径：
 *  GET /children/{childId}/weekly-stats?week_start=YYYY-MM-DD
 *  GET /encouragement-phrases/random
 *
 * 后端可能尚未实现，本模块统一在 catch 时返回空数据，UI 走空态
 */

import { apiClient } from './client';
import type { ApiResponse } from '@/types';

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
export interface DailyStats {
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
  dailyStats: DailyStats[]; // 长度 7
  emotionDistribution: EmotionDistribution;
  analysisSummary?: string;
  suggestions?: string[];
}

// ---------- API ----------
export const weeklyStatsApi = {
  /**
   * 周报数据
   * 后端未实现时返回 null，UI 走空态
   */
  getWeeklyStats: async (
    childId: number | string,
    weekStart: string,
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
      console.warn('[weeklyStatsApi.getWeeklyStats] 接口暂未实现', (e as Error)?.message);
      return null;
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
      return null;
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
];