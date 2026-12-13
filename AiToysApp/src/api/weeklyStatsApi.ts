
import { apiClient, ApiError } from './clientApi';
import { mood } from '@/styles/decorTokens';

// ---------- 情绪枚举映射 ----------
export type EmotionKey = 1 | 2 | 3 | 4 | 5;
export const EMOTION_KEY_MAP: Record<
  EmotionKey,
  { label: string; emoji: string; color: string }
> = {
  1: { label: '开心', emoji: '😊', color: mood.happy },
  2: { label: '平静', emoji: '😐', color: mood.calm },
  3: { label: '难过', emoji: '😢', color: mood.sad },
  4: { label: '生气', emoji: '😡', color: mood.angry },
  5: { label: '害怕', emoji: '😨', color: mood.scared },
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
      const data: any = await apiClient.get<WeeklyStats>(
        `/children/${childId}/weekly-stats`,
        { week_start: weekStart } as any,
      );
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
      // NOT_IMPLEMENTED 错误静默处理（后端未实现）
      if (!(e instanceof ApiError) || e.message !== 'NOT_IMPLEMENTED') {
        console.warn('[weeklyStatsApi.getWeeklyStats]', e);
      }
      return null;
    }
  },

  /** 随机激励语 */
  getRandomEncouragement: async (): Promise<string | null> => {
    try {
      const data = await apiClient.get<string | { text: string }>(
        '/encouragement-phrases/random',
      );
      if (typeof data === 'string') return data;
      if (data && typeof data.text === 'string') return data.text;
      return null;
    } catch {
      return null;
    }
  },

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