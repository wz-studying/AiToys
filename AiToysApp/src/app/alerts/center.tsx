/**
 * 消息中心
 *
 * 整合所有类型的消息通知：
 * - 提醒类：习惯打卡提醒、设备提醒
 * - 预警类：坐姿预警、情绪预警、设备离线
 * - 成就类：勋章获得、积分变化、周报生成
 *
 * 功能：
 * - 分类筛选
 * - 全局未读计数
 * - 标记全部已读
 * - 消息详情跳转
 */

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native';
import { useRouter } from 'expo-router';
import { useChildStore, useAlertStore } from '@/store';
import { useWeeklyReportStore } from '@/app/reports/weeklyStore/store';
import type { AlertListItem, AlertLevel } from '@/api/alertApi';
import {
  getAlertTypeLabel,
  getAlertTypeIcon,
  getAlertLevelColor,
} from '@/api/alertApi';
import { palette, radius, spacing, fontSize, fontWeight, shadow } from '@/styles/designTokens';

// ============== 消息分类配置 ==============

export type MessageCategory = 'all' | 'reminder' | 'warning' | 'achievement' | 'system';

interface CategoryConfig {
  key: MessageCategory;
  label: string;
  icon: string;
  color: string;
}

const CATEGORIES: CategoryConfig[] = [
  { key: 'all', label: '全部', icon: '📋', color: palette.brand },
  { key: 'reminder', label: '提醒', icon: '🔔', color: '#4CAF50' },
  { key: 'warning', label: '预警', icon: '⚠️', color: '#FF9800' },
  { key: 'achievement', label: '成就', icon: '🎉', color: '#9C27B0' },
  { key: 'system', label: '系统', icon: '⚙️', color: '#607D8B' },
];

// 预警类型
const WARNING_TYPES = new Set([
  'POSTURE_WARNING',
  'HABIT_MISSING',
  'DEVICE_OFFLINE',
  'EMOTIONAL_CHANGE',
  'LONG_SESSION',
]);

// 成就类型
const ACHIEVEMENT_TYPES = new Set([
  'MEDAL_EARNED',
  'POINTS_EARNED',
  'HABIT_STREAK',
  'WEEKLY_REPORT',
]);

// ============== 工具函数 ==============

