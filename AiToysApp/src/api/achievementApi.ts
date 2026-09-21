/**
 * 勋章 API 抽象层
 *
 * 真实接口路径（待后端接入）：
 *   GET    /api/achievements                           勋章定义（全部）
 *   GET    /api/user-achievements?child_id={id}       已解锁勋章
 *   GET    /api/user-achievements?child_id={id}&is_viewed=false  新解锁
 *   POST   /api/user-achievements/:id/view             标记已查看
 *
 * 当前：未检测到真实 API 客户端时使用本地 mock 库，
 * 保证前端可独立运行展示。
 */

import { apiClient } from './clientApi';
import type { ApiResponse } from '@/types';
import type { Achievement, AchievementCategory } from '@/types/achievement';

// ==================== 类型定义 ====================

/** 勋章定义（静态配置） */
export interface AchievementDefinition {
  id: number | string;
  code: string;
  name: string;
  description: string;
  icon: string;
  category: AchievementCategory;
  /** 解锁条件描述 */
  unlockCondition?: string;
  /** 解锁所需进度（如连续打卡天数） */
  targetProgress?: number;
}

/** 用户已解锁的勋章记录 */
export interface UserAchievement {
  id: number | string;
  childId: number;
  achievementId: number | string;
  /** 解锁时间 */
  unlockDate: string;
  /** 是否已查看 */
  isViewed: boolean;
}

/** 合并后的勋章数据（页面使用） */
export interface MedalItem extends AchievementDefinition {
  /** 是否已解锁 */
  isUnlocked: boolean;
  /** 解锁日期 */
  unlockDate?: string;
  /** 是否已查看（仅已解锁勋章有效） */
  isViewed: boolean;
  /** 是否新解锁（未查看） */
  isNew: boolean;
}

// ==================== Mock 数据 ====================

/** 全部勋章定义（静态） */
const MOCK_DEFINITIONS: AchievementDefinition[] = [
  // ===== 打卡里程碑 =====
  {
    id: 'ach-0',
    code: 'first_checkin',
    name: '第一次打卡',
    description: '完成第1次习惯打卡，迈出成长第一步！',
    icon: '🌟',
    category: 'habit',
    unlockCondition: '完成第1次习惯打卡',
    targetProgress: 1,
  },
  {
    id: 'ach-1',
    code: 'streak_3',
    name: '坚持3天',
    description: '连续打卡3天，小明越来越棒！',
    icon: '💪',
    category: 'milestone',
    unlockCondition: '连续打卡3天',
    targetProgress: 3,
  },
  {
    id: 'ach-2',
    code: 'streak_7',
    name: '坚持7天',
    description: '连续打卡7天，坚持就是胜利！',
    icon: '🌈',
    category: 'milestone',
    unlockCondition: '连续打卡7天',
    targetProgress: 7,
  },
  {
    id: 'ach-3',
    code: 'streak_14',
    name: '坚持14天',
    description: '连续打卡14天，好习惯已经形成！',
    icon: '🚀',
    category: 'milestone',
    unlockCondition: '连续打卡14天',
    targetProgress: 14,
  },
  {
    id: 'ach-4',
    code: 'streak_21',
    name: '坚持21天',
    description: '连续打卡21天，习惯成自然！',
    icon: '🏆',
    category: 'milestone',
    unlockCondition: '连续打卡21天',
    targetProgress: 21,
  },
  {
    id: 'ach-5',
    code: 'habit_master',
    name: '习惯达人',
    description: '累计完成30次打卡！',
    icon: '⭐',
    category: 'milestone',
    unlockCondition: '累计打卡30次',
    targetProgress: 30,
  },
  {
    id: 'ach-6',
    code: 'brush_guardian',
    name: '刷牙小卫士',
    description: '完成10次刷牙打卡，守护牙齿健康！',
    icon: '🦷',
    category: 'habit',
    unlockCondition: '完成10次刷牙打卡',
    targetProgress: 10,
  },
  {
    id: 'ach-7',
    code: 'morning_hero',
    name: '早起小英雄',
    description: '完成10次早起打卡！',
    icon: '🌅',
    category: 'habit',
    unlockCondition: '完成10次早起打卡',
    targetProgress: 10,
  },
  {
    id: 'ach-8',
    code: 'reading_star',
    name: '阅读小达人',
    description: '完成10次阅读打卡！',
    icon: '📚',
    category: 'habit',
    unlockCondition: '完成10次阅读打卡',
    targetProgress: 10,
  },
  {
    id: 'ach-9',
    code: 'emotion_master',
    name: '情绪小能手',
    description: '记录10次情绪，做情绪的小主人！',
    icon: '💕',
    category: 'special',
    unlockCondition: '记录情绪10次',
    targetProgress: 10,
  },
  {
    id: 'ach-10',
    code: 'medal_collector',
    name: '勋章收藏家',
    description: '获得5枚勋章，太厉害了！',
    icon: '🎖️',
    category: 'milestone',
    unlockCondition: '获得5枚勋章',
    targetProgress: 5,
  },
  {
    id: 'ach-11',
    code: 'century_badge',
    name: '百日勋章',
    description: '坚持打卡100天，太厉害了！',
    icon: '🏆',
    category: 'milestone',
    unlockCondition: '累计打卡100天',
    targetProgress: 100,
  },
];

