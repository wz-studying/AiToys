/**
 * 勋章（成就）领域类型
 *
 * 与后端 user_achievement / achievement_definition 表对齐。
 * 纯前端场景下，未接入后端时由 mockApi 返回本地数据。
 */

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

/**
 * 勋章分类的展示色（严格按设计规范）
 * 分类	主题色	说明
 * habit	  #4CAF50 🌱	习惯类勋章
 * chat	  #1890FF 💬	对话类勋章
 * emotion	#EB2F96 ❤️	情绪类勋章
 * milestone	#722ED1 🏆	里程碑类勋章
 * special	#F5222D ⭐	特殊/隐藏勋章
 */
export const CATEGORY_THEME: Record<AchievementCategory, {
  bg: string;
  accent: string;
  icon: string;
  label: string;
}> = {
  habit:     { bg: '#E8F5E9', accent: '#4CAF50', icon: '🌱', label: '习惯' },
  chat:      { bg: '#E3F2FD', accent: '#1890FF', icon: '💬', label: '对话' },
  emotion:   { bg: '#FCE4EC', accent: '#EB2F96', icon: '❤️', label: '情绪' },
  milestone:  { bg: '#F3E5F5', accent: '#722ED1', icon: '🏆', label: '里程碑' },
  special:   { bg: '#FFF1F0', accent: '#F5222D', icon: '⭐', label: '特殊' },
};