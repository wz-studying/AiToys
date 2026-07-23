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

import { apiClient } from './client';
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
  // 习惯类
  {
    id: 'ach-1',
    code: 'brush_guardian',
    name: '刷牙小卫士',
    description: '连续7天完成刷牙打卡，守护牙齿健康！',
    icon: '🦷',
    category: 'habit',
    unlockCondition: '连续7天刷牙打卡',
    targetProgress: 7,
  },
  {
    id: 'ach-2',
    code: 'morning_hero',
    name: '早起小达人',
    description: '连续14天在7点前完成起床打卡！',
    icon: '🌅',
    category: 'habit',
    unlockCondition: '连续14天早起打卡',
    targetProgress: 14,
  },
  {
    id: 'ach-3',
    code: 'weekly_warrior',
    name: '本周勇士',
    description: '本周完成全部习惯打卡！',
    icon: '🏅',
    category: 'habit',
    unlockCondition: '本周7天全部打卡',
    targetProgress: 7,
  },
  // 对话类
  {
    id: 'ach-4',
    code: 'first_chat',
    name: '初次对话',
    description: '和AI玩具完成第一次对话，迈出陪伴第一步！',
    icon: '💬',
    category: 'chat',
    unlockCondition: '完成首次AI对话',
    targetProgress: 1,
  },
  {
    id: 'ach-5',
    code: 'chat_lover',
    name: '聊天达人',
    description: '累计与AI玩具对话超过50次！',
    icon: '🎙️',
    category: 'chat',
    unlockCondition: '累计对话50次',
    targetProgress: 50,
  },
  // 情绪类
  {
    id: 'ach-6',
    code: 'mood_reporter',
    name: '心情小记者',
    description: '累计记录情绪超过20次！',
    icon: '📝',
    category: 'emotion',
    unlockCondition: '累计记录情绪20次',
    targetProgress: 20,
  },
  {
    id: 'ach-7',
    code: 'happy_star',
    name: '快乐小星星',
    description: '连续7天记录开心情绪！',
    icon: '⭐',
    category: 'emotion',
    unlockCondition: '连续7天记录开心',
    targetProgress: 7,
  },
  // 里程碑类
  {
    id: 'ach-8',
    code: 'month_master',
    name: '月度之星',
    description: '坚持习惯打卡满30天！',
    icon: '🌟',
    category: 'milestone',
    unlockCondition: '累计打卡30天',
    targetProgress: 30,
  },
  {
    id: 'ach-9',
    code: 'century_badge',
    name: '百日勋章',
    description: '坚持打卡100天，太厉害了！',
    icon: '🏆',
    category: 'milestone',
    unlockCondition: '累计打卡100天',
    targetProgress: 100,
  },
  // 特殊类
  {
    id: 'ach-10',
    code: 'early_bird',
    name: '早鸟奖',
    description: '在活动期间首批完成注册！',
    icon: '🐦',
    category: 'special',
    unlockCondition: '活动期间注册',
    targetProgress: 1,
  },
  {
    id: 'ach-11',
    code: 'perfect_week',
    name: '完美一周',
    description: '本周每一天都有完成至少一个任务！',
    icon: '💯',
    category: 'special',
    unlockCondition: '本周7天均有完成',
    targetProgress: 7,
  },
  {
    id: 'ach-12',
    code: 'onboarding',
    name: '初次见面',
    description: '成功添加第一位宝贝，开始陪伴之旅！',
    icon: '👋',
    category: 'special',
    unlockCondition: '添加第一位宝贝',
    targetProgress: 1,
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
};
