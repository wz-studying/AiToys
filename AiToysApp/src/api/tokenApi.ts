
import { apiClient } from './clientApi';

// ===== 类型 =====
/** 钱包余额（GET /token/balance） */
export interface TokenWallet {
  userId: number;
  /** 当前剩余 token */
  balance: number;
  /** 累计充值 */
  totalRecharged: number;
  /** 累计消耗 */
  totalSpent: number;
  updatedAt: string;
}

/** 充值套餐（GET /token/packages），价格由服务端决定 */
export interface RechargePackage {
  id: string;
  tokens: number;
  bonus: number;
  priceCents: number;
  tag?: string;
}

export type RechargeStatus = 'pending' | 'paid' | 'failed' | 'cancelled';

/** 充值订单（POST /token/orders） */
export interface RechargeOrder {
  orderNo: string;
  userId: number;
  packageId: string;
  tokens: number;
  amountCents: number;
  status: RechargeStatus;
  paidAt?: string;
  createdAt: string;
}

interface PackagesResponse {
  list: RechargePackage[];
}

interface OrdersResponse {
  list: RechargeOrder[];
}

// ===== 内部工具 =====
function formatPrice(cents: number): string {
  return `¥${(cents / 100).toFixed(2)}`;
}

// ===== 对外 API =====
export const tokenApi = {
  /** 暴露给 UI 使用的格式化工具 */
  formatPrice,

  /** 获取套餐列表 */
  listPackages: async (): Promise<RechargePackage[]> => {
    const res = await apiClient.get<PackagesResponse>('/token/packages');
    return res.list;
  },

  /** 获取钱包余额 */
  fetchBalance: async (): Promise<TokenWallet> => {
    return apiClient.get<TokenWallet>('/token/balance');
  },

  /** 创建充值订单 */
  createOrder: async (packageId: string): Promise<RechargeOrder> => {
    return apiClient.post<RechargeOrder>('/token/orders', { packageId });
  },

  /** 支付确认，重复调用幂等 */
  confirmOrder: async (orderNo: string): Promise<RechargeOrder> => {
    return apiClient.post<RechargeOrder>(`/token/orders/${orderNo}/confirm`);
  },

  /** 获取历史订单（最近 N 条） */
  listOrders: async (limit = 20): Promise<RechargeOrder[]> => {
    const res = await apiClient.get<OrdersResponse>('/token/orders', { limit });
    return res.list;
  },

  /** 消耗 token（消费 AI 对话 / 报告生成等场景调用） */
  spend: async (tokens: number, reason: string): Promise<TokenWallet> => {
    return apiClient.post<TokenWallet>('/token/spend', { tokens, reason });
  },
};
