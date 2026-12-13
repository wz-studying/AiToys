
import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  RefreshControl,
  TouchableOpacity,
  SafeAreaView,
  Modal,
  Pressable,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useChildStore } from '@/store';
import { Button, PageHeader } from '@/components/common';
import { ScenarioEmpty } from '@/components/common/scenarioEmpty';
import { SkeletonList } from '@/components/common/skeleton';
import { usePointsStyles } from '../../features/points/styles';
import { usePointsOverview } from '../../features/points/hooks/usePointsOverview';
import { usePointsTrend } from '../../features/points/hooks/usePointsTrend';
import { usePointsTransactions } from '../../features/points/hooks/usePointsTransactions';
import { OverviewCard } from '../../features/points/components/overviewCard';
import { TrendChart } from '../../features/points/components/trendChart';
import { FilterBar } from '../../features/points/components/filterBar';
import { RecordItem } from '../../features/points/components/recordItem';
import { PAGE_TITLE } from '@/constants/messages';
import type { PointsRecord } from '../../features/points/api';

import { useSemanticColors } from '@/styles/useThemedStyles';

// ===== 顶部小标题 =====
function SectionHeader({ title }: { title: string }) {
  const styles = usePointsStyles();
  return <Text style={styles.cardTitle}>{title}</Text>;
}

