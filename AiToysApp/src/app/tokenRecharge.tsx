/**
 * Token 充值页（独立全屏页面）
 *
 * 路由: /TokenRecharge
 *
 * 业务说明：
 *  - 复用 tokenApi（前端 Mock），远端实现后仅需打开 attemptRemote
 *  - 数据来源与 ProfileCenter 中已删除的充值功能完全一致
 *  - 不依赖 ProfileCenter 任何代码
 */

import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthStore } from '@/store';
import { toastSuccess, toastError } from '@/utils/toastUtils';
import {
  tokenApi,
  RECHARGE_PACKAGES,
  type RechargePackage,
  type RechargeOrder,
  type TokenWallet,
} from '@/api/tokenApi';

const BG_COLOR = '#FFF7E6';
const CARD_COLOR = '#FFFFFF';
const DIVIDER_COLOR = '#EEEEEE';
const ACCENT_COLOR = '#FF6B35';

export default function TokenRechargePage() {
  const router = useRouter();
  const { user } = useAuthStore();

  // ===== 余额 =====
  const [balance, setBalance] = useState<TokenWallet>({
    userId: user?.id ?? 0,
    balance: 0,
    totalRecharged: 0,
    totalSpent: 0,
    updatedAt: new Date().toISOString(),
  });

  // ===== 套餐 =====
  const recommended =
    RECHARGE_PACKAGES.find((p) => p.tag?.includes('推荐')) ??
    RECHARGE_PACKAGES[2];
  const [selectedPackage, setSelectedPackage] = useState<RechargePackage>(recommended);

  // ===== 支付状态 =====
  const [paying, setPaying] = useState(false);
  const [pendingOrder, setPendingOrder] = useState<RechargeOrder | null>(null);

  // ===== 充值记录 Modal =====
  const [showHistory, setShowHistory] = useState(false);
  const [orders, setOrders] = useState<RechargeOrder[]>([]);

  // ===== 数据加载 =====
  const refreshBalance = useCallback(async () => {
    if (!user?.id) return;
    const wallet = await tokenApi.fetchBalance(user.id);
    setBalance(wallet);
  }, [user?.id]);

  const refreshOrders = useCallback(async () => {
    const list = await tokenApi.listOrders(20);
    setOrders(list);
  }, []);

  useEffect(() => {
    if (user?.id) {
      refreshBalance();
      refreshOrders();
    }
  }, [user?.id, refreshBalance, refreshOrders]);

  // 充值：创建订单 → 模拟支付 → 确认到账
  const handleRecharge = useCallback(async () => {
    if (!user?.id || paying) return;
    setPaying(true);
    try {
      const order = await tokenApi.createOrder(user.id, selectedPackage.id);
      setPendingOrder(order);
      const paid = await tokenApi.confirmOrder(order.id);
      setPendingOrder(null);
      if (paid.status === 'paid') {
        toastSuccess(`充值成功！到账 ${paid.tokens} Token`);
        await refreshBalance();
        await refreshOrders();
      } else {
        toastError('支付未完成，请稍后重试');
      }
    } catch (e) {
      toastError((e as Error).message || '充值失败');
    } finally {
      setPaying(false);
    }
  }, [
    user?.id,
    paying,
    selectedPackage.id,
    refreshBalance,
    refreshOrders,
  ]);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={BG_COLOR} />

      {/* ===== 顶部导航：左返回 + 中标题 + 右充值记录 ===== */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => router.back()}
          hitSlop={10}
        >
          <Text style={styles.backArrow}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>充值 Token</Text>
        <TouchableOpacity
          style={styles.historyBtn}
          onPress={async () => {
            await refreshOrders();
            setShowHistory(true);
          }}
          hitSlop={10}
        >
          <Text style={styles.historyBtnText}>充值记录</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ===== 余额卡片 ===== */}
        <View style={styles.balanceCard}>
          <Text style={styles.balanceLabel}>当前余额</Text>
          <View style={styles.balanceRow}>
            <Text style={styles.balanceValue}>{balance.balance}</Text>
            <Text style={styles.balanceUnit}>Token</Text>
          </View>
          <View style={styles.balanceStats}>
            <View style={styles.balanceStatItem}>
              <Text style={styles.balanceStatValue}>{balance.totalRecharged}</Text>
              <Text style={styles.balanceStatLabel}>累计充值</Text>
            </View>
            <View style={styles.balanceStatDivider} />
            <View style={styles.balanceStatItem}>
              <Text style={styles.balanceStatValue}>{balance.totalSpent}</Text>
              <Text style={styles.balanceStatLabel}>累计消耗</Text>
            </View>
          </View>
          <Text style={styles.balanceHint}>
            Token 用于 AI 对话、月度报告生成等场景，1 Token ≈ 1 次简单对话
          </Text>
        </View>

        {/* ===== 套餐选择 ===== */}
        <Text style={styles.sectionTitle}>选择套餐</Text>
        <View style={styles.packageGrid}>
          {RECHARGE_PACKAGES.map((pkg) => {
            const active = selectedPackage.id === pkg.id;
            return (
              <TouchableOpacity
                key={pkg.id}
                style={[styles.packageCard, active && styles.packageCardActive]}
                onPress={() => !paying && setSelectedPackage(pkg)}
                activeOpacity={0.85}
                disabled={paying}
              >
                {pkg.tag ? (
                  <View
                    style={[
                      styles.packageTag,
                      active && styles.packageTagActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.packageTagText,
                        active && styles.packageTagTextActive,
                      ]}
                    >
                      {pkg.tag}
                    </Text>
                  </View>
                ) : null}
                <Text
                  style={[
                    styles.packageTokens,
                    active && styles.packageTokensActive,
                  ]}
                >
                  {pkg.tokens + pkg.bonus}
                </Text>
                {pkg.bonus > 0 ? (
                  <Text style={styles.packageBonus}>含赠送 {pkg.bonus}</Text>
                ) : (
                  <Text style={styles.packageBonus}> </Text>
                )}
                <Text
                  style={[
                    styles.packagePrice,
                    active && styles.packagePriceActive,
                  ]}
                >
                  {tokenApi.formatPrice(pkg.priceCents)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* 实时支付确认信息 */}
        {pendingOrder ? (
          <View style={styles.pendingOrderBox}>
            <ActivityIndicator size="small" color={ACCENT_COLOR} />
            <Text style={styles.pendingOrderText}>
              订单 {pendingOrder.id} 支付中…
            </Text>
          </View>
        ) : null}

        {/* ===== 支付按钮 ===== */}
        <TouchableOpacity
          style={[styles.payButton, paying && styles.payButtonDisabled]}
          onPress={handleRecharge}
          disabled={paying}
          activeOpacity={0.85}
        >
          <Text style={styles.payButtonText}>
            {paying
              ? '支付中…'
              : `立即支付 ${tokenApi.formatPrice(selectedPackage.priceCents)}`}
          </Text>
        </TouchableOpacity>

        <Text style={styles.terms}>
          Token 为虚拟商品，充值后不支持退款；当前为前端 Mock，不会产生真实扣款
        </Text>
      </ScrollView>

      {/* ===== 充值记录弹窗 ===== */}
      {showHistory ? (
        <View style={styles.historyOverlay}>
          <TouchableOpacity
            style={styles.historyBackdrop}
            activeOpacity={1}
            onPress={() => setShowHistory(false)}
          />
          <View style={styles.historySheet}>
            <View style={styles.historyHandle} />
            <Text style={styles.historyTitle}>充值记录</Text>
            {orders.length === 0 ? (
              <View style={styles.historyEmpty}>
                <Text style={styles.historyEmptyEmoji}>📭</Text>
                <Text style={styles.historyEmptyText}>暂无充值记录</Text>
              </View>
            ) : (
              <ScrollView
                style={styles.historyList}
                showsVerticalScrollIndicator={false}
              >
                {orders.map((o) => {
                  const pkg = RECHARGE_PACKAGES.find(
                    (p) => p.id === o.packageId,
                  );
                  const date = new Date(o.createdAt);
                  const dateStr = `${date.getFullYear()}-${String(
                    date.getMonth() + 1,
                  ).padStart(2, '0')}-${String(date.getDate()).padStart(
                    2,
                    '0',
                  )} ${String(date.getHours()).padStart(2, '0')}:${String(
                    date.getMinutes(),
                  ).padStart(2, '0')}`;
                  const statusText =
                    o.status === 'paid'
                      ? '已支付'
                      : o.status === 'pending'
                        ? '待支付'
                        : o.status === 'failed'
                          ? '失败'
                          : '已取消';
                  return (
                    <View key={o.id} style={styles.historyItem}>
                      <View style={styles.historyItemLeft}>
                        <Text style={styles.historyItemPackage}>
                          {pkg?.tag ? `${pkg.tag}套餐` : '充值套餐'} +{o.tokens} Token
                        </Text>
                        <Text style={styles.historyItemId}>{o.id}</Text>
                        <Text style={styles.historyItemDate}>{dateStr}</Text>
                      </View>
                      <View style={styles.historyItemRight}>
                        <Text style={styles.historyItemAmount}>
                          {tokenApi.formatPrice(o.amountCents)}
                        </Text>
                        <Text
                          style={[
                            styles.historyItemStatus,
                            o.status === 'paid' && styles.historyStatusPaid,
                            o.status === 'pending' &&
                              styles.historyStatusPending,
                            o.status === 'failed' &&
                              styles.historyStatusFailed,
                          ]}
                        >
                          {statusText}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </ScrollView>
            )}
            <TouchableOpacity
              style={styles.historyCloseBtn}
              onPress={() => setShowHistory(false)}
            >
              <Text style={styles.historyCloseText}>关闭</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BG_COLOR,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 40,
  },

  // ===== 顶部导航 =====
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 44,
    paddingHorizontal: 4,
    backgroundColor: BG_COLOR,
  },
  backBtn: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'flex-start',
    paddingLeft: 12,
  },
  backArrow: {
    fontSize: 32,
    color: '#333',
    fontWeight: '300',
    lineHeight: 32,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  historyBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  historyBtnText: {
    fontSize: 14,
    color: ACCENT_COLOR,
    fontWeight: '500',
  },

  // ===== 余额卡片 =====
  balanceCard: {
    backgroundColor: CARD_COLOR,
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  balanceLabel: {
    fontSize: 13,
    color: '#999',
    marginBottom: 6,
  },
  balanceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 16,
  },
  balanceValue: {
    fontSize: 40,
    fontWeight: '700',
    color: ACCENT_COLOR,
  },
  balanceUnit: {
    fontSize: 16,
    color: '#8B5A00',
    marginLeft: 6,
  },
  balanceStats: {
    flexDirection: 'row',
    backgroundColor: '#FFF7E6',
    borderRadius: 10,
    paddingVertical: 12,
    marginBottom: 12,
  },
  balanceStatItem: {
    flex: 1,
    alignItems: 'center',
  },
  balanceStatDivider: {
    width: 1,
    backgroundColor: 'rgba(139, 90, 0, 0.2)',
  },
  balanceStatValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 2,
  },
  balanceStatLabel: {
    fontSize: 11,
    color: '#8B5A00',
  },
  balanceHint: {
    fontSize: 11,
    color: '#999',
    lineHeight: 16,
  },

  // ===== 套餐 =====
  sectionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
    marginLeft: 4,
  },
  packageGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  packageCard: {
    width: '48%',
    backgroundColor: CARD_COLOR,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: 'transparent',
    paddingVertical: 16,
    paddingHorizontal: 10,
    marginBottom: 12,
    alignItems: 'center',
    position: 'relative',
  },
  packageCardActive: {
    backgroundColor: '#FFF1E6',
    borderColor: ACCENT_COLOR,
  },
  packageTag: {
    position: 'absolute',
    top: -8,
    right: 8,
    backgroundColor: '#FF9500',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  packageTagActive: {
    backgroundColor: ACCENT_COLOR,
  },
  packageTagText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '600',
  },
  packageTagTextActive: {
    color: '#fff',
  },
  packageTokens: {
    fontSize: 22,
    fontWeight: '700',
    color: '#333',
    marginBottom: 2,
  },
  packageTokensActive: {
    color: ACCENT_COLOR,
  },
  packageBonus: {
    fontSize: 11,
    color: ACCENT_COLOR,
    marginBottom: 6,
    height: 14,
  },
  packagePrice: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  packagePriceActive: {
    color: ACCENT_COLOR,
    fontWeight: '700',
  },

  // ===== 支付确认 =====
  pendingOrderBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF1E6',
    padding: 10,
    borderRadius: 8,
    marginBottom: 12,
  },
  pendingOrderText: {
    fontSize: 12,
    color: '#8B5A00',
    marginLeft: 8,
  },

  // ===== 支付按钮 =====
  payButton: {
    backgroundColor: ACCENT_COLOR,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  payButtonDisabled: {
    opacity: 0.6,
  },
  payButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  terms: {
    fontSize: 11,
    color: '#999',
    textAlign: 'center',
    marginTop: 12,
    lineHeight: 16,
  },

  // ===== 充值记录弹窗 =====
  historyOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  historyBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  historySheet: {
    backgroundColor: CARD_COLOR,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 16,
    paddingBottom: 32,
    maxHeight: '80%',
  },
  historyHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: DIVIDER_COLOR,
    alignSelf: 'center',
    marginBottom: 12,
  },
  historyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    textAlign: 'center',
    marginBottom: 12,
  },
  historyList: {
    maxHeight: 420,
  },
  historyEmpty: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  historyEmptyEmoji: {
    fontSize: 48,
    marginBottom: 8,
  },
  historyEmptyText: {
    fontSize: 14,
    color: '#999',
  },
  historyItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F5',
  },
  historyItemLeft: {
    flex: 1,
  },
  historyItemPackage: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
    marginBottom: 4,
  },
  historyItemId: {
    fontSize: 11,
    color: '#BBB',
    marginBottom: 2,
  },
  historyItemDate: {
    fontSize: 11,
    color: '#999',
  },
  historyItemRight: {
    alignItems: 'flex-end',
  },
  historyItemAmount: {
    fontSize: 16,
    color: '#333',
    fontWeight: '600',
    marginBottom: 4,
  },
  historyItemStatus: {
    fontSize: 11,
    fontWeight: '500',
  },
  historyStatusPaid: {
    color: '#34C759',
  },
  historyStatusPending: {
    color: '#FF9500',
  },
  historyStatusFailed: {
    color: '#FF3B30',
  },
  historyCloseBtn: {
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
    borderRadius: 8,
    marginTop: 12,
  },
  historyCloseText: {
    color: '#666',
    fontSize: 15,
  },
});
