/**
 * 积分类型定义
 */

/** 积分变动类型 */
export type PointsChangeType = 
  | 'task_complete'      // 任务完成
  | 'bonus'              // 奖励积分
  | 'streak_bonus'       // 连续打卡奖励
  | 'posture_bonus'      // 坐姿保持奖励
  | 'ai_interaction'     // AI互动奖励
  | 'manual_adjust';     // 手动调整

/** 积分变动方向 */
export type PointsChangeDirection = 'increase' | 'decrease';

/** 积分变动记录 */
export interface PointsTransaction {
  id: string;
  childId: string;
  childName?: string;
  type: PointsChangeType;
  direction: PointsChangeDirection;
  points: number;
  balance: number;
  description: string;
  taskId?: string;
  taskName?: string;
  createdAt: string;
}

/** 积分账户信息 */
export interface PointsAccount {
  childId: string;
  childName: string;
  balance: number;
  totalEarned: number;
  totalSpent: number;
  level: number;
  title: string;
  nextLevelPoints?: number;
  progress: number; // 0-100
}

/** 积分等级信息 */
export interface PointsLevel {
  level: number;
  title: string;
  minPoints: number;
  maxPoints?: number;
  badge?: string;
  privileges: string[];
}

/** 积分变动请求 */
export interface PointsChangeRequest {
  childId: string;
  type: PointsChangeType;
  points: number;
  description: string;
  taskId?: string;
}

/** 积分历史记录查询 */
export interface PointsHistoryQuery {
  childId: string;
  type?: PointsChangeType;
  startDate?: string;
  endDate?: string;
  page?: number;
  pageSize?: number;
}

/** 积分统计 */
export interface PointsStats {
  childId: string;
  totalPoints: number;
  todayPoints: number;
  weekPoints: number;
  monthPoints: number;
  taskCompletionCount: number;
  currentStreak: number;
  longestStreak: number;
}

/** 积分奖励规则 */
export interface PointsRewardRule {
  type: PointsChangeType;
  basePoints: number;
  bonusRules?: {
    condition: string;
    bonusPoints: number;
  }[];
  dailyLimit?: number;
  description: string;
}

/** 积分商城商品 */
export interface PointsMallItem {
  id: string;
  name: string;
  description: string;
  icon: string;
  points: number;
  stock: number;
  isAvailable: boolean;
}

/** 积分兑换记录 */
export interface PointsRedeemRecord {
  id: string;
  childId: string;
  itemId: string;
  itemName: string;
  itemIcon: string;
  points: number;
  status: 'pending' | 'completed' | 'cancelled';
  redeemedAt: string;
  completedAt?: string;
}

/** 获取积分变动类型标签 */
export function getPointsChangeTypeLabel(type: PointsChangeType): string {
  const labels: Record<PointsChangeType, string> = {
    task_complete: '任务完成',
    bonus: '奖励积分',
    streak_bonus: '连续打卡',
    posture_bonus: '坐姿保持',
    ai_interaction: 'AI互动',
    manual_adjust: '手动调整',
  };
  return labels[type];
}

/** 获取积分变动类型图标 */
export function getPointsChangeTypeIcon(type: PointsChangeType): string {
  const icons: Record<PointsChangeType, string> = {
    task_complete: '✅',
    bonus: '🎁',
    streak_bonus: '🔥',
    posture_bonus: '👍',
    ai_interaction: '💬',
    manual_adjust: '⚙️',
  };
  return icons[type];
}

/** 计算等级 */
export function calculateLevel(totalPoints: number): number {
  const levelThresholds = [0, 100, 300, 600, 1000, 1500, 2100, 2800, 3600, 4500, 5500];
  
  for (let i = levelThresholds.length - 1; i >= 0; i--) {
    if (totalPoints >= levelThresholds[i]) {
      return i + 1;
    }
  }
  return 1;
}

/** 获取等级称号 */
export function getLevelTitle(level: number): string {
  const titles: Record<number, string> = {
    1: '小小萌新',
    2: '成长小童',
    3: '勤奋小将',
    4: '习惯达人',
    5: '自律小标兵',
    6: '成长之星',
    7: '优秀少年',
    8: '全能小冠军',
    9: '卓越之星',
    10: '超级榜样',
    11: '传奇小达人',
  };
  return titles[level] || '未知';
}

/** 获取等级徽章 */
export function getLevelBadge(level: number): string {
  if (level >= 10) return '👑';
  if (level >= 7) return '⭐';
  if (level >= 4) return '🌟';
  return '✨';
}

/** 计算等级进度 */
export function calculateLevelProgress(totalPoints: number): { progress: number; nextLevelPoints: number | undefined } {
  const levelThresholds = [0, 100, 300, 600, 1000, 1500, 2100, 2800, 3600, 4500, 5500];
  
  let currentLevel = 1;
  for (let i = levelThresholds.length - 1; i >= 0; i--) {
    if (totalPoints >= levelThresholds[i]) {
      currentLevel = i + 1;
      break;
    }
  }
  
  if (currentLevel >= levelThresholds.length) {
    return { progress: 100, nextLevelPoints: undefined };
  }
  
  const currentMin = levelThresholds[currentLevel - 1];
  const nextMin = levelThresholds[currentLevel];
  const progress = ((totalPoints - currentMin) / (nextMin - currentMin)) * 100;
  
  return { 
    progress: Math.min(Math.max(progress, 0), 100), 
    nextLevelPoints: nextMin 
  };
}
