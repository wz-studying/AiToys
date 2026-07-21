/**
 * 积分计算工具函数
 */

/** 任务完成积分计算 */
export interface TaskPointsConfig {
  basePoints: number;
  streak3DaysBonus: number;
  streak7DaysBonus: number;
  postureBonus: number;
}

const DEFAULT_POINTS_CONFIG: TaskPointsConfig = {
  basePoints: 10,
  streak3DaysBonus: 5,
  streak7DaysBonus: 15,
  postureBonus: 3,
};

/** 计算任务完成积分 */
export function calculateTaskPoints(
  currentStreak: number,
  hasGoodPosture: boolean,
  config: TaskPointsConfig = DEFAULT_POINTS_CONFIG
): { basePoints: number; bonusPoints: number; totalPoints: number } {
  let bonusPoints = 0;
  
  if (currentStreak >= 7) {
    bonusPoints += config.streak7DaysBonus;
  } else if (currentStreak >= 3) {
    bonusPoints += config.streak3DaysBonus;
  }
  
  if (hasGoodPosture) {
    bonusPoints += config.postureBonus;
  }
  
  return {
    basePoints: config.basePoints,
    bonusPoints,
    totalPoints: config.basePoints + bonusPoints,
  };
}

/** 计算连续打卡奖励 */
export function calculateStreakBonus(
  currentStreak: number,
  thresholds: number[] = [3, 7, 14, 30]
): { reached: number; bonus: number } {
  const bonusMap: Record<number, number> = {
    3: 5,
    7: 15,
    14: 30,
    30: 50,
  };
  
  let reached = 0;
  let bonus = 0;
  
  for (const threshold of thresholds) {
    if (currentStreak >= threshold) {
      reached = threshold;
      bonus = bonusMap[threshold] || 0;
    }
  }
  
  return { reached, bonus };
}

/** 计算积分升级进度 */
export function calculateLevelProgress(
  currentPoints: number,
  levelThresholds: number[] = [0, 100, 300, 600, 1000, 1500, 2100, 2800, 3600, 4500, 5500]
): { level: number; progress: number; nextLevelPoints: number | null; currentLevelMin: number } {
  let level = 1;
  let currentLevelMin = 0;
  
  for (let i = levelThresholds.length - 1; i >= 0; i--) {
    if (currentPoints >= levelThresholds[i]) {
      level = i + 1;
      currentLevelMin = levelThresholds[i];
      break;
    }
  }
  
  const nextLevelIndex = level; // level是1-based，所以直接用作index
  const nextLevelPoints = levelThresholds[nextLevelIndex] ?? null;
  
  let progress = 100;
  if (nextLevelPoints !== null) {
    progress = ((currentPoints - currentLevelMin) / (nextLevelPoints - currentLevelMin)) * 100;
    progress = Math.min(Math.max(progress, 0), 100);
  }
  
  return { level, progress, nextLevelPoints, currentLevelMin };
}

/** 格式化积分数显示 */
export function formatPoints(points: number): string {
  if (points >= 10000) {
    return `${(points / 10000).toFixed(1)}万`;
  }
  if (points >= 1000) {
    return `${(points / 1000).toFixed(1)}k`;
  }
  return points.toString();
}

/** 验证积分变动是否合法 */
export function validatePointsChange(
  currentBalance: number,
  changeAmount: number,
  direction: 'increase' | 'decrease'
): { valid: boolean; error?: string } {
  if (direction === 'decrease') {
    if (changeAmount > currentBalance) {
      return { valid: false, error: '积分不足' };
    }
    if (changeAmount < 0) {
      return { valid: false, error: '扣减积分不能为负数' };
    }
  }
  
  if (direction === 'increase' && changeAmount < 0) {
    return { valid: false, error: '增加积分不能为负数' };
  }
  
  return { valid: true };
}

/** 计算本周积分 */
export function calculateWeekPoints(transactions: { points: number; direction: 'increase' | 'decrease'; createdAt: string }[]): number {
  const now = new Date();
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - now.getDay());
  startOfWeek.setHours(0, 0, 0, 0);
  
  return transactions
    .filter(t => {
      const date = new Date(t.createdAt);
      return date >= startOfWeek && t.direction === 'increase';
    })
    .reduce((sum, t) => sum + t.points, 0);
}

/** 计算本月积分 */
export function calculateMonthPoints(transactions: { points: number; direction: 'increase' | 'decrease'; createdAt: string }[]): number {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  
  return transactions
    .filter(t => {
      const date = new Date(t.createdAt);
      return date >= startOfMonth && t.direction === 'increase';
    })
    .reduce((sum, t) => sum + t.points, 0);
}
