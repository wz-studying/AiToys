/**
 * 周报（WeeklyReport）类型定义
 *
 * 每周一份，由 WeeklyReportStore 保存到本地 AsyncStorage
 * 数据来源：聚合 HabitStore / PointsStore / MoodStore + mock 生成
 */

export interface DailyRate {
  /** 周一=0 ... 周日=6 */
  weekday: number;
  /** 完成率 0-100 */
  rate: number;
  /** 完成习惯数（用于详情） */
  completed: number;
  /** 应做习惯数 */
  total: number;
}

export interface WeekMedal {
  /** 勋章图标 emoji */
  icon: string;
  /** 勋章名称 */
  name: string;
}

export interface EmotionDist {
  emotion: 'happy' | 'calm' | 'sad' | 'angry' | 'scared';
  count: number;
}

export interface WeeklyReport {
  /** 主键：周一日期 YYYY-MM-DD */
  weekStart: string;
  /** 周日日期 YYYY-MM-DD */
  weekEnd: string;
  /** 孩子ID（多孩子场景隔离） */
  childId: number;
  /** 周一label */
  weekLabel: string;
  /** 本周完成率 0-100 */
  weeklyRate: number;
  /** 上周完成率 0-100（用于对比） */
  lastWeekRate: number;
  /** 完成率变化（正=进步，负=退步） */
  rateChange: number;
  /** 本周完成习惯数 */
  completedHabits: number;
  /** 上周完成习惯数（用于对比） */
  lastWeekCompletedHabits: number;
  /** 连续打卡天数（取本周最后一天的 streak） */
  streakDays: number;
  /** 本周获得积分 */
  weeklyPoints: number;
  /** 累计积分（取本周最后一天的值） */
  totalPoints: number;
  /** 对话条数 */
  dialogueCount: number;
  /** 本周新获得勋章 */
  newMedals: WeekMedal[];
  /** 周一~周日 完成率 */
  dailyRates: DailyRate[];
  /** 情绪分布 */
  emotionDist: EmotionDist[];
  /** 主亮点（展示在顶部 banner） */
  highlight: string;
  /** 几条次要亮点 */
  highlights: string[];
  /** 下周展望 */
  nextOutlook: string;
  /** 本周金句（mock 生成） */
  goldenQuote: string;
  /** 生成时间 */
  generatedAt: string;
}

export interface WeeklyReportInput {
  childId: number;
  childName?: string;
  /** 本周完成率 0-100 */
  weeklyRate: number;
  /** 上周完成率 0-100 */
  lastWeekRate: number;
  /** 本周每日完成率（长度 7） */
  dailyRates: { rate: number; completed: number; total: number }[];
  /** 累计连续打卡天数 */
  streakDays: number;
  /** 本周获得积分 */
  weeklyPoints: number;
  /** 累计积分 */
  totalPoints: number;
  /** 本周对话条数 */
  dialogueCount: number;
  /** 本周新勋章 */
  newMedals: WeekMedal[];
  /** 情绪分布 */
  emotionDist: EmotionDist[];
  /** 上周完成习惯总数（用于对比） */
  lastWeekCompletedHabits: number;
  /** 本周被收藏的对话（用于挑选"本周金句"） */
  favorites?: { content: string }[];
}

/** 本周的金句库（mock 用） */
export const GOLDEN_QUOTES = [
  '"小智，你为什么叫小智？"',
  '"妈妈，今天我学到新东西啦！"',
  '"为什么月亮会变形状呀？"',
  '"我想和你一起看书～"',
  '"我今天超厉害的！"',
  '"明天还要继续加油哦！"',
  '"这个习惯我已经坚持好多天了！"',
];