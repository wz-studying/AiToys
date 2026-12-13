import pointsService from '@/api/pointsServiceApi';
import { apiClient } from '@/api/clientApi';
import { pointsType } from '@/styles/decorTokens';

// ===== 类型 =====

/** 积分变动类型（统一规范 + 历史兼容） */
export type PointsType =
  | 'TASK_REWARD' // 任务奖励
  | 'ACHIEVEMENT_BONUS' // 勋章奖励
  | 'REDEEM' // 积分兑换（消费）
  | 'ADMIN_ADJUST'; // 系统调整

/** 积分类型视觉配置 */
export interface PointsTypeMeta {
  label: string;
  icon: string;
  iconBg: string;
  textColor: string;
}

export const POINTS_TYPE_META: Record<PointsType, PointsTypeMeta> = {
  TASK_REWARD: {
    label: '任务奖励',
    icon: '🪥',
    iconBg: pointsType.earn.bg,
    textColor: pointsType.earn.text,
  },
  ACHIEVEMENT_BONUS: {
    label: '勋章奖励',
    icon: '🏅',
    iconBg: pointsType.bonus.bg,
    textColor: pointsType.bonus.text,
  },
  REDEEM: {
    label: '积分兑换',
    icon: '🎁',
    iconBg: pointsType.redeem.bg,
    textColor: pointsType.redeem.text,
  },
  ADMIN_ADJUST: {
    label: '系统调整',
    icon: '📝',
    iconBg: pointsType.adjust.bg,
    textColor: pointsType.adjust.text,
  },
};

/** 兼容历史 type */
const LEGACY_TYPE_MAP: Record<string, PointsType> = {
  TASK_REWARD: 'TASK_REWARD',
  ACHIEVEMENT_REWARD: 'ACHIEVEMENT_BONUS',
  ACHIEVEMENT_BONUS: 'ACHIEVEMENT_BONUS',
  REDEEM: 'REDEEM',
  DAILY_BONUS: 'TASK_REWARD',
  ADMIN_ADJUST: 'ADMIN_ADJUST',
};

function normalizeType(raw: string): PointsType {
  const t = raw as PointsType;
  return LEGACY_TYPE_MAP[t] ?? 'TASK_REWARD';
}

/** 积分账户总览 */
export interface PointsOverview {
  totalPoints: number;
  usedPoints: number;
  availablePoints: number;
}

/** 积分变动记录 */
export interface PointsRecord {
  id: string;
  type: PointsType;
  amount: number;
  title: string;
  remark?: string;
  createdAt: string;
}

/** 积分列表响应 */
export interface PointsListResponse {
  list: PointsRecord[];
  total: number;
  hasMore: boolean;
}

/** 单日趋势 */
export interface PointsTrendPoint {
  date: string;
  label: string; // 显示用的日期标签（"16"）
  points: number;
  isToday?: boolean;
}

/** 兑换商品 */
export interface PointsProduct {
  id: number;
  name: string;
  icon: string;
  cost: number;
  stock: number;
  category?: string;
}

export interface RedeemResult {
  success: boolean;
  remainingPoints: number;
  product: PointsProduct;
}

// 商品分类配置
export const PRODUCT_CATEGORIES = {
  all: { label: '全部', icon: '📋' },
  toy: { label: '玩具', icon: '🧸' },
  book: { label: '图书', icon: '📚' },
  art: { label: '文具', icon: '🎨' },
  medal: { label: '勋章', icon: '⭐' },
  stationery: { label: '学习用品', icon: '✏️' },
  sports: { label: '运动', icon: '⚽' },
} as const;

export type ProductCategory = keyof typeof PRODUCT_CATEGORIES;

// ===== 数据适配 =====
function toRecord(raw: any): PointsRecord {
  const type = normalizeType(String(raw.type ?? 'TASK_REWARD'));
  return {
    id: String(raw.id ?? ''),
    type,
    amount: Number(raw.amount ?? 0),
    title: String(raw.title ?? raw.remark ?? POINTS_TYPE_META[type].label),
    remark: raw.remark,
    createdAt: String(raw.created_at ?? raw.createdAt ?? ''),
  };
}

function toOverview(raw: any): PointsOverview {
  const total = Number(raw?.totalPoints ?? raw?.total_points ?? 0);
  const used = Number(raw?.usedPoints ?? raw?.used_points ?? raw?.spentPoints ?? 0);
  const available = Number(
    raw?.availablePoints ?? raw?.available_points ?? Math.max(0, total - used),
  );
  return { totalPoints: total, usedPoints: used, availablePoints: available };
}

// ===== API 实现 =====
export const pointsApi = {
  /** 获取积分总览 */
  async getOverview(childId: string | number): Promise<PointsOverview> {
    const res = await pointsService.getPointsOverview(Number(childId));
    const data = (res as any)?.data ?? res;
    return toOverview(data);
  },

  async getTransactions(params: {
    childId: string | number;
    page?: number;
    size?: number;
    type?: PointsType;
  }): Promise<PointsListResponse> {
    const page = params.page ?? 1;
    const size = params.size ?? 20;

    const res: any = await pointsService.getTransactions(
      Number(params.childId),
      page,
      size,
      params.type,
    );
    const list: any[] =
      res?.data?.items || res?.data?.list || res?.items || res?.list || [];
    const total: number = res?.data?.total ?? list.length;
    const pageSize: number = res?.data?.pageSize ?? size;
    return {
      list: list.map(toRecord),
      total,
      hasMore: res?.data?.hasMore ?? page * pageSize < total,
    };
  },

  /** 近 N 天积分趋势（每天获得的积分） */
  async getTrend(
    childId: string | number,
    days = 7,
  ): Promise<PointsTrendPoint[]> {
    const res: any = await pointsService.getTrend(Number(childId), days);
    const data: any[] = (res as any)?.data ?? res ?? [];
    const today = new Date();
    return (Array.isArray(data) ? data : []).map((d) => {
      const dt = new Date(String(d.date));
      const isToday =
        dt.getFullYear() === today.getFullYear() &&
        dt.getMonth() === today.getMonth() &&
        dt.getDate() === today.getDate();
      return {
        date: String(d.date),
        label: String(dt.getDate()),
        points: Number(d.points ?? 0),
        isToday,
      };
    });
  },

  async getProducts(): Promise<PointsProduct[]> {
    const res: any = await apiClient.get<any>('/points/products');
    const data: any[] = (res as any)?.data?.list ?? (res as any)?.data ?? [];
    return (Array.isArray(data) ? data : []).map((d) => ({
      id: Number(d.id),
      name: String(d.name ?? ''),
      icon: String(d.icon ?? '🎁'),
      cost: Number(d.cost ?? d.points ?? 0),
      stock: Number(d.stock ?? 0),
    }));
  },

  async redeem(
    childId: string | number,
    product: PointsProduct,
  ): Promise<RedeemResult> {
    const res: any = await pointsService.redeem(
      Number(childId),
      product.id,
      product.cost,
    );
    const data: any = (res as any)?.data ?? res;
    return {
      success: !!data?.success,
      remainingPoints: Number(data?.remainingPoints ?? 0),
      product,
    };
  },

  /** 获取最近兑换记录：复用 getTransactions，过滤 type='REDEEM' */
  async getRedeemHistory(
    childId: string | number,
    limit = 5,
  ): Promise<PointsRecord[]> {
    const res = await this.getTransactions({
      childId,
      page: 1,
      size: 50,
      type: 'REDEEM',
    });
    return res.list.slice(0, limit);
  },
};