/** Mock 已解锁勋章（用户进度数据） */
const MOCK_USER_ACHIEVEMENTS: UserAchievement[] = [
  {
    id: 'ua-1',
    childId: 10,
    achievementId: 'ach-1',
    unlockDate: new Date().toISOString(),
    isViewed: false,
  },
  {
    id: 'ua-2',
    childId: 10,
    achievementId: 'ach-4',
    unlockDate: new Date().toISOString(),
    isViewed: false,
  },
  {
    id: 'ua-3',
    childId: 10,
    achievementId: 'ach-3',
    unlockDate: '2026-07-15T10:00:00Z',
    isViewed: true,
  },
  {
    id: 'ua-4',
    childId: 10,
    achievementId: 'ach-12',
    unlockDate: '2026-07-01T08:00:00Z',
    isViewed: true,
  },
];

const FLAG = { __mockUsed: false };

function shouldMock(): boolean {
  return !FLAG.__mockUsed;
}

// ==================== API 方法 ====================

export const achievementApi = {
  /**
   * 获取所有勋章定义（静态配置）
   */
  async getAllAchievements(): Promise<AchievementDefinition[]> {
    if (shouldMock()) {
      return MOCK_DEFINITIONS;
    }
    try {
      const res = await apiClient.get<AchievementDefinition[]>('/achievements');
      return (res as any) || MOCK_DEFINITIONS;
    } catch {
      return MOCK_DEFINITIONS;
    }
  },

  /**
   * 获取孩子的已解锁勋章列表
   */
  async getChildAchievements(childId: number): Promise<UserAchievement[]> {
    if (shouldMock()) {
      return MOCK_USER_ACHIEVEMENTS.filter(u => u.childId === childId);
    }
    try {
      const res = await apiClient.get<UserAchievement[]>(`/user-achievements`, {
        child_id: String(childId),
      });
      return (res as any)?.data || (res as any) || [];
    } catch {
      return [];
    }
  },

  /**
   * 获取未查看的新解锁勋章
   */
  async getUnviewed(childId: number): Promise<UserAchievement[]> {
    if (shouldMock()) {
      return MOCK_USER_ACHIEVEMENTS.filter(
        u => u.childId === childId && !u.isViewed
      );
    }
    try {
      const res = await apiClient.get<UserAchievement[]>(`/user-achievements`, {
        child_id: String(childId),
        is_viewed: 'false',
      });
      return (res as any)?.data || (res as any) || [];
    } catch {
      return [];
    }
  },

  /**
   * 标记勋章已查看
   */
  async markViewed(userAchievementId: number | string): Promise<boolean> {
    if (shouldMock()) {
      const target = MOCK_USER_ACHIEVEMENTS.find(
        u => u.id === userAchievementId
      );
      if (target) target.isViewed = true;
      return true;
    }
    try {
      await apiClient.post(`/user-achievements/${userAchievementId}/view`);
      return true;
    } catch {
      return false;
    }
  },

  /**
   * 合并勋章数据（页面核心逻辑）
   *
   * @param childId 孩子ID
   * @returns 完整的勋章列表（含解锁状态）
   */
  async getMedalList(childId: number): Promise<MedalItem[]> {
    // 1. 获取所有勋章定义
    const definitions = await achievementApi.getAllAchievements();

    // 2. 获取已解锁勋章列表
    const userAchievements = await achievementApi.getChildAchievements(childId);

    // 3. 构建已解锁ID映射
    const unlockedMap = new Map(
      userAchievements.map(u => [String(u.achievementId), u])
    );

    // 4. 合并数据
    const medals: MedalItem[] = definitions.map(def => {
      const unlocked = unlockedMap.get(String(def.id));
      const isUnlocked = !!unlocked;

      return {
        ...def,
        isUnlocked,
        unlockDate: unlocked?.unlockDate,
        isViewed: unlocked?.isViewed ?? true,
        isNew: isUnlocked && !(unlocked?.isViewed ?? true),
      };
    });

    return medals;
  },

  /**
   * 按分类分组的勋章数据
   */
  async getMedalListByCategory(
    childId: number
  ): Promise<Record<AchievementCategory | 'all', MedalItem[]>> {
    const medals = await achievementApi.getMedalList(childId);

    const grouped: Record<AchievementCategory | 'all', MedalItem[]> = {
      all: medals,
      habit: [],
      chat: [],
      emotion: [],
      milestone: [],
      special: [],
    };

    medals.forEach(m => {
      grouped[m.category].push(m);
    });

    return grouped;
  },

  /**
   * 获取统计信息
   */
  async getStats(childId: number): Promise<{
    total: number;
    unlocked: number;
    percent: number;
  }> {
    const medals = await achievementApi.getMedalList(childId);
    const total = medals.length;
    const unlocked = medals.filter(m => m.isUnlocked).length;
    const percent = total > 0 ? Math.round((unlocked / total) * 100) : 0;

    return { total, unlocked, percent };
  },

  /**
   * 打卡后检查是否有新解锁的勋章
   *
   * 逻辑：
   * 1. 拿到已解锁勋章列表
   * 2. 遍历所有未解锁的 streak/milestone 勋章
   * 3. 判断是否满足解锁条件（当前连续天数 / 累计打卡次数）
   * 4. 返回本次新解锁的勋章列表（空数组表示无新解锁）
   *
   * @param childId 孩子ID
   * @param currentStreak 打卡后的连续天数
   * @param totalCheckins 累计打卡次数
   * @returns 新解锁的勋章列表
   */
  async checkMedalUnlocks(
    childId: number,
    currentStreak: number,
    totalCheckins: number,
  ): Promise<AchievementDefinition[]> {
    // 1. 拿到已解锁的 ID 集合
    const userAchievements = await achievementApi.getChildAchievements(childId);
    const unlockedIds = new Set(userAchievements.map(u => String(u.achievementId)));

    // 2. 拿到所有定义
    const definitions = await achievementApi.getAllAchievements();

    // 3. 遍历找出本次新解锁
    const newlyUnlocked: AchievementDefinition[] = [];

    for (const def of definitions) {
      if (unlockedIds.has(String(def.id))) continue; // 已解锁，跳过

      let qualifies = false;

      switch (def.code) {
        // ===== 打卡里程碑 =====
        case 'first_checkin':
          qualifies = totalCheckins >= 1;
          break;
        case 'streak_3':
          qualifies = currentStreak >= 3;
          break;
        case 'streak_7':
          qualifies = currentStreak >= 7;
          break;
        case 'streak_14':
          qualifies = currentStreak >= 14;
          break;
        case 'streak_21':
          qualifies = currentStreak >= 21;
          break;
        case 'habit_master':
          qualifies = totalCheckins >= 30;
          break;
        case 'century_badge':
          qualifies = totalCheckins >= 100;
          break;
        // ===== 习惯专项勋章（需要后端提供分任务统计） =====
        // 刷牙/早起/阅读专项：目前 mock 直接解锁，真实场景从 taskStats 传入
        case 'brush_guardian':
        case 'morning_hero':
        case 'reading_star':
        case 'emotion_master':
        case 'medal_collector':
          // TODO: 等后端提供分任务累计数据后改为精确匹配
          // 当前阶段：统一按累计打卡次数做大致判断
          qualifies = totalCheckins >= (def.targetProgress ?? 10);
          break;
        // ===== 特殊/对话类勋章：不由打卡触发 =====
        default:
          break;
      }

      if (qualifies) {
        newlyUnlocked.push(def);
      }
    }

    // 4. 模拟写入已解锁记录（真实环境调用 POST /user-achievements）
    if (newlyUnlocked.length > 0 && shouldMock()) {
      for (const medal of newlyUnlocked) {
        // 避免重复添加
        if (!MOCK_USER_ACHIEVEMENTS.some(u => u.achievementId === medal.id)) {
          MOCK_USER_ACHIEVEMENTS.push({
            id: `ua-mock-${Date.now()}-${Math.random()}`,
            childId,
            achievementId: medal.id,
            unlockDate: new Date().toISOString(),
            isViewed: false,
          });
        }
      }
    }

    return newlyUnlocked;
  },
};