function formatTime(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return '刚刚';
  if (diffMins < 60) return `${diffMins}分钟前`;
  if (diffHours < 24) return `${diffHours}小时前`;
  if (diffDays < 7) return `${diffDays}天前`;
  return `${date.getMonth() + 1}/${date.getDate()} ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
}

function getAlertLevelLabel(level: AlertLevel): string {
  switch (level) {
    case 1: return '提示';
    case 2: return '警告';
    case 3: return '严重';
    default: return '未知';
  }
}

function classifyAlert(alert: AlertListItem): MessageCategory {
  if (ACHIEVEMENT_TYPES.has(alert.alertType)) return 'achievement';
  if (WARNING_TYPES.has(alert.alertType)) return 'warning';
  if (alert.alertType.startsWith('HABIT_')) return 'reminder';
  if (alert.alertType.startsWith('DEVICE_')) return 'reminder';
  return 'system';
}

// ============== 消息项组件 ==============

interface MessageItemProps {
  alert: AlertListItem;
  onPress: () => void;
}

function MessageItem({ alert, onPress }: MessageItemProps) {
  const category = classifyAlert(alert);
  const catConfig = CATEGORIES.find(c => c.key === category) || CATEGORIES[0];
  const levelColor = getAlertLevelColor(alert.alertLevel as AlertLevel);

  return (
    <TouchableOpacity
      style={[styles.messageItem, !alert.isRead && styles.messageItemUnread]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      {/* 左侧：图标区 */}
      <View style={[styles.iconWrap, { backgroundColor: catConfig.color + '20' }]}>
        <Text style={styles.iconText}>{getAlertTypeIcon(alert.alertType) || catConfig.icon}</Text>
      </View>

      {/* 中间：内容区 */}
      <View style={styles.messageContent}>
        <View style={styles.messageHeader}>
          <Text style={[styles.messageTitle, !alert.isRead && styles.messageTitleUnread]} numberOfLines={1}>
            {alert.alertTitle}
          </Text>
          {!alert.isRead && <View style={styles.unreadDot} />}
        </View>
        <Text style={styles.messageText} numberOfLines={2}>
          {alert.alertContent}
        </Text>
        <View style={styles.messageFooter}>
          <Text style={styles.messageTime}>{formatTime(alert.createdAt)}</Text>
          <View style={[styles.levelTag, { backgroundColor: levelColor + '30' }]}>
            <Text style={[styles.levelTagText, { color: levelColor }]}>
              {getAlertLevelLabel(alert.alertLevel as AlertLevel)}
            </Text>
          </View>
        </View>
      </View>

      {/* 右侧：箭头 */}
      <Text style={styles.arrow}>›</Text>
    </TouchableOpacity>
  );
}

// ============== 统计卡片组件 ==============

interface StatsCardProps {
  total: number;
  unread: number;
  reminderCount: number;
  warningCount: number;
  achievementCount: number;
}

function StatsCard({ total, unread, reminderCount, warningCount, achievementCount }: StatsCardProps) {
  const stats = [
    { icon: '🔔', label: '提醒', count: reminderCount, color: '#4CAF50' },
    { icon: '⚠️', label: '预警', count: warningCount, color: '#FF9800' },
    { icon: '🎉', label: '成就', count: achievementCount, color: '#9C27B0' },
  ];

  return (
    <View style={styles.statsCard}>
      <View style={styles.statsHeader}>
        <View style={styles.statsLeft}>
          <Text style={styles.statsTotal}>{total}</Text>
          <Text style={styles.statsTotalLabel}>条消息</Text>
        </View>
        {unread > 0 && (
          <View style={styles.unreadBadge}>
            <Text style={styles.unreadBadgeText}>{unread}未读</Text>
          </View>
        )}
      </View>
      <View style={styles.statsRow}>
        {stats.map((s, idx) => (
          <View key={idx} style={styles.statItem}>
            <Text style={styles.statIcon}>{s.icon}</Text>
            <Text style={[styles.statCount, { color: s.color }]}>{s.count}</Text>
            <Text style={styles.statLabel}>{s.label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

// ============== 主页面 ==============

export default function MessageCenterPage() {
  const router = useRouter();
  const { currentChild } = useChildStore();
  const { alerts, markAllRead, markRead } = useAlertStore() as any;
  const { hasUnreadReport, markRead: markReportRead } = useWeeklyReportStore();
  const [refreshing, setRefreshing] = useState(false);
  const [activeCategory, setActiveCategory] = useState<MessageCategory>('all');

  // 统计
  const stats = useMemo(() => {
    const unreadAlerts = alerts.filter(a => !a.isRead);
    const reminderCount = alerts.filter(a =>
      classifyAlert(a) === 'reminder' && !a.isRead
    ).length;
    const warningCount = alerts.filter(a =>
      classifyAlert(a) === 'warning' && !a.isRead
    ).length;
    const achievementCount = alerts.filter(a =>
      classifyAlert(a) === 'achievement' && !a.isRead
    ).length;

    return {
      total: alerts.length,
      unread: unreadAlerts.length + (hasUnreadReport ? 1 : 0),
      reminderCount,
      warningCount,
      achievementCount,
    };
  }, [alerts, hasUnreadReport]);

  // 筛选后的消息
  const filteredMessages = useMemo(() => {
    if (activeCategory === 'all') return alerts;
    return alerts.filter(a => classifyAlert(a) === activeCategory);
  }, [alerts, activeCategory]);

  const handleRefresh = async () => {
    setRefreshing(true);
    // TODO: 刷新数据
    await new Promise(r => setTimeout(r, 1000));
    setRefreshing(false);
  };

  const handleMarkAllRead = useCallback(() => {
    markAllRead();
    if (hasUnreadReport) {
      markReportRead(currentChild?.id ?? 1);
    }
  }, [markAllRead, hasUnreadReport, markReportRead, currentChild]);

  const handleMessagePress = useCallback((alert: AlertListItem) => {
    markRead(alert.id);
    router.push(`/alerts/${alert.id}` as any);
  }, [markRead, router]);

  const renderItem = ({ item }: { item: AlertListItem }) => (
    <MessageItem
      alert={item}
      onPress={() => handleMessagePress(item)}
    />
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* 顶部导航 */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backBtnText}>‹ 返回</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>🔔 消息中心</Text>
        {stats.unread > 0 ? (
          <TouchableOpacity onPress={handleMarkAllRead} style={styles.markReadBtn}>
            <Text style={styles.markReadBtnText}>全部已读</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.placeholder} />
        )}
      </View>

      {/* 统计卡片 */}
      <View style={styles.statsContainer}>
        <StatsCard {...stats} />
      </View>

      {/* 分类筛选 */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.categoryScroll}
        contentContainerStyle={styles.categoryContent}
      >
        {CATEGORIES.map(cat => {
          const isActive = activeCategory === cat.key;
          const count = cat.key === 'all'
            ? stats.unread
            : cat.key === 'reminder'
            ? stats.reminderCount
            : cat.key === 'warning'
            ? stats.warningCount
            : cat.key === 'achievement'
            ? stats.achievementCount
            : 0;

          return (
            <TouchableOpacity
              key={cat.key}
              style={[styles.categoryTab, isActive && { backgroundColor: cat.color + '20', borderColor: cat.color }]}
              onPress={() => setActiveCategory(cat.key)}
            >
              <Text style={styles.categoryIcon}>{cat.icon}</Text>
              <Text style={[styles.categoryLabel, isActive && { color: cat.color, fontWeight: fontWeight.semibold }]}>
                {cat.label}
              </Text>
              {count > 0 && (
                <View style={[styles.categoryBadge, { backgroundColor: cat.color }]}>
                  <Text style={styles.categoryBadgeText}>{count > 99 ? '99+' : count}</Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* 消息列表 */}
      <FlatList
        data={filteredMessages}
        renderItem={renderItem}
        keyExtractor={item => String(item.id)}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>📭</Text>
            <Text style={styles.emptyTitle}>
              {activeCategory === 'all' ? '暂无消息' : '该分类暂无消息'}
            </Text>
            <Text style={styles.emptyHint}>
              {activeCategory === 'all'
                ? '有新的提醒和预警会在这里显示'
                : '尝试切换到其他分类查看'}
            </Text>
          </View>
        }
        ItemSeparatorComponent={() => <View style={styles.separator} />}
      />
    </SafeAreaView>
  );
}

// ============== 样式 ==============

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
  markReadBtn: {
    paddingVertical: spacing.xs,
    paddingLeft: spacing.md,
  },
  markReadBtnText: {
    fontSize: fontSize.sm,
    color: palette.brand,
    fontWeight: fontWeight.medium,
  },
  placeholder: {
    width: 60,
  },

  // 统计卡片
  statsContainer: {
    padding: spacing.md,
    paddingBottom: 0,
  },
  statsCard: {
    backgroundColor: palette.bg.card,
    borderRadius: radius.xl,
    padding: spacing.lg,
    ...shadow.medium,
  },
  statsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  statsLeft: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  statsTotal: {
    fontSize: 32,
    fontWeight: fontWeight.bold,
    color: palette.text.primary,
    marginRight: spacing.xs,
  },
  statsTotalLabel: {
    fontSize: fontSize.md,
    color: palette.text.secondary,
  },
  unreadBadge: {
    backgroundColor: palette.brand,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
  },
  unreadBadgeText: {
    fontSize: fontSize.sm,
    color: '#FFFFFF',
    fontWeight: fontWeight.semibold,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: palette.border.light,
  },
  statItem: {
    alignItems: 'center',
  },
  statIcon: {
    fontSize: 24,
    marginBottom: 4,
  },
  statCount: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    marginBottom: 2,
  },
  statLabel: {
    fontSize: fontSize.xs,
    color: palette.text.secondary,
  },

  // 分类筛选
  categoryScroll: {
    maxHeight: 56,
  },
  categoryContent: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  categoryTab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: palette.bg.card,
    borderRadius: radius.pill,
    marginRight: spacing.sm,
    borderWidth: 1,
    borderColor: palette.border.light,
  },
  categoryIcon: {
    fontSize: 16,
    marginRight: 4,
  },
  categoryLabel: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
  },
  categoryBadge: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 4,
    paddingHorizontal: 4,
  },
  categoryBadgeText: {
    fontSize: 10,
    color: '#FFFFFF',
    fontWeight: fontWeight.bold,
  },

  // 消息列表
  listContent: {
    padding: spacing.md,
  },
  messageItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.bg.card,
    borderRadius: radius.largeCard,
    padding: spacing.md,
    ...shadow.small,
  },
  messageItemUnread: {
    backgroundColor: palette.brandLight + '40',
    borderLeftWidth: 3,
    borderLeftColor: palette.brand,
  },
  iconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  iconText: {
    fontSize: 24,
  },
  messageContent: {
    flex: 1,
  },
  messageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  messageTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.medium,
    color: palette.text.primary,
    flex: 1,
  },
  messageTitleUnread: {
    fontWeight: fontWeight.bold,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: palette.brand,
    marginLeft: spacing.xs,
  },
  messageText: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
    lineHeight: 18,
    marginBottom: spacing.xs,
  },
  messageFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  messageTime: {
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
  },
  levelTag: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.small,
  },
  levelTagText: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.medium,
  },
  arrow: {
    fontSize: 24,
    color: palette.text.tertiary,
    marginLeft: spacing.sm,
  },
  separator: {
    height: spacing.sm,
  },

  // 空状态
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
  },
});
