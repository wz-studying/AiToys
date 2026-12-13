
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useChildStore } from '@/store';
import { toast } from '@/store/useToastStore';
import { SkeletonList } from '@/components/common/skeleton';
import { ScenarioEmpty } from '@/components/common/scenarioEmpty';
import { usePointsStyles } from '../../features/points/styles';
import { useSemanticColors } from '@/styles/useThemedStyles';
import { pointsApi, type PointsProduct, type PointsRecord, PRODUCT_CATEGORIES } from '../../features/points/api';
import type { ProductCategory } from '../../features/points/api';
import { usePointsOverview } from '../../features/points/hooks/usePointsOverview';
import { ProductCard } from '../../features/points/components/productCard';
import { RedeemConfirmModal } from '../../features/points/components/redeemConfirmModal';
import { formatTimeShort } from '../../features/points/utils';

export default function RedeemScreen() {
  const styles = usePointsStyles();
  const c = useSemanticColors();
  const router = useRouter();
  const { currentChild } = useChildStore();
  const childId = currentChild?.id ?? null;

  const { overview, refresh: refreshOverview } = usePointsOverview(childId);

  const [products, setProducts] = useState<PointsProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeCategory, setActiveCategory] = useState<ProductCategory>('all');

  const [confirmProduct, setConfirmProduct] = useState<PointsProduct | null>(
    null,
  );
  const [redeeming, setRedeeming] = useState(false);

  const [history, setHistory] = useState<PointsRecord[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const available = overview?.availablePoints ?? 0;

  // 筛选后的商品
  const filteredProducts = useMemo(() => {
    if (activeCategory === 'all') return products;
    return products.filter(p => p.category === activeCategory);
  }, [products, activeCategory]);

  // 计算积分缺口
  const pointsGap = useMemo(() => {
    const minCost = products.length > 0 ? Math.min(...products.map(p => p.cost)) : 0;
    return Math.max(0, minCost - available);
  }, [products, available]);

  // ===== 商品加载 =====
  const loadProducts = useCallback(async () => {
    try {
      const list = await pointsApi.getProducts();
      setProducts(list);
    } catch {
      setProducts([]);
    }
  }, []);

  // ===== 兑换历史 =====
  const loadHistory = useCallback(async () => {
    if (!childId) {
      setHistory([]);
      return;
    }
    setHistoryLoading(true);
    try {
      const list = await pointsApi.getRedeemHistory(childId, 5);
      setHistory(list);
    } catch {
      setHistory([]);
    } finally {
      setHistoryLoading(false);
    }
  }, [childId]);

  // ===== 下拉刷新整体 =====
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([
      refreshOverview(),
      loadProducts(),
      loadHistory(),
    ]);
    setRefreshing(false);
  }, [refreshOverview, loadProducts, loadHistory]);

  // 首次加载
  useEffect(() => {
    let mounted = true;
    setLoading(true);
    Promise.all([loadProducts(), loadHistory()])
      .catch(() => {
        /* ignore */
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [loadProducts, loadHistory]);

  const handlePressProduct = useCallback(
    (p: PointsProduct) => {
      if (available < p.cost) {
        toast.warning('积分不足', `再攒 ${p.cost - available} 分就能兑换啦`);
        return;
      }
      setConfirmProduct(p);
    },
    [available],
  );

  const handleConfirmRedeem = useCallback(async () => {
    if (!confirmProduct || !childId) return;
    setRedeeming(true);
    try {
      const res = await pointsApi.redeem(childId, confirmProduct);
      if (res.success) {
        toast.success('🎉 兑换成功！', `已兑换 ${confirmProduct.name}`);
        // 关闭弹窗 + 刷新数据
        setConfirmProduct(null);
        await Promise.all([refreshOverview(), loadHistory()]);
      } else {
        toast.error('兑换失败', '请稍后再试');
      }
    } catch {
      toast.error('兑换失败', '网络异常，请稍后再试');
    } finally {
      setRedeeming(false);
    }
  }, [confirmProduct, childId, refreshOverview, loadHistory]);

  const handleCancelRedeem = useCallback(() => {
    if (redeeming) return;
    setConfirmProduct(null);
  }, [redeeming]);

  // 历史记录排序（时间倒序）
  const sortedHistory = useMemo(
    () =>
      history
        .slice()
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        ),
    [history],
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* 顶部导航 */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backBtn}
          hitSlop={{ top: 8, left: 8, right: 8, bottom: 8 }}
        >
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>积分商城</Text>
        <Text
          style={styles.headerRight}
          numberOfLines={1}
          ellipsizeMode="tail"
        >
          余额：{available} 分
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: 24 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* 积分不足引导 */}
        {available < 80 && products.length > 0 && (
          <View style={styles.guideBanner}>
            <Text style={styles.guideBannerEmoji}>💪</Text>
            <Text style={styles.guideBannerText}>
              再攒 {pointsGap} 分就能兑换「贴纸包」啦！
            </Text>
            <TouchableOpacity
              onPress={() => router.push('/habit')}
              activeOpacity={0.7}
            >
              <Text style={styles.guideBannerLink}>去打卡赚积分 ›</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* 分类筛选 */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ marginBottom: 12 }}
          contentContainerStyle={{ paddingHorizontal: 16 }}
        >
          {Object.entries(PRODUCT_CATEGORIES).map(([key, cfg]) => {
            const isActive = activeCategory === key;
            return (
              <TouchableOpacity
                key={key}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  backgroundColor: isActive ? c.brand : c.cardAlt,
                  borderRadius: 16,
                  marginRight: 8,
                }}
                onPress={() => setActiveCategory(key as ProductCategory)}
              >
                <Text style={{ fontSize: 14, marginRight: 4 }}>{cfg.icon}</Text>
                <Text style={{
                  fontSize: 13,
                  color: isActive ? c.textInverse : c.textSecondary,
                  fontWeight: isActive ? '600' : '400',
                }}>
                  {cfg.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* 商品网格 */}
        {loading && products.length === 0 ? (
          <View style={{ padding: 16 }}>
            <SkeletonList rows={4} rowHeight={180} />
          </View>
        ) : filteredProducts.length === 0 ? (
          <ScenarioEmpty
            icon="🎁"
            title="该分类暂无商品"
            description="试试切换到其他分类看看"
          />
        ) : (
          <View style={styles.productGrid}>
            {filteredProducts.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                available={available}
                onPress={() => handlePressProduct(p)}
              />
            ))}
          </View>
        )}

        {/* 兑换记录 */}
        <View style={styles.redeemHistory}>
          <Text style={styles.redeemHistoryTitle}>最近兑换记录</Text>
          {historyLoading && sortedHistory.length === 0 ? (
            <SkeletonList rows={3} rowHeight={36} />
          ) : sortedHistory.length === 0 ? (
            <Text
              style={{
                fontSize: 13,
                color: c.textTertiary,
                paddingVertical: 8,
              }}
            >
              还没有兑换记录
            </Text>
          ) : (
            sortedHistory.map((r, idx) => (
              <View
                key={r.id}
                style={[
                  styles.redeemRow,
                  idx === sortedHistory.length - 1 &&
                    styles.redeemRowLast,
                ]}
              >
                <View style={styles.redeemRowLeft}>
                  <Text style={styles.redeemRowTitle} numberOfLines={1}>
                    {r.title || '兑换'}
                  </Text>
                  <Text style={styles.redeemRowTime}>
                    {formatTimeShort(r.createdAt)}
                  </Text>
                </View>
                <Text style={styles.redeemRowCost}>
                  -{Math.abs(r.amount)} 分
                </Text>
              </View>
            ))
          )}
        </View>
      </ScrollView>

      {/* 兑换确认弹窗 */}
      <RedeemConfirmModal
        visible={!!confirmProduct}
        product={confirmProduct}
        loading={redeeming}
        onConfirm={handleConfirmRedeem}
        onCancel={handleCancelRedeem}
      />
    </SafeAreaView>
  );
}
