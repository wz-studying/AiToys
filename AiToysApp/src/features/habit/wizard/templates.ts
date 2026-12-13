import { habitTemplate } from '@/styles/decorTokens';

export type HabitCategory = 'life' | 'study' | 'health' | 'eyeCare' | 'custom';

export interface HabitTemplate {
  id: string;
  name: string;
  icon: string;
  /** 适用年龄段，空 = 全部 */
  ageRange?: '3-6' | '7-12' | '13+';
  category: HabitCategory;
  tip?: string;
}

export const HABIT_TEMPLATES: HabitTemplate[] = [
  { id: 'wake', name: '起床', icon: '🛏️', category: 'life', tip: '早睡早起身体好' },
  { id: 'brush', name: '刷牙', icon: '🪥', category: 'life', tip: '每天两次远离蛀牙' },
  { id: 'wash', name: '洗手', icon: '🧼', category: 'life', ageRange: '3-6', tip: '小手洗得干干净净' },
  { id: 'tidy', name: '整理玩具', icon: '🧸', category: 'life', ageRange: '3-6', tip: '玩具也要回家睡觉' },
  { id: 'bedtime', name: '按时睡觉', icon: '🌙', category: 'life', tip: '充足睡眠助力成长' },
  { id: 'drink', name: '多喝水', icon: '💧', category: 'life', tip: '每天八杯水' },

  { id: 'read', name: '读书', icon: '📚', category: 'study', tip: '腹有诗书气自华' },
  { id: 'homework', name: '完成作业', icon: '✏️', category: 'study', ageRange: '7-12', tip: '今日事今日毕' },
  { id: 'practice', name: '练习乐器', icon: '🎵', category: 'study', tip: '台上一分钟台下十年功' },
  { id: 'paint', name: '画画', icon: '🎨', category: 'study', ageRange: '3-6', tip: '用画笔描绘世界' },
  { id: 'puzzle', name: '玩益智游戏', icon: '🧩', category: 'study', ageRange: '3-6', tip: '越玩越聪明' },

  { id: 'exercise', name: '运动', icon: '🏃', category: 'health', tip: '每天运动一小时' },
  { id: 'outdoor', name: '户外活动', icon: '🌳', category: 'health', tip: '拥抱阳光和新鲜空气' },
  { id: 'eyeExercise', name: '做眼保健操', icon: '👁️', category: 'eyeCare', tip: '让眼睛休息一下' },
  { id: 'lookFar', name: '远眺放松', icon: '🏞️', category: 'eyeCare', tip: '看看窗外保护视力' },
  { id: 'screenLimit', name: '控制屏幕时间', icon: '📵', category: 'eyeCare', tip: '少看屏幕多看世界' },

  { id: 'story', name: '睡前故事', icon: '📖', category: 'life', tip: '故事伴我入梦乡' },
];

export const CATEGORY_CONFIG: Record<HabitCategory, { label: string; icon: string; color: string }> = {
  life: { label: '生活', icon: '🏠', color: habitTemplate.life },
  study: { label: '学习', icon: '📚', color: habitTemplate.study },
  health: { label: '健康', icon: '💪', color: habitTemplate.health },
  eyeCare: { label: '护眼', icon: '👀', color: habitTemplate.eyeCare },
  custom: { label: '自定义', icon: '✨', color: habitTemplate.custom },
};

export const AGE_RANGE_CONFIG = {
  '3-6': { label: '3-6岁', hint: '幼儿' },
  '7-12': { label: '7-12岁', hint: '小学' },
  '13+': { label: '13岁+', hint: '中学' },
} as const;

export const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];

export const EMOJI_LIST = ['🛏️', '🪥', '📚', '🏃', '🧸', '📖', '🌙', '☀️', '🍎', '🎨', '🎵', '✨'];

// 勋章按目标天数分级，创建时自动写入任务描述
export function pickMedal(days: number): string {
  if (days >= 90) return '🏆 金勋章';
  if (days >= 30) return '🥇 银勋章';
  if (days >= 21) return '🥉 铜勋章';
  if (days >= 7) return '🌟 小星星';
  return '🌱 新芽';
}