export default function PointsScreen() {
  const styles = usePointsStyles();
  const c = useSemanticColors();
  const router = useRouter();
  const { currentChild } = useChildStore();
  const childId = currentChild?.id ?? null;

  const { overview } = usePointsOverview(childId);
  const { trend, loading: trendLoading, refresh: refreshTrend } =
    usePointsTrend(childId, 7);

  const {
    list,
    loading,
    loadingMore,
    refreshing,
    error,
    filter,
    setFilter,
    loadMore,
    refresh: refreshTx,
  } = usePointsTransactions(childId);

  const [rulesVisible, setRulesVisible] = useState(false);

  // 下拉刷新整体
  const onRefresh = useCallback(async () => {
    await Promise.all([refreshTrend(), refreshTx()]);
  }, [refreshTrend, refreshTx]);

  // 首屏 + 整体错误时全屏空态
  const showFullEmpty =
    !loading && !error && list.length === 0 && filter === 'all';

  const renderItem = useCallback(
    ({ item, index }: { item: PointsRecord; index: number }) => (
      <RecordItem record={item} isLast={index === list.length - 1} />
    ),
    [list.length],
  );

  // ===== 加载骨架 =====
  if (loading && list.length === 0 && !overview) {
    return (
      <SafeAreaView style={styles.container}>
        <PageHeader
          title={PAGE_TITLE.Points ?? '我的积分'}
          onBack={() => router.back()}
        />
        <View style={{ padding: 16 }}>
          <SkeletonList rows={6} rowHeight={64} />
        </View>
      </SafeAreaView>
    );
  }

  const availablePoints = overview?.availablePoints ?? 0;
  const totalPoints = overview?.totalPoints ?? 0;
  const usedPoints = overview?.usedPoints ?? 0;

  return (
    <SafeAreaView style={styles.container}>
      <PageHeader
        title={PAGE_TITLE.Points ?? '我的积分'}
        onBack={() => router.back()}
        rightSlot={
          <Text style={{ ...styles.headerRight, color: c.textInverse }}>
            ⭐ {availablePoints} 可用
          </Text>
        }
      />
      <FlatList
        data={list}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={[
          styles.listPadding,
          list.length === 0 && { flexGrow: 1 },
        ]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        onEndReachedThreshold={0.4}
        onEndReached={loadMore}
        ListHeaderComponent={
          <View>
            {/* 顶部积分-习惯关联引导（积分 = 0 时强提示） */}
            <View style={styles.guideBanner}>
              <Text style={styles.guideBannerEmoji}>🎯</Text>
              <Text style={styles.guideBannerText}>
                {totalPoints === 0
                  ? '🌟 完成今日习惯，获得第一笔积分'
                  : '完成习惯就能赚积分哦！'}
              </Text>
              {totalPoints === 0 && (
                <TouchableOpacity
                  onPress={() => router.push('/habit')}
                  activeOpacity={0.7}
                >
                  <Text style={styles.guideBannerLink}>去打卡 ›</Text>
                </TouchableOpacity>
              )}
            </View>

            {/* 总览大卡 */}
            <OverviewCard
              totalPoints={totalPoints}
              usedPoints={usedPoints}
              availablePoints={availablePoints}
            />

            {/* 可兑换 = 0 时激励卡 */}
            {availablePoints === 0 && totalPoints > 0 && (
              <View style={styles.redeemTipCard}>
                <Text style={styles.redeemTipEmoji}>🎁</Text>
                <Text style={styles.redeemTipText}>
                  坚持打卡，解锁更多奖励
                </Text>
              </View>
            )}

            {/* 趋势图 */}
            <View style={styles.card}>
              <SectionHeader title="近 7 天积分趋势" />
              {trendLoading && trend.length === 0 ? (
                <View style={{ height: 140 }}>
                  <SkeletonList rows={1} rowHeight={120} />
                </View>
              ) : (
                <TrendChart data={trend} />
              )}
            </View>

            {/* 筛选条 */}
            <View style={styles.card}>
              <View style={styles.cardHeaderRow}>
                <Text style={styles.cardTitle}>积分明细</Text>
                <FilterBar value={filter} onChange={setFilter} />
              </View>
            </View>
          </View>
        }
        ListEmptyComponent={
          showFullEmpty ? (
            <ScenarioEmpty
              icon="📝"
              title="还没有积分记录"
              description="完成打卡任务、解锁勋章，让积分涨起来吧！"
            />
          ) : !loading && list.length === 0 ? (
            <View style={{ padding: 32, alignItems: 'center' }}>
              <Text style={{ fontSize: 36, marginBottom: 8 }}>🔍</Text>
              <Text style={{ color: c.textSecondary, fontSize: 14 }}>
                当前筛选下没有数据
              </Text>
            </View>
          ) : null
        }
        ListFooterComponent={
          <View>
            {loadingMore ? (
              <Text
                style={{
                  textAlign: 'center',
                  padding: 16,
                  color: c.textSecondary,
                  fontSize: 13,
                }}
              >
                加载更多...
              </Text>
            ) : null}

            {/* 底部：商城入口 + 规则入口（点击弹出 Modal） */}
            <View style={styles.bottomBar}>
              <Button
                title="🎁 积分商城"
                variant="brand"
                size="lg"
                block
                onPress={() => router.push('/points/redeem')}
              />
              <TouchableOpacity
                style={styles.redeemRuleBtn}
                onPress={() => setRulesVisible(true)}
                activeOpacity={0.7}
              >
                <Text style={styles.redeemRuleBtnText}>
                  📖 积分获取规则
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        }
      />

      {/* 积分规则说明 Modal */}
      <Modal
        visible={rulesVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setRulesVisible(false)}
      >
        <Pressable
          style={styles.rulesModalMask}
          onPress={() => setRulesVisible(false)}
        >
          <Pressable
            style={styles.rulesModalCard}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.rulesModalHeader}>
              <Text style={styles.rulesModalEmoji}>📖</Text>
              <Text style={styles.rulesModalTitle}>积分获取规则</Text>
              <TouchableOpacity onPress={() => setRulesVisible(false)}>
                <Text style={styles.rulesModalClose}>×</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.rulesModalItem}>
              <Text style={styles.rulesModalItemEmoji}>📌</Text>
              <View style={styles.rulesModalItemBody}>
                <Text style={styles.rulesModalItemTitle}>完成任务打卡</Text>
                <Text style={styles.rulesModalItemDesc}>
                  每完成一个习惯打卡获得 +10 积分
                </Text>
              </View>
            </View>

            <View style={styles.rulesModalItem}>
              <Text style={styles.rulesModalItemEmoji}>🔥</Text>
              <View style={styles.rulesModalItemBody}>
                <Text style={styles.rulesModalItemTitle}>连续打卡奖励</Text>
                <Text style={styles.rulesModalItemDesc}>
                  连续 7 天额外 +20 分，连续 30 天额外 +100 分
                </Text>
              </View>
            </View>

            <View style={styles.rulesModalItem}>
              <Text style={styles.rulesModalItemEmoji}>🏅</Text>
              <View style={styles.rulesModalItemBody}>
                <Text style={styles.rulesModalItemTitle}>解锁勋章</Text>
                <Text style={styles.rulesModalItemDesc}>
                  解锁新勋章每次额外获得 +30 积分
                </Text>
              </View>
            </View>

            <View style={styles.rulesModalItem}>
              <Text style={styles.rulesModalItemEmoji}>🎁</Text>
              <View style={styles.rulesModalItemBody}>
                <Text style={styles.rulesModalItemTitle}>兑换奖励</Text>
                <Text style={styles.rulesModalItemDesc}>
                  在积分商城用积分兑换实物奖励
                </Text>
              </View>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}
