
import { category } from '@/styles/decorTokens';

export type AchievementCategory =
  | 'habit'      // 习惯打卡 🌱
  | 'chat'       // 对话互动 💬
  | 'emotion'    // 情绪记录 ❤️
  | 'milestone'  // 成长里程碑 🏆
  | 'special';    // 特殊/隐藏勋章 ⭐

export interface Achievement {
  id: number | string;
  /** 用户勋章记录 id（用于标记已查看） */
  userAchievementId?: number | string;
  code: string;
  name: string;
  description: string;
  icon: string;            // emoji 或图标名
  category: AchievementCategory;
  /** 解锁时间 ISO 字符串 */
  unlockedAt: string;
  /** 是否未查看（用于首屏弹窗） */
  isViewed?: boolean;
  /** 是否新解锁（用于勋章墙 NEW 角标） */
  isNew?: boolean;
}

export const CATEGORY_THEME: Record<AchievementCategory, {
  bg: string;
  accent: string;
  icon: string;
  label: string;
}> = {
  habit:     { ...category.habit, icon: '🌱', label: '习惯' },
  chat:      { ...category.chat, icon: '💬', label: '对话' },
  emotion:   { ...category.emotion, icon: '❤️', label: '情绪' },
  milestone:  { ...category.milestone, icon: '🏆', label: '里程碑' },
  special:   { ...category.special, icon: '⭐', label: '特殊' },
};