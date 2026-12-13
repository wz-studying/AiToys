
import { apiClient } from './clientApi';
import type { AchievementCategory } from '@/types/achievement';

// ==================== 类型定义 ====================

/** 后端 unlock_condition 结构 */
interface BackendUnlockCondition {
  type?: string;
  threshold?: number;
  target_habit?: number | null;
}

/** 后端成就定义 */
interface BackendAchievement {
  id: number;
  name: string;
  icon: string;
  description?: string | null;
  unlockCondition?: BackendUnlockCondition;
  sortOrder?: number;
  status?: number;
}

/** 后端已解锁记录 */
interface BackendUserAchievement {
  id: number;
  childId: number;
  achievementId: number;
  unlockDate: string;
  isViewed: boolean;
}

/** 勋章定义（页面使用） */
export interface AchievementDefinition {
  id: number | string;
  code: string;
  name: string;
  description: string;
  icon: string;
  category: AchievementCategory;
  /** 解锁条件描述 */
  unlockCondition?: string;
  /** 解锁所需进度 */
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
  /** 用户勋章记录 id，标记已读时使用 */
  userAchievementId?: number | string;
  /** 是否已解锁 */
  isUnlocked: boolean;
  /** 解锁日期 */
  unlockDate?: string;
  /** 是否已查看（仅已解锁勋章有效） */
  isViewed: boolean;
  /** 是否新解锁（未查看） */
  isNew: boolean;
}

// ==================== 后端字段映射 ====================

const CONDITION_TYPE_LABEL: Record<string, string> = {
  continuous_days: '连续打卡',
  week_full_completion: '一周全部完成',
  continuous_emotion_days: '连续记录情绪',
};

function categoryOf(conditionType?: string): AchievementCategory {
  switch (conditionType) {
    case 'continuous_emotion_days':
      return 'emotion';
    case 'week_full_completion':
      return 'habit';
    case 'continuous_days':
      return 'milestone';
    default:
      return 'special';
  }
}

function unlockConditionText(cond?: BackendUnlockCondition): string | undefined {
  if (!cond?.type) return undefined;
  const label = CONDITION_TYPE_LABEL[cond.type] ?? cond.type;
  return cond.threshold ? `${label} ${cond.threshold} 次` : label;
}

function toDefinition(raw: BackendAchievement): AchievementDefinition {
  return {
    id: raw.id,
    code: String(raw.id),
    name: raw.name,
    description: raw.description ?? '',
    icon: raw.icon,
    category: categoryOf(raw.unlockCondition?.type),
    unlockCondition: unlockConditionText(raw.unlockCondition),
    targetProgress: raw.unlockCondition?.threshold,
  };
}

function toUserAchievement(raw: BackendUserAchievement): UserAchievement {
  return {
    id: raw.id,
    childId: raw.childId,
    achievementId: raw.achievementId,
    unlockDate: raw.unlockDate,
    isViewed: raw.isViewed,
  };
}

// ==================== API 方法 ====================

export const achievementApi = {
  /** 获取所有勋章定义 */
  async getAllAchievements(): Promise<AchievementDefinition[]> {
    const rows = await apiClient.get<BackendAchievement[]>('/achievements');
    return (rows ?? []).map(toDefinition);
  },

  /** 获取孩子的已解锁勋章列表 */
  async getChildAchievements(childId: number): Promise<UserAchievement[]> {
    const rows = await apiClient.get<BackendUserAchievement[]>(
      `/achievements/child/${childId}`,
    );
    return (rows ?? []).map(toUserAchievement);
  },

  /** 获取未查看的新解锁勋章 */
  async getUnviewed(childId: number): Promise<UserAchievement[]> {
    const rows = await apiClient.get<BackendUserAchievement[]>(
      `/achievements/child/${childId}/unviewed`,
    );
    return (rows ?? []).map(toUserAchievement);
  },

  /** 标记勋章已查看（传用户勋章记录 id） */
  async markViewed(userAchievementId: number | string): Promise<boolean> {
    try {
      await apiClient.post<void>(`/achievements/${userAchievementId}/viewed`);
      return true;
    } catch {
      return false;
    }
  },

  async getMedalList(childId: number): Promise<MedalItem[]> {
    const [definitions, userAchievements] = await Promise.all([
      achievementApi.getAllAchievements(),
      achievementApi.getChildAchievements(childId),
    ]);

    const unlockedMap = new Map(
      userAchievements.map((u) => [String(u.achievementId), u]),
    );

    return definitions.map((def) => {
      const unlocked = unlockedMap.get(String(def.id));
      const isUnlocked = !!unlocked;
      return {
        ...def,
        userAchievementId: unlocked?.id,
        isUnlocked,
        unlockDate: unlocked?.unlockDate,
        isViewed: unlocked?.isViewed ?? true,
        isNew: isUnlocked && !(unlocked?.isViewed ?? true),
      };
    });
  },

  /** 按分类分组的勋章数据 */
  async getMedalListByCategory(
    childId: number,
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

    medals.forEach((m) => {
      grouped[m.category].push(m);
    });

    return grouped;
  },

  /** 获取统计信息 */
  async getStats(childId: number): Promise<{
    total: number;
    unlocked: number;
    percent: number;
  }> {
    const medals = await achievementApi.getMedalList(childId);
    const total = medals.length;
    const unlocked = medals.filter((m) => m.isUnlocked).length;
    const percent = total > 0 ? Math.round((unlocked / total) * 100) : 0;

    return { total, unlocked, percent };
  },

  /** 拉取未查看勋章（打卡后用于庆祝弹窗） */
  async getUnviewedMedals(childId: number): Promise<MedalItem[]> {
    const [definitions, unviewed] = await Promise.all([
      achievementApi.getAllAchievements(),
      achievementApi.getUnviewed(childId),
    ]);
    const defMap = new Map(definitions.map((d) => [String(d.id), d]));
    const unviewedIds = new Set(unviewed.map((u) => String(u.achievementId)));

    return definitions
      .filter((d) => unviewedIds.has(String(d.id)))
      .map((d) => ({
        ...(defMap.get(String(d.id)) ?? d),
        isUnlocked: true,
        isViewed: false,
        isNew: true,
      }));
  },
};
