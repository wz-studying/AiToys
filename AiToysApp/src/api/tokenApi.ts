/**
 * Token 充值 API（前端 Mock）
 *
 * 后端数据库暂时没有 token 表 / 用户钱包表，
 * 此模块在本地维护一份"账户状态"，保证完整的前端流程跑通。
 *
 * 数据来源：
 *  - 内存 + AsyncStorage 双写（避免每次冷启动都从 0 开始）
 *  - key: aitoys.token.wallet
 *
 * 后续接入真实后端时：
 *  1. 实现 GET /api/v1/token/balance → 改造 fetchBalance
 *  2. 实现 POST /api/v1/token/recharge → 改造 createOrder
 *  3. 实现 POST /api/v1/token/orders/:id/confirm → 改造 confirmOrder
 *  4. 删除 mock 数据初始化与 AsyncStorage 写入
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiClient } from './clientApi';

const STORAGE_KEY = 'aitoys.token.wallet';

// ===== 类型 =====
export interface TokenWallet {
  userId: number;
  balance: number;          // 当前剩余 token
  totalRecharged: number;   // 累计充值
  totalSpent: number;       // 累计消耗
  updatedAt: string;
}

export interface RechargePackage {
  id: string;
  tokens: number;           // 获得 token 数
  bonus: number;            // 额外赠送
  priceCents: number;       // 人民币（分）
  tag?: string;             // 角标（如"推荐"、"加赠 20%"）
}

export type RechargeStatus = 'pending' | 'paid' | 'failed' | 'cancelled';

export interface RechargeOrder {
  id: string;
  userId: number;
  packageId: string;
  tokens: number;           // 实际到账 token（含 bonus）
  amountCents: number;
  status: RechargeStatus;
  createdAt: string;
  paidAt?: string;
}

// ===== 默认套餐 =====
export const RECHARGE_PACKAGES: RechargePackage[] = [
  { id: 'pkg_min', tokens: 100, bonus: 0, priceCents: 600, tag: '体验装' },
  { id: 'pkg_basic', tokens: 500, bonus: 50, priceCents: 2900, tag: '加赠 10%' },
  { id: 'pkg_pro', tokens: 1000, bonus: 150, priceCents: 5800, tag: '推荐' },
  { id: 'pkg_max', tokens: 3000, bonus: 600, priceCents: 16800, tag: '加赠 20%' },
];

// ===== 内部工具 =====
function formatPrice(cents: number): string {
  return `¥${(cents / 100).toFixed(2)}`;
}

function makeOrderId(): string {
  // 形如：RCG-20260724-AB12CD
  const d = new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `RCG-${ymd}-${rand}`;
}

async function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ===== 内存镜像（避免每次都读 AsyncStorage） =====
let memWallet: TokenWallet | null = null;
let memOrders: RechargeOrder[] = [];

async function loadFromStorage(): Promise<void> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as {
      wallet: TokenWallet;
      orders: RechargeOrder[];
    };
    memWallet = parsed.wallet;
    memOrders = parsed.orders || [];
  } catch {
    // 静默失败，使用内存默认值
  }
}

async function persistToStorage(): Promise<void> {
  try {
    if (!memWallet) return;
    await AsyncStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ wallet: memWallet, orders: memOrders }),
    );
  } catch {
    // 静默
  }
}

function ensureWallet(userId: number): TokenWallet {
  if (!memWallet || memWallet.userId !== userId) {
    memWallet = {
      userId,
      balance: 0,
      totalRecharged: 0,
      totalSpent: 0,
      updatedAt: new Date().toISOString(),
    };
    memOrders = [];
  }
  return memWallet;
}

// ===== 对外 API =====
export const tokenApi = {
  /** 暴露给 UI 使用的格式化工具 */
  formatPrice,

  /** 获取套餐列表（静态即可） */
  listPackages: async (): Promise<RechargePackage[]> => {
    return RECHARGE_PACKAGES;
  },

  /**
   * 获取当前 token 余额
   * @param userId
   * @param attemptRemote 是否尝试远端（默认 true，未来切到真实后端时使用）
   */
  fetchBalance: async (
    userId: number,
    attemptRemote = true,
  ): Promise<TokenWallet> => {
    if (attemptRemote) {
      try {
        const res = await apiClient.get<TokenWallet>(
          `/token/balance`,
          { userId },
        );
        if (res) {
          memWallet = res;
          return res;
        }
      } catch {
        // 远端未实现 → 走 mock
      }
    }
    await loadFromStorage();
    return ensureWallet(userId);
  },

  /**
   * 创建充值订单
   * - 真实后端场景：返回订单信息 + 支付二维码 / 收银台 URL
   * - Mock 场景：直接返回 pending 订单
   */
  createOrder: async (
    userId: number,
    packageId: string,
    attemptRemote = true,
  ): Promise<RechargeOrder> => {
    const pkg = RECHARGE_PACKAGES.find((p) => p.id === packageId);
    if (!pkg) {
      throw new Error('充值套餐不存在');
    }

    if (attemptRemote) {
      try {
        const res = await apiClient.post<RechargeOrder>(`/token/orders`, {
          userId,
          packageId,
        });
        if (res) {
          memOrders.unshift(res);
          await persistToStorage();
          return res;
        }
      } catch {
        // 远端未实现 → 走 mock
      }
    }

    await loadFromStorage();
    ensureWallet(userId);
    const order: RechargeOrder = {
      id: makeOrderId(),
      userId,
      packageId,
      tokens: pkg.tokens + pkg.bonus,
      amountCents: pkg.priceCents,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    memOrders.unshift(order);
    await persistToStorage();
    return order;
  },

  /**
   * 模拟支付确认（Mock 流程）
   * - 真实场景：支付回调成功后调此接口
   * - 这里：为了让前端能完整演示"下单 → 支付 → 到账"流程，
   *   提供 confirmOrder 用于"立即支付"按钮
   * - 模拟 1.2s 的"支付中"等待
   */
  confirmOrder: async (
    orderId: string,
    attemptRemote = true,
  ): Promise<RechargeOrder> => {
    if (attemptRemote) {
      try {
        const res = await apiClient.post<RechargeOrder>(
          `/token/orders/${orderId}/confirm`,
        );
        if (res) {
          // 更新本地内存镜像
          const idx = memOrders.findIndex((o) => o.id === orderId);
          if (idx >= 0) memOrders[idx] = res;
          if (res.status === 'paid' && memWallet) {
            memWallet.balance += res.tokens;
            memWallet.totalRecharged += res.tokens;
            memWallet.updatedAt = new Date().toISOString();
          }
          await persistToStorage();
          return res;
        }
      } catch {
        // 远端未实现 → 走 mock
      }
    }

    await sleep(1200); // 模拟支付耗时
    await loadFromStorage();
    const idx = memOrders.findIndex((o) => o.id === orderId);
    if (idx < 0) throw new Error('订单不存在');
    const order = memOrders[idx];
    if (order.status === 'paid') return order;
    order.status = 'paid';
    order.paidAt = new Date().toISOString();
    if (memWallet) {
      memWallet.balance += order.tokens;
      memWallet.totalRecharged += order.tokens;
      memWallet.updatedAt = new Date().toISOString();
    }
    memOrders[idx] = order;
    await persistToStorage();
    return order;
  },

  /** 获取历史订单（最近 N 条） */
  listOrders: async (
    limit = 20,
  ): Promise<RechargeOrder[]> => {
    await loadFromStorage();
    return memOrders.slice(0, limit);
  },

  /**
   * 消耗 token（消费 AI 对话 / 报告生成等场景调用）
   * 返回扣减后的余额；余额不足时抛出 Error
   */
  spend: async (
    userId: number,
    tokens: number,
    reason: string,
  ): Promise<TokenWallet> => {
    if (tokens <= 0) throw new Error('扣减数量必须为正');
    await loadFromStorage();
    const wallet = ensureWallet(userId);
    if (wallet.balance < tokens) {
      throw new Error('Token 余额不足，请先充值');
    }
    wallet.balance -= tokens;
    wallet.totalSpent += tokens;
    wallet.updatedAt = new Date().toISOString();
    await persistToStorage();
    // reason 留作日志/订单扩展，目前 mock 流程不入库
    void reason;
    return wallet;
  },

  /** 调试用：清空本地数据 */
  __resetMock: async () => {
    memWallet = null;
    memOrders = [];
    try {
      await AsyncStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  },
};
