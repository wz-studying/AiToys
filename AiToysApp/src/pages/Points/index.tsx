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

import React, { useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  RefreshControl,
  TouchableOpacity,
  SafeAreaView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useChildStore } from '@/store';
import { Button } from '@/components/ui';
import { ScenarioEmpty } from '@/components/common/ScenarioEmpty';
import { SkeletonList } from '@/components/common/Skeleton';
import { commonStyles } from './styles';
import { usePointsOverview } from './hooks/usePointsOverview';
import { usePointsTrend } from './hooks/usePointsTrend';
import { usePointsTransactions } from './hooks/usePointsTransactions';
import { OverviewCard } from './components/OverviewCard';
import { TrendChart } from './components/TrendChart';
import { FilterBar } from './components/FilterBar';
import { RecordItem } from './components/RecordItem';
import { PAGE_TITLE } from '@/copy/messages';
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
        <View style={commonStyles.header}>
          <Text style={commonStyles.headerTitle}>
            {PAGE_TITLE.Points ?? '我的积分'}
          </Text>
        </View>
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
            {/* 顶部导航 */}
            <View style={commonStyles.header}>
              <Text style={commonStyles.headerTitle}>
                {PAGE_TITLE.Points ?? '我的积分'}
              </Text>
              <Text style={commonStyles.headerRight}>
                ⭐ {availablePoints} 可用
              </Text>
            </View>

            {/* 总览大卡 */}
            <OverviewCard
              totalPoints={totalPoints}
              usedPoints={usedPoints}
              availablePoints={availablePoints}
            />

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

            {/* 底部：商城入口 + 规则 */}
            <View style={commonStyles.bottomBar}>
              <Button
                title="🎁 积分商城"
                variant="brand"
                size="lg"
                block
                onPress={() => router.push('/points/redeem' as any)}
              />
              <Text style={commonStyles.rulesText}>
                积分规则：打卡 +10 分，解锁勋章 +30 分，兑换奖励消耗积分
              </Text>
            </View>
          </View>
        }
      />
    </SafeAreaView>
  );
}
