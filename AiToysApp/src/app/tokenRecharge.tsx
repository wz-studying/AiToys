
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
import { boxShadowOf } from '@/styles/shadow';
import { radius, spacing, fontSize, fontWeight } from '@/styles/designTokens';
import { rechargeAccent } from '@/styles/decorTokens';
import {
  tokenApi,
  type RechargePackage,
  type RechargeOrder,
  type TokenWallet,
} from '@/api/tokenApi';
import { type SemanticColors } from '@/styles/semanticTokens';
import { createThemedStyles, useSemanticColors } from '@/styles/useThemedStyles';


export default function TokenRechargePage() {
  const styles = useStyles();
  const c = useSemanticColors();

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
  const [packages, setPackages] = useState<RechargePackage[]>([]);
  const [selectedPackage, setSelectedPackage] = useState<RechargePackage | null>(null);

  // ===== 支付状态 =====
  const [paying, setPaying] = useState(false);
  const [pendingOrder, setPendingOrder] = useState<RechargeOrder | null>(null);

  // ===== 充值记录 Modal =====
  const [showHistory, setShowHistory] = useState(false);
  const [orders, setOrders] = useState<RechargeOrder[]>([]);

  // ===== 数据加载 =====
  const refreshBalance = useCallback(async () => {
    const wallet = await tokenApi.fetchBalance();
    setBalance(wallet);
  }, []);

  const refreshPackages = useCallback(async () => {
    const list = await tokenApi.listPackages();
    setPackages(list);
    setSelectedPackage((prev) => {
      if (prev) return prev;
      return list.find((p) => p.tag?.includes('推荐')) ?? list[0] ?? null;
    });
  }, []);

  const refreshOrders = useCallback(async () => {
    const list = await tokenApi.listOrders(20);
    setOrders(list);
  }, []);

  useEffect(() => {
    if (!user?.id) return;
    refreshBalance();
    refreshPackages();
    refreshOrders();
  }, [user?.id, refreshBalance, refreshPackages, refreshOrders]);

  // 充值：创建订单 → 支付确认 → 到账
  const handleRecharge = useCallback(async () => {
    if (!user?.id || paying || !selectedPackage) return;
    setPaying(true);
    try {
      const order = await tokenApi.createOrder(selectedPackage.id);
      setPendingOrder(order);
      const paid = await tokenApi.confirmOrder(order.orderNo);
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
    selectedPackage,
    refreshBalance,
    refreshOrders,
  ]);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={c.tints.orange} />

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
          {packages.map((pkg) => {
            const active = selectedPackage?.id === pkg.id;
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
            <ActivityIndicator size="small" color={rechargeAccent} />
            <Text style={styles.pendingOrderText}>
              订单 {pendingOrder.orderNo} 支付中…
            </Text>
          </View>
        ) : null}

        {/* ===== 支付按钮 ===== */}
        <TouchableOpacity
          style={[styles.payButton, (paying || !selectedPackage) && styles.payButtonDisabled]}
          onPress={handleRecharge}
          disabled={paying || !selectedPackage}
          activeOpacity={0.85}
        >
          <Text style={styles.payButtonText}>
            {paying
              ? '支付中…'
              : selectedPackage
                ? `立即支付 ${tokenApi.formatPrice(selectedPackage.priceCents)}`
                : '暂无可选套餐'}
          </Text>
        </TouchableOpacity>

        <Text style={styles.terms}>
          Token 为虚拟商品，充值后不支持退款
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
                  const pkg = packages.find(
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
                    <View key={o.orderNo} style={styles.historyItem}>
                      <View style={styles.historyItemLeft}>
                        <Text style={styles.historyItemPackage}>
                          {pkg?.tag ? `${pkg.tag}套餐` : '充值套餐'} +{o.tokens} Token
                        </Text>
                        <Text style={styles.historyItemId}>{o.orderNo}</Text>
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

const makeStyles = (c: SemanticColors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: c.tints.orange,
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
    backgroundColor: c.tints.orange,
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
    color: c.textPrimary,
    fontWeight: '300',
    lineHeight: 32,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: c.textPrimary,
  },
  historyBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  historyBtnText: {
    fontSize: 14,
    color: rechargeAccent,
    fontWeight: '500',
  },

  // ===== 余额卡片 =====
  balanceCard: {
    backgroundColor: c.card,
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    boxShadow: boxShadowOf({ y: 2, blur: 8, color: c.textPrimary, opacity: 0.04 }),
    elevation: 2,
  },
  balanceLabel: {
    fontSize: 13,
    color: c.textTertiary,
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
    color: rechargeAccent,
  },
  balanceUnit: {
    fontSize: 16,
    color: c.brandText,
    marginLeft: 6,
  },
  balanceStats: {
    flexDirection: 'row',
    backgroundColor: c.tints.orange,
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
    backgroundColor: c.warmBorder,
  },
  balanceStatValue: {
    fontSize: 16,
    fontWeight: '600',
    color: c.textPrimary,
    marginBottom: 2,
  },
  balanceStatLabel: {
    fontSize: 11,
    color: c.brandText,
  },
  balanceHint: {
    fontSize: 11,
    color: c.textTertiary,
    lineHeight: 16,
  },

  // ===== 套餐 =====
  sectionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: c.textPrimary,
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
    backgroundColor: c.card,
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
    backgroundColor: c.tints.orange,
    borderColor: rechargeAccent,
  },
  packageTag: {
    position: 'absolute',
    top: -8,
    right: 8,
    backgroundColor: c.warning,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  packageTagActive: {
    backgroundColor: rechargeAccent,
  },
  packageTagText: {
    color: c.textInverse,
    fontSize: 10,
    fontWeight: '600',
  },
  packageTagTextActive: {
    color: c.textInverse,
  },
  packageTokens: {
    fontSize: 22,
    fontWeight: '700',
    color: c.textPrimary,
    marginBottom: 2,
  },
  packageTokensActive: {
    color: rechargeAccent,
  },
  packageBonus: {
    fontSize: 11,
    color: rechargeAccent,
    marginBottom: 6,
    height: 14,
  },
  packagePrice: {
    fontSize: 14,
    color: c.textSecondary,
    fontWeight: '500',
  },
  packagePriceActive: {
    color: rechargeAccent,
    fontWeight: '700',
  },

  // ===== 支付确认 =====
  pendingOrderBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.tints.orange,
    padding: 10,
    borderRadius: 8,
    marginBottom: 12,
  },
  pendingOrderText: {
    fontSize: 12,
    color: c.brandText,
    marginLeft: 8,
  },

  // ===== 支付按钮 =====
  payButton: {
    backgroundColor: rechargeAccent,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  payButtonDisabled: {
    opacity: 0.6,
  },
  payButtonText: {
    color: c.textInverse,
    fontSize: 16,
    fontWeight: '600',
  },
  terms: {
    fontSize: 11,
    color: c.textTertiary,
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
    backgroundColor: c.overlay,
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
    backgroundColor: c.card,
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
    backgroundColor: c.segmentBg,
    alignSelf: 'center',
    marginBottom: 12,
  },
  historyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: c.textPrimary,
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
    color: c.textTertiary,
  },
  historyItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: c.divider,
  },
  historyItemLeft: {
    flex: 1,
  },
  historyItemPackage: {
    fontSize: 14,
    color: c.textPrimary,
    fontWeight: '500',
    marginBottom: 4,
  },
  historyItemId: {
    fontSize: 11,
    color: c.textTertiary,
    marginBottom: 2,
  },
  historyItemDate: {
    fontSize: 11,
    color: c.textTertiary,
  },
  historyItemRight: {
    alignItems: 'flex-end',
  },
  historyItemAmount: {
    fontSize: 16,
    color: c.textPrimary,
    fontWeight: '600',
    marginBottom: 4,
  },
  historyItemStatus: {
    fontSize: 11,
    fontWeight: '500',
  },
  historyStatusPaid: {
    color: c.success,
  },
  historyStatusPending: {
    color: c.warning,
  },
  historyStatusFailed: {
    color: c.danger,
  },
  historyCloseBtn: {
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: c.cardAlt,
    borderRadius: 8,
    marginTop: 12,
  },
  historyCloseText: {
    color: c.textSecondary,
    fontSize: 15,
  },
});

const useStyles = createThemedStyles(makeStyles);
