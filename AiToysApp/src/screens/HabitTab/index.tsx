/**
 * 习惯Tab页面
 * 包含：统计概览、筛选栏、习惯列表、创建入口
 */

import React, { useMemo, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from '../../theme';
import { Card, ProgressRing, StatusBadge, EmptyState, BottomAction } from '../../components/common';
import { useHabitStore } from '../../store/useHabitStoreV2';
import type { Habit, HabitStatus } from '../../types/state.types';

// 筛选类型
type FilterType = 'all' | 'active' | 'expired';

// 状态配置
const STATUS_CONFIG: Record<HabitStatus, { label: string; badgeType: 'success' | 'warning' | 'info' | 'danger' }> = {
  active: { label: '进行中', badgeType: 'success' },
  paused: { label: '已暂停', badgeType: 'warning' },
  completed: { label: '已完成', badgeType: 'info' },
  expired: { label: '已过期', badgeType: 'danger' },
};

// 统计卡片组件
function StatCard({
  icon,
  value,
  label,
  isGradient = false,
}: {
  icon: string;
  value: string | number;
  label: string;
  isGradient?: boolean;
}) {
  return (
    <View style={[styles.statCard, isGradient && styles.statCardGradient]}>
      <Text style={styles.statIcon}>{icon}</Text>
      <Text style={[styles.statValue, isGradient && styles.statValueGradient]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

// 筛选Tab组件
function FilterTabs({
  activeTab,
  onTabChange,
}: {
  activeTab: FilterType;
  onTabChange: (tab: FilterType) => void;
}) {
  const tabs: { key: FilterType; label: string }[] = [
    { key: 'all', label: '全部' },
    { key: 'active', label: '进行中' },
    { key: 'expired', label: '已过期' },
  ];

  return (
    <View style={styles.filterTabs}>
      {tabs.map((tab) => (
        <TouchableOpacity
          key={tab.key}
          style={styles.filterTab}
          onPress={() => onTabChange(tab.key)}
          activeOpacity={0.7}
        >
          <Text style={[styles.filterTabText, activeTab === tab.key && styles.filterTabTextActive]}>
            {tab.label}
          </Text>
          {activeTab === tab.key && <View style={styles.filterTabUnderline} />}
        </TouchableOpacity>
      ))}
    </View>
  );
}

// 习惯卡片组件
function HabitCard({ habit }: { habit: Habit }) {
  const handlePress = useCallback(() => {
    console.log('跳转习惯详情：', habit.name);
  }, [habit.name]);

  const statusConfig = STATUS_CONFIG[habit.status];
  const progressPercent = Math.round((habit.completedDays / habit.totalDays) * 100);

  return (
    <TouchableOpacity onPress={handlePress} activeOpacity={0.8}>
      <Card style={styles.habitCard}>
        <View style={styles.habitCardContent}>
          {/* 左侧图标 */}
          <Text style={styles.habitIcon}>{habit.icon}</Text>

          {/* 中间信息 */}
          <View style={styles.habitInfo}>
            <Text style={styles.habitName}>{habit.name}</Text>
            <Text style={styles.habitMeta}>
              {habit.frequency === 'daily' ? '每日' : '自定义'} {habit.time}
            </Text>
          </View>

          {/* 右侧连续天数 */}
          {habit.streak > 0 && (
            <View style={styles.streakBadge}>
              <Text style={styles.streakText}>🔥 {habit.streak}天</Text>
            </View>
          )}
        </View>

        {/* 底部进度条 */}
        <View style={styles.habitProgress}>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${progressPercent}%` }]} />
          </View>
          <Text style={styles.progressText}>
            {habit.completedDays}/{habit.totalDays}天
          </Text>
        </View>

        {/* 状态标签 */}
        <View style={styles.habitStatus}>
          <StatusBadge type={statusConfig.badgeType} text={statusConfig.label} />
        </View>
      </Card>
    </TouchableOpacity>
  );
}

export default function HabitTab() {
  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState<FilterType>('all');
  const [refreshing, setRefreshing] = useState(false);

  const { habits, getMonthlyStats } = useHabitStore();

  // 计算统计数据
  const stats = useMemo(() => {
    const monthlyStats = getMonthlyStats();

    // 计算最大连续天数
    const maxStreak = habits.reduce((max, h) => Math.max(max, h.streak), 0);

    // 计算本周完成率（简化：使用今日完成率）
    const completedCount = habits.filter(h => h.progress === 1).length;
    const weeklyProgress = habits.length > 0 ? completedCount / habits.length : 0;

    return {
      monthlyDays: monthlyStats.completedDays,
      weeklyProgress,
      maxStreak,
    };
  }, [habits, getMonthlyStats]);

  // 筛选后的习惯列表
  const filteredHabits = useMemo(() => {
    switch (filter) {
      case 'active':
        return habits.filter(h => h.status === 'active');
      case 'expired':
        return habits.filter(h => h.status === 'expired');
      default:
        return habits;
    }
  }, [habits, filter]);

  // 下拉刷新
  const onRefresh = useCallback(() => {
    setRefreshing(true);
    // 模拟刷新
    setTimeout(() => setRefreshing(false), 1000);
  }, []);

  // 创建习惯
  const handleCreateHabit = useCallback(() => {
    console.log('打开新建习惯页面');
  }, []);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + 80 },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[theme.colors.primary]}
            tintColor={theme.colors.primary}
          />
        }
      >
        {/* 页面标题 */}
        <View style={styles.header}>
          <Text style={styles.pageTitle}>习惯养成</Text>
        </View>

        {/* 统计概览 */}
        <View style={styles.statsContainer}>
          <StatCard
            icon="📅"
            value={stats.monthlyDays}
            label="本月坚持"
            isGradient
          />
          <StatCard
            icon="📊"
            value={
              <ProgressRing
                progress={stats.weeklyProgress}
                size={48}
                strokeWidth={4}
                color={theme.colors.success}
              >
                <Text style={styles.progressPercent}>
                  {Math.round(stats.weeklyProgress * 100)}%
                </Text>
              </ProgressRing>
            }
            label="本周完成率"
          />
          <StatCard
            icon="🔥"
            value={`${stats.maxStreak}天`}
            label="连续打卡"
          />
        </View>

        {/* 筛选栏 */}
        <FilterTabs activeTab={filter} onTabChange={setFilter} />

        {/* 习惯列表 */}
        <View style={styles.habitList}>
          {habits.length === 0 ? (
            <EmptyState
              icon="📋"
              title="还没有习惯计划"
              description="为孩子创建第一个习惯，和小智一起成长吧！"
              actionText="➕ 创建习惯"
              onAction={handleCreateHabit}
              style={styles.emptyState}
            />
          ) : filteredHabits.length === 0 ? (
            <View style={styles.emptyFilter}>
              <Text style={styles.emptyFilterText}>当前筛选条件下没有习惯</Text>
            </View>
          ) : (
            filteredHabits.map((habit) => (
              <HabitCard key={habit.id} habit={habit} />
            ))
          )}
        </View>
      </ScrollView>

      {/* 底部创建按钮 */}
      {habits.length > 0 && (
        <BottomAction
          text="➕ 创建习惯"
          onPress={handleCreateHabit}
          type="primary"
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.xl,
  },

  // 页面标题
  header: {
    marginBottom: theme.spacing.xl,
  },
  pageTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: theme.colors.text,
  },

  // 统计卡片
  statsContainer: {
    flexDirection: 'row',
    gap: theme.spacing.md,
    marginBottom: theme.spacing.xl,
  },
  statCard: {
    flex: 1,
    backgroundColor: theme.colors.cardBg,
    borderRadius: theme.borderRadius.medium,
    padding: theme.spacing.md,
    alignItems: 'center',
  },
  statCardGradient: {
    backgroundColor: theme.colors.primary,
  },
  statIcon: {
    fontSize: 24,
    marginBottom: theme.spacing.xs,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
    color: theme.colors.text,
    marginBottom: theme.spacing.xs,
  },
  statValueGradient: {
    color: '#FFFFFF',
  },
  statLabel: {
    fontSize: 12,
    color: theme.colors.textSecondary,
  },
  progressPercent: {
    fontSize: 10,
    fontWeight: '600',
    color: theme.colors.text,
  },

  // 筛选Tab
  filterTabs: {
    flexDirection: 'row',
    marginBottom: theme.spacing.lg,
    gap: theme.spacing.xl,
  },
  filterTab: {
    paddingVertical: theme.spacing.sm,
  },
  filterTabText: {
    fontSize: 15,
    color: theme.colors.textSecondary,
    fontWeight: '500',
  },
  filterTabTextActive: {
    color: theme.colors.primary,
    fontWeight: '600',
  },
  filterTabUnderline: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: theme.colors.primary,
    borderRadius: 1,
  },

  // 习惯列表
  habitList: {
    gap: theme.spacing.md,
  },
  habitCard: {
    padding: theme.spacing.lg,
  },
  habitCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  habitIcon: {
    fontSize: 36,
    marginRight: theme.spacing.md,
  },
  habitInfo: {
    flex: 1,
  },
  habitName: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.text,
    marginBottom: 4,
  },
  habitMeta: {
    fontSize: 13,
    color: theme.colors.textSecondary,
  },
  streakBadge: {
    backgroundColor: '#FFF3E0',
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 4,
    borderRadius: theme.borderRadius.small,
  },
  streakText: {
    fontSize: 13,
    color: theme.colors.primary,
    fontWeight: '500',
  },

  // 进度条
  habitProgress: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
    gap: theme.spacing.sm,
  },
  progressBar: {
    flex: 1,
    height: 6,
    backgroundColor: theme.colors.border,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: theme.colors.primary,
    borderRadius: 3,
  },
  progressText: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    minWidth: 50,
    textAlign: 'right',
  },

  // 状态标签
  habitStatus: {
    alignSelf: 'flex-start',
  },

  // 空状态
  emptyState: {
    marginTop: theme.spacing.xxl,
  },
  emptyFilter: {
    paddingVertical: theme.spacing.xxl,
    alignItems: 'center',
  },
  emptyFilterText: {
    fontSize: 15,
    color: theme.colors.textSecondary,
  },
});
