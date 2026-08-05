/**
 * 历史周报列表页
 *
 * 展示某孩子的历史周报列表，支持：
 * - 下拉刷新
 * - 按周次显示
 * - 未读红点标识
 * - 点击进入周报详情
 */

import React, { useEffect, useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useChildStore } from '@/store';
import { useWeeklyReportStore } from '@/pages/WeeklyReport/store';
import type { WeeklyReport } from '@/pages/WeeklyReport/types';
import { weekKeyOf, formatRange, weekEndKeyOf } from '@/pages/WeeklyReport/utils/date';
import { palette, radius, spacing, fontSize, fontWeight, shadow } from '@/styles/designTokens';

interface ReportItem {
  report: WeeklyReport;
  isCurrent: boolean;
}

export default function WeeklyReportHistoryPage() {
  const router = useRouter();
  const { childId: childIdParam } = useLocalSearchParams<{ childId?: string }>();
  const { currentChild } = useChildStore();
  const childId = childIdParam ? Number(childIdParam) : currentChild?.id ?? null;

  const { hydrate, getReports, hasUnreadReport, markRead } = useWeeklyReportStore();
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  const reports = useMemo(() => {
    if (!childId) return [];
    return getReports(childId);
  }, [childId, getReports]);

  const hasUnread = childId ? hasUnreadReport(childId) : false;

  // 标记已读
  useEffect(() => {
    if (hasUnread && childId) {
      markRead(childId);
    }
  }, [hasUnread, childId, markRead]);

  const onRefresh = async () => {
    setRefreshing(true);
    await hydrate();
    setRefreshing(false);
  };

  const renderItem = ({ item, index }: { item: ReportItem; index: number }) => {
    const { report, isCurrent } = item;

    return (
      <TouchableOpacity
        style={styles.reportCard}
        activeOpacity={0.7}
        onPress={() => {
          router.push({
            pathname: '/habit/report' as any,
            params: { childId: String(childId), weekStart: report.weekStart },
          });
        }}
      >
        <View style={styles.reportHeader}>
          <View style={styles.reportMeta}>
            <Text style={styles.reportWeek}>{report.weekLabel}</Text>
            <Text style={styles.reportDate}>
              {report.weekStart} ~ {report.weekEnd}
            </Text>
          </View>
          {isCurrent && (
            <View style={styles.unreadBadge}>
              <Text style={styles.unreadBadgeText}>NEW</Text>
            </View>
          )}
        </View>

        <Text style={styles.reportHighlight} numberOfLines={2}>
          {report.highlight}
        </Text>

        <View style={styles.reportStats}>
          <View style={styles.statBadge}>
            <Text style={styles.statBadgeIcon}>✅</Text>
            <Text style={styles.statBadgeText}>{report.weeklyRate}%</Text>
          </View>
          <View style={styles.statBadge}>
            <Text style={styles.statBadgeIcon}>🔥</Text>
            <Text style={styles.statBadgeText}>{report.streakDays}天</Text>
          </View>
          <View style={styles.statBadge}>
            <Text style={styles.statBadgeIcon}>⭐</Text>
            <Text style={styles.statBadgeText}>+{report.weeklyPoints}</Text>
          </View>
          {report.newMedals.length > 0 && (
            <View style={styles.statBadge}>
              <Text style={styles.statBadgeIcon}>🏅</Text>
              <Text style={styles.statBadgeText}>{report.newMedals.length}枚</Text>
            </View>
          )}
        </View>

        {index < reports.length - 1 && (
          <View style={styles.separator} />
        )}
      </TouchableOpacity>
    );
  };

  const listData: ReportItem[] = reports.map((report, idx) => ({
    report,
    isCurrent: idx === 0,
  }));

  return (
    <SafeAreaView style={styles.container}>
      {/* 顶部导航 */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backBtnText}>‹ 返回</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>📊 历史周报</Text>
        <View style={styles.placeholder} />
      </View>

      {/* 统计概览 */}
      <View style={styles.overview}>
        <View style={styles.overviewItem}>
          <Text style={styles.overviewValue}>{reports.length}</Text>
          <Text style={styles.overviewLabel}>累计周报</Text>
        </View>
        <View style={styles.overviewDivider} />
        <View style={styles.overviewItem}>
          <Text style={styles.overviewValue}>
            {reports.length > 0 ? Math.round(reports.reduce((sum, r) => sum + r.weeklyRate, 0) / reports.length) : 0}%
          </Text>
          <Text style={styles.overviewLabel}>平均完成率</Text>
        </View>
        <View style={styles.overviewDivider} />
        <View style={styles.overviewItem}>
          <Text style={styles.overviewValue}>
            {reports.length > 0 ? Math.max(...reports.map(r => r.streakDays)) : 0}
          </Text>
          <Text style={styles.overviewLabel}>最长连续</Text>
        </View>
      </View>

      {/* 周报列表 */}
      <FlatList
        data={listData}
        renderItem={renderItem}
        keyExtractor={(item) => item.report.weekStart}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>📊</Text>
            <Text style={styles.emptyTitle}>暂无周报</Text>
            <Text style={styles.emptyHint}>坚持打卡和记录，第一份周报马上就来！</Text>
            <TouchableOpacity
              style={styles.generateBtn}
              onPress={() => router.push('/reports/weekly')}
            >
              <Text style={styles.generateBtnText}>查看本周周报</Text>
            </TouchableOpacity>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: palette.bg.page,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    backgroundColor: palette.bg.card,
    borderBottomWidth: 1,
    borderBottomColor: palette.border.light,
  },
  backBtn: {
    paddingVertical: spacing.xs,
    paddingRight: spacing.md,
  },
  backBtnText: {
    fontSize: fontSize.md,
    color: palette.brand,
    fontWeight: fontWeight.medium,
  },
  headerTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: palette.text.primary,
  },
  placeholder: {
    width: 60,
  },
  overview: {
    flexDirection: 'row',
    backgroundColor: palette.bg.card,
    margin: spacing.md,
    padding: spacing.md,
    borderRadius: radius.xl,
    ...shadow.small,
  },
  overviewItem: {
    flex: 1,
    alignItems: 'center',
  },
  overviewValue: {
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
    color: palette.brand,
    marginBottom: 4,
  },
  overviewLabel: {
    fontSize: fontSize.xs,
    color: palette.text.secondary,
  },
  overviewDivider: {
    width: 1,
    backgroundColor: palette.border.light,
  },
  listContent: {
    padding: spacing.md,
    paddingTop: 0,
  },
  reportCard: {
    backgroundColor: palette.bg.card,
    borderRadius: radius.xl,
    padding: spacing.lg,
    marginBottom: spacing.md,
    ...shadow.medium,
  },
  reportHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.sm,
  },
  reportMeta: {
    flex: 1,
  },
  reportWeek: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: palette.text.primary,
    marginBottom: 2,
  },
  reportDate: {
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
  },
  unreadBadge: {
    backgroundColor: palette.brand,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.small,
  },
  unreadBadgeText: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
    color: '#FFFFFF',
  },
  reportHighlight: {
    fontSize: fontSize.md,
    color: palette.text.secondary,
    lineHeight: 22,
    marginBottom: spacing.md,
  },
  reportStats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  statBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.bg.page,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.pill,
    marginRight: spacing.sm,
    marginBottom: spacing.xs,
  },
  statBadgeIcon: {
    fontSize: 14,
    marginRight: 4,
  },
  statBadgeText: {
    fontSize: fontSize.sm,
    color: palette.text.primary,
    fontWeight: fontWeight.medium,
  },
  separator: {
    position: 'absolute',
    bottom: 0,
    left: '50%',
    transform: [{ translateX: -40 }],
    width: 80,
    height: 2,
    backgroundColor: palette.border.light,
    borderRadius: 1,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: spacing.xl * 2,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: spacing.md,
  },
  emptyTitle: {
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
    color: palette.text.primary,
    marginBottom: spacing.sm,
  },
  emptyHint: {
    fontSize: fontSize.md,
    color: palette.text.secondary,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  generateBtn: {
    backgroundColor: palette.brand,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: radius.pill,
  },
  generateBtnText: {
    fontSize: fontSize.md,
    color: '#FFFFFF',
    fontWeight: fontWeight.semibold,
  },
});
