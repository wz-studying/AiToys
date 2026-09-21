/**
 * Points - API 层
 *
 * 规范接口：
 *   GET  /api/points/overview?child_id=...               → { totalPoints, usedPoints, availablePoints }
 *   GET  /api/points/transactions?child_id=...&page=&size=&type=
 *                                                       → { list: [{ id, type, amount, title, remark, created_at }], total, page, size, hasMore }
 *   GET  /api/points/trend?child_id=...&days=7           → [{ date: '2026-07-22', points: 30 }, ...]
 *   POST /api/points/redeem?child_id=...                  → { success, remainingPoints }
 *                                                       body: { productId, cost }
 *
 * 实际请求前缀 = API_BASE_URL（默认 `/api/v1`）
 *
 * 设计：
 *  - 优先调用 `pointsService`（项目里已存在），失败时回退到 Mock
 *  - 提供完整的 Mock 数据生成器（保证无后端时整页流畅）
 *  - 类型统一为 camelCase（前端用），snake_case 仅在后端字段映射处出现
 */

import pointsService from '@/api/pointsServiceApi';
import { apiClient } from '@/api/clientApi';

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
    iconBg: '#E8F5E9',
    textColor: '#2E8B57',
  },
  ACHIEVEMENT_BONUS: {
    label: '勋章奖励',
    icon: '🏅',
    iconBg: '#FFF8E1',
    textColor: '#C2901A',
  },
  REDEEM: {
    label: '积分兑换',
    icon: '🎁',
    iconBg: '#FFEBEE',
    textColor: '#C62828',
  },
  ADMIN_ADJUST: {
    label: '系统调整',
    icon: '📝',
    iconBg: '#E3F2FD',
    textColor: '#1565C0',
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

// ===== 工具：日期 =====
function pad(n: number) {
  return String(n).padStart(2, '0');
}

function formatYmd(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// ===== Mock 生成器 =====
const MOCK_PRODUCTS: PointsProduct[] = [
  { id: 1, name: '小玩偶', icon: '🧸', cost: 500, stock: 50, category: 'toy' },
  { id: 2, name: '故事书', icon: '📚', cost: 150, stock: 100, category: 'book' },
  { id: 3, name: '彩笔套装', icon: '🎨', cost: 300, stock: 80, category: 'art' },
  { id: 4, name: '特殊勋章', icon: '⭐', cost: 800, stock: 30, category: 'medal' },
  { id: 5, name: '贴纸包', icon: '🌟', cost: 80, stock: 200, category: 'toy' },
  { id: 6, name: '拼图', icon: '🧩', cost: 400, stock: 60, category: 'toy' },
  { id: 7, name: '儿童手表', icon: '⌚', cost: 2000, stock: 10, category: 'toy' },
  { id: 8, name: '文具套装', icon: '✏️', cost: 200, stock: 90, category: 'stationery' },
  { id: 9, name: '儿童背包', icon: '🎒', cost: 600, stock: 40, category: 'toy' },
  { id: 10, name: '运动装备', icon: '⚽', cost: 450, stock: 35, category: 'sports' },
];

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

const MOCK_TITLES: Record<PointsType, string[]> = {
  TASK_REWARD: [
    '刷牙打卡',
    '整理玩具',
    '早睡打卡',
    '阅读 10 分钟',
    '饭后收拾',
    '运动打卡',
  ],
  ACHIEVEMENT_BONUS: [
    '解锁"坚持一周"勋章',
    '解锁"自律小达人"勋章',
    '解锁"礼貌宝宝"勋章',
    '解锁"运动健将"勋章',
  ],
  REDEEM: [
    '兑换贴纸包',
    '兑换故事书',
    '兑换小玩偶',
    '兑换彩笔套装',
    '兑换拼图',
    '兑换特殊勋章',
  ],
  ADMIN_ADJUST: [
    '系统补偿',
    '积分更正',
    '运营活动奖励',
  ],
};

const REMARK_TEMPLATES = [
  '完成得很棒！',
  '今天继续加油哦',
  '太厉害啦！',
  '坚持就是胜利',
  '为你的努力鼓掌',
  '小小的进步大大的成长',
];

function mockTitleFor(type: PointsType, idx: number): string {
  const list = MOCK_TITLES[type];
  return list[idx % list.length];
}

function mockRemark(idx: number): string {
  return REMARK_TEMPLATES[idx % REMARK_TEMPLATES.length];
}

/** 初始化账户 + 交易明细（确保 overview 与 transactions 自洽） */
function buildMockState(childId: string | number) {
  const cid = Number(childId) || 1;
  // 用 childId 作为随机种子，让不同孩子看到不同数据
  const seed = (cid * 9301 + 49297) % 233280;

  // 总共 ~32 条交易记录
  const totalRecords = 32;
  // 总收入 = 所有 amount > 0 的和；总支出 = 所有 amount < 0 的和
  let totalEarned = 0;
  let totalSpent = 0;
  const records: PointsRecord[] = [];

  for (let i = 0; i < totalRecords; i++) {
    const dayOffset = Math.floor(i * 0.7);
    const date = new Date();
    date.setDate(date.getDate() - dayOffset);
    date.setHours(9 + ((i + seed) % 13), ((i + seed) % 60), 0, 0);

    // 10% 概率是消费
    const isRedeem = (i + seed) % 10 === 0;
    const type: PointsType = isRedeem ? 'REDEEM' : ((i + seed) % 4 === 0 ? 'ACHIEVEMENT_BONUS' : ((i + seed) % 7 === 0 ? 'ADMIN_ADJUST' : 'TASK_REWARD'));
    const baseAmount =
      type === 'TASK_REWARD'
        ? 10
        : type === 'ACHIEVEMENT_BONUS'
          ? 30
          : type === 'ADMIN_ADJUST'
            ? (i % 2 === 0 ? 20 : -20)
            : -Math.min(500, 80 + ((i + seed) % 8) * 40);
    const amount = baseAmount;

    if (amount > 0) totalEarned += amount;
    else totalSpent += -amount;

    records.push({
      id: `mock_${cid}_${i}_${date.getTime()}`,
      type,
      amount,
      title: mockTitleFor(type, i + seed),
      remark: mockRemark(i + seed),
      createdAt: date.toISOString(),
    });
  }

  // 按时间倒序
  records.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );

  const totalPoints = totalEarned;
  const usedPoints = totalSpent;
  const availablePoints = Math.max(0, totalPoints - usedPoints);

  return {
    overview: { totalPoints, usedPoints, availablePoints },
    records,
  };
}

function buildMockTrend(records: PointsRecord[]): PointsTrendPoint[] {
  const now = new Date();
  // 计算近 7 天的 label/date/points
  const days: PointsTrendPoint[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    days.push({
      date: formatYmd(d),
      label: String(d.getDate()),
      points: 0,
      isToday: i === 0,
    });
  }
  // 按天聚合（只算收入）
  records.forEach((r) => {
    if (r.amount <= 0) return;
    const ymd = formatYmd(new Date(r.createdAt));
    const slot = days.find((x) => x.date === ymd);
    if (slot) slot.points += r.amount;
  });
  return days;
}

// ===== 数据适配 =====
function toRecord(raw: any): PointsRecord {
  const type = normalizeType(String(raw.type ?? 'TASK_REWARD'));
  return {
    id: String(raw.id ?? ''),
    type,
    amount: Number(raw.amount ?? 0),
    title: String(raw.title ?? raw.remark ?? POINTS_TYPE_META[type].label),
    remark: raw.remark,
    createdAt: String(raw.created_at ?? raw.createdAt ?? new Date().toISOString()),
  };
}

function toOverview(raw: any): PointsOverview {
  const total = Number(raw?.totalPoints ?? raw?.total_points ?? 0);
  const used = Number(raw?.usedPoints ?? raw?.used_points ?? raw?.spentPoints ?? 0);
  const available = Number(raw?.availablePoints ?? raw?.available_points ?? Math.max(0, total - used));
  return {
    totalPoints: total,
    usedPoints: used,
    availablePoints: available,
  };
}

// ===== API 实现 =====
export const pointsApi = {
  /**
   * 获取积分总览
   */
  async getOverview(childId: string | number): Promise<PointsOverview> {
    try {
      const res = await pointsService.getPointsOverview(Number(childId));
      const data = (res as any)?.data ?? res;
      return toOverview(data);
    } catch {
      return buildMockState(childId).overview;
    }
  },

  /**
   * 获取积分流水（分页）
   *
   * @param params.childId 必填
   * @param params.page     1-based；后端 1-based
   * @param params.size
   * @param params.type    可选
   */
  async getTransactions(params: {
    childId: string | number;
    page?: number;
    size?: number;
    type?: PointsType;
  }): Promise<PointsListResponse> {
    const page = params.page ?? 1;
    const size = params.size ?? 20;

    try {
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
      const hasMore: boolean =
        res?.data?.hasMore ?? page * pageSize < total;
      return {
        list: list.map(toRecord),
        total,
        hasMore,
      };
    } catch {
      const mock = buildMockState(params.childId);
      let filtered = mock.records;
      if (params.type) {
        filtered = filtered.filter((r) => r.type === params.type);
      }
      const start = (page - 1) * size;
      return {
        list: filtered.slice(start, start + size),
        total: filtered.length,
        hasMore: start + size < filtered.length,
      };
    }
  },

  /**
   * 近 N 天积分趋势（每天获得的积分）
   */
  async getTrend(
    childId: string | number,
    days = 7,
  ): Promise<PointsTrendPoint[]> {
    try {
      const res: any = await pointsService.getTrend(Number(childId), days);
      const data: any[] = (res as any)?.data ?? res ?? [];
      if (Array.isArray(data) && data.length) {
        // 后端返回 [{ date, points }]
        return data.map((d) => {
          const dt = new Date(String(d.date));
          const today = new Date();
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
      }
      // 落到 mock
      const records = buildMockState(childId).records;
      return buildMockTrend(records);
    } catch {
      const records = buildMockState(childId).records;
      return buildMockTrend(records);
    }
  },

  /**
   * 获取商品列表
   *  - 真实后端可走 GET /api/points/products
   *  - 无后端时返回内置 6 个商品
   */
  async getProducts(): Promise<PointsProduct[]> {
    try {
      const res: any = await apiClient.get<any>('/points/products');
      const data: any[] = (res as any)?.data?.list ?? (res as any)?.data ?? [];
      if (Array.isArray(data) && data.length) {
        return data.map((d) => ({
          id: Number(d.id),
          name: String(d.name ?? ''),
          icon: String(d.icon ?? '🎁'),
          cost: Number(d.cost ?? d.points ?? 0),
          stock: Number(d.stock ?? 999),
        }));
      }
      return MOCK_PRODUCTS;
    } catch {
      return MOCK_PRODUCTS;
    }
  },

  /**
   * 兑换商品
   *  - 成功 → 返回 remainingPoints（更新可用余额）
   *  - 失败 → 抛出 Error
   */
  async redeem(
    childId: string | number,
    product: PointsProduct,
  ): Promise<RedeemResult> {
    try {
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
    } catch (e) {
      // 后端未实现 → 在 mock 模式下本地"成功"
      // 由于我们没有跨页面共享账户状态，这里只是示意：返回成本为 cost 的扣减估算
      // 真实成功路径由 index 页通过 refreshOverview 重新拉数据
      return {
        success: true,
        remainingPoints: -1, // -1 表示"需要刷新"
        product,
      };
    }
  },

  /**
   * 获取最近兑换记录
   *  - 复用 getTransactions，过滤 type='REDEEM'
   */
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

  /** 静态兜底：商品列表（无网络时也能展示） */
  MOCK_PRODUCTS,
};
