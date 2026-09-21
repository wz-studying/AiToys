/**
 * 积分主页面
 *
 * 路由：/points
 *
 * 区块：
 *  1. 顶部导航（标题"我的积分"）
 *  2. 总览大卡（⭐总积分 + 已使用 / 可兑换）
 *  3. 近 7 天趋势柱状图
 *  4. 积分明细（筛选 + 列表 + 空态 + 加载更多 + 下拉刷新）
 *  5. 底部"🎁 积分商城"按钮 + 规则说明
 */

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
import { Button, PageHeader } from '@/components/ui';
import { ScenarioEmpty } from '@/components/common/scenarioEmpty';
import { SkeletonList } from '@/components/common/skeleton';
import { commonStyles } from './styles';
import { usePointsOverview } from './hooks/usePointsOverview';
import { usePointsTrend } from './hooks/usePointsTrend';
import { usePointsTransactions } from './hooks/usePointsTransactions';
import { OverviewCard } from './components/overviewCard';
import { TrendChart } from './components/trendChart';
import { FilterBar } from './components/filterBar';
import { RecordItem } from './components/recordItem';
import { PAGE_TITLE } from '@/constants/messages';
import type { PointsRecord } from './api';

// ===== 顶部小标题 =====
function SectionHeader({ title }: { title: string }) {
  return <Text style={commonStyles.cardTitle}>{title}</Text>;
}

export default function PointsScreen() {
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
      <SafeAreaView style={commonStyles.container}>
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
    <SafeAreaView style={commonStyles.container}>
      <PageHeader
        title={PAGE_TITLE.Points ?? '我的积分'}
        onBack={() => router.back()}
        rightSlot={
          <Text style={{ ...commonStyles.headerRight, color: '#fff' }}>
            ⭐ {availablePoints} 可用
          </Text>
        }
      />
      <FlatList
        data={list}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={[
          commonStyles.listPadding,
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
            <View style={commonStyles.guideBanner}>
              <Text style={commonStyles.guideBannerEmoji}>🎯</Text>
              <Text style={commonStyles.guideBannerText}>
                {totalPoints === 0
                  ? '🌟 完成今日习惯，获得第一笔积分'
                  : '完成习惯就能赚积分哦！'}
              </Text>
              {totalPoints === 0 && (
                <TouchableOpacity
                  onPress={() => router.push('/(tabs)/habits' as any)}
                  activeOpacity={0.7}
                >
                  <Text style={commonStyles.guideBannerLink}>去打卡 ›</Text>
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
              <View style={commonStyles.redeemTipCard}>
                <Text style={commonStyles.redeemTipEmoji}>🎁</Text>
                <Text style={commonStyles.redeemTipText}>
                  坚持打卡，解锁更多奖励
                </Text>
              </View>
            )}

            {/* 趋势图 */}
            <View style={commonStyles.card}>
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
            <View style={commonStyles.card}>
              <View style={commonStyles.cardHeaderRow}>
                <Text style={commonStyles.cardTitle}>积分明细</Text>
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
              <Text style={{ color: '#6B7280', fontSize: 14 }}>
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
                  color: '#6B7280',
                  fontSize: 13,
                }}
              >
                加载更多...
              </Text>
            ) : null}

            {/* 底部：商城入口 + 规则入口（点击弹出 Modal） */}
            <View style={commonStyles.bottomBar}>
              <Button
                title="🎁 积分商城"
                variant="brand"
                size="lg"
                block
                onPress={() => router.push('/points/redeem' as any)}
              />
              <TouchableOpacity
                style={commonStyles.redeemRuleBtn}
                onPress={() => setRulesVisible(true)}
                activeOpacity={0.7}
              >
                <Text style={commonStyles.redeemRuleBtnText}>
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
          style={commonStyles.rulesModalMask}
          onPress={() => setRulesVisible(false)}
        >
          <Pressable
            style={commonStyles.rulesModalCard}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={commonStyles.rulesModalHeader}>
              <Text style={commonStyles.rulesModalEmoji}>📖</Text>
              <Text style={commonStyles.rulesModalTitle}>积分获取规则</Text>
              <TouchableOpacity onPress={() => setRulesVisible(false)}>
                <Text style={commonStyles.rulesModalClose}>×</Text>
              </TouchableOpacity>
            </View>

            <View style={commonStyles.rulesModalItem}>
              <Text style={commonStyles.rulesModalItemEmoji}>📌</Text>
              <View style={commonStyles.rulesModalItemBody}>
                <Text style={commonStyles.rulesModalItemTitle}>完成任务打卡</Text>
                <Text style={commonStyles.rulesModalItemDesc}>
                  每完成一个习惯打卡获得 +10 积分
                </Text>
              </View>
            </View>

            <View style={commonStyles.rulesModalItem}>
              <Text style={commonStyles.rulesModalItemEmoji}>🔥</Text>
              <View style={commonStyles.rulesModalItemBody}>
                <Text style={commonStyles.rulesModalItemTitle}>连续打卡奖励</Text>
                <Text style={commonStyles.rulesModalItemDesc}>
                  连续 7 天额外 +20 分，连续 30 天额外 +100 分
                </Text>
              </View>
            </View>

            <View style={commonStyles.rulesModalItem}>
              <Text style={commonStyles.rulesModalItemEmoji}>🏅</Text>
              <View style={commonStyles.rulesModalItemBody}>
                <Text style={commonStyles.rulesModalItemTitle}>解锁勋章</Text>
                <Text style={commonStyles.rulesModalItemDesc}>
                  解锁新勋章每次额外获得 +30 积分
                </Text>
              </View>
            </View>

            <View style={commonStyles.rulesModalItem}>
              <Text style={commonStyles.rulesModalItemEmoji}>🎁</Text>
              <View style={commonStyles.rulesModalItemBody}>
                <Text style={commonStyles.rulesModalItemTitle}>兑换奖励</Text>
                <Text style={commonStyles.rulesModalItemDesc}>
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
