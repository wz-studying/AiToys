
import React, { useState, useCallback, useMemo } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useFocusEffect } from 'expo-router';
import { useChildStore, useAlertStore } from '@/store';
import type { AlertListItem, AlertLevel } from '@/api/alertApi';
import { getAlertTypeLabel, getAlertTypeIcon, getAlertLevelColor } from '@/api/alertApi';
import { SkeletonCard } from '@/components/common/skeleton';


import { type SemanticColors } from '@/styles/semanticTokens';
import { createThemedStyles } from '@/styles/useThemedStyles';
const FILTER_TABS = [
  { key: 'all', label: '全部' },
  { key: 'unread', label: '未读' },
  { key: 'read', label: '已读' },
] as const;

type FilterKey = (typeof FILTER_TABS)[number]['key'];

/** 可触发「去完成」按钮的预警类型（与今日打卡直接相关的） */
const HABIT_RELATED_TYPES = new Set(['HABIT_MISSING', 'POSTURE_WARNING']);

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

interface AlertItemProps {
  item: AlertListItem;
  onPress: () => void;
  onComplete: () => void;
}

function AlertItem({ item, onPress, onComplete }: AlertItemProps) {
  const styles = useStyles();

  const levelColor = getAlertLevelColor(item.alertLevel as AlertLevel);
  const canComplete = HABIT_RELATED_TYPES.has(item.alertType) && !item.isHandled;

  return (
    <TouchableOpacity style={styles.alertItem} onPress={onPress} activeOpacity={0.7}>
      <View style={styles.alertLeft}>
        <View style={[styles.levelTag, { backgroundColor: levelColor }]}>
          <Text style={styles.levelTagText}>{getAlertLevelLabel(item.alertLevel as AlertLevel)}</Text>
        </View>
        <Text style={styles.alertIcon}>{getAlertTypeIcon(item.alertType)}</Text>
      </View>
      <View style={styles.alertContent}>
        <View style={styles.alertHeader}>
          <Text style={[styles.alertTitle, !item.isRead && styles.alertTitleUnread]} numberOfLines={1}>
            {item.alertTitle}
          </Text>
          {!item.isRead && <View style={styles.unreadDot} />}
        </View>
        <Text style={styles.alertText} numberOfLines={2}>
          {item.alertContent}
        </Text>
        <View style={styles.alertFooter}>
          <Text style={styles.alertTime}>{formatTime(item.createdAt)}</Text>
          <Text style={styles.alertType}>{getAlertTypeLabel(item.alertType)}</Text>
        </View>
        {canComplete ? (
          <TouchableOpacity
            style={styles.completeBtn}
            onPress={onComplete}
            activeOpacity={0.85}
          >
            <Text style={styles.completeBtnText}>去完成</Text>
            <Text style={styles.completeBtnArrow}>›</Text>
          </TouchableOpacity>
        ) : item.isHandled ? (
          <View style={styles.handledBadge}>
            <Text style={styles.handledBadgeText}>✓ 已处理</Text>
          </View>
        ) : null}
      </View>
    </TouchableOpacity>
  );
}

export default function AlertsPage() {
  const styles = useStyles();

  const router = useRouter();
  const { currentChild } = useChildStore();
  const alerts = useAlertStore((s) => s.alerts);
  const isLoading = useAlertStore((s) => s.isLoading);
  const fetchAlerts = useAlertStore((s) => s.fetchAlerts);

  const [filter, setFilter] = useState<FilterKey>('all');
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (currentChild) {
        void fetchAlerts(currentChild.id);
      }
    }, [currentChild, fetchAlerts]),
  );

  const onRefresh = useCallback(async () => {
    if (!currentChild) return;
    setRefreshing(true);
    try {
      await fetchAlerts(currentChild.id);
    } finally {
      setRefreshing(false);
    }
  }, [currentChild, fetchAlerts]);

  const filtered = useMemo(() => {
    if (filter === 'unread') return alerts.filter((a) => !a.isRead);
    if (filter === 'read') return alerts.filter((a) => a.isRead);
    return alerts;
  }, [alerts, filter]);

  const handleAlertPress = useCallback((alert: AlertListItem) => {
    router.push(`/alerts/${alert.id}`);
  }, [router]);

  const handleComplete = useCallback((alert: AlertListItem) => {
    // 今日打卡页：默认 tab 是 today，可直接进入打卡
    // 记录来源预警 id，便于打卡页完成任务后反向处理
    router.push({
      pathname: '/habit',
      params: { fromAlertId: String(alert.id) },
    } as any);
  }, [router]);

  const renderItem = useCallback(
    ({ item }: { item: AlertListItem }) => (
      <AlertItem
        item={item}
        onPress={() => handleAlertPress(item)}
        onComplete={() => handleComplete(item)}
      />
    ),
    [handleAlertPress, handleComplete],
  );

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <Text style={styles.emptyIcon}>🔔</Text>
      <Text style={styles.emptyText}>
        {filter === 'all' ? '暂无预警通知' :
         filter === 'unread' ? '没有未读预警' : '暂无已读预警'}
      </Text>
      <Text style={styles.emptySubtext}>
        {filter === 'all' ? '一切正常，继续保持！' : '点击筛选查看其他预警'}
      </Text>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* 顶部导航栏 */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backBtnText}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>预警通知</Text>
        <View style={styles.headerRight} />
      </View>

      {/* 筛选标签 */}
      <View style={styles.filterBar}>
        {FILTER_TABS.map((tab) => (
          <TouchableOpacity
            key={tab.key}
            style={[styles.filterTab, filter === tab.key && styles.filterTabActive]}
            onPress={() => setFilter(tab.key)}
          >
            <Text style={[styles.filterTabText, filter === tab.key && styles.filterTabTextActive]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* 预警列表 */}
      {isLoading && alerts.length === 0 ? (
        <View style={styles.loadingContainer}>
          <SkeletonCard count={4} />
        </View>
      ) : (
        <FlatList
          data={filtered}
          renderItem={renderItem}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          ListEmptyComponent={renderEmpty}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}

const makeStyles = (c: SemanticColors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: c.cardAlt,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
    backgroundColor: c.card,
    borderBottomWidth: 1,
    borderBottomColor: c.divider,
  },
  backBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backBtnText: {
    fontSize: 28,
    color: c.textPrimary,
    fontWeight: '300',
    marginTop: -2,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: c.textPrimary,
  },
  headerRight: {
    width: 36,
  },
  filterBar: {
    flexDirection: 'row',
    backgroundColor: c.card,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: c.divider,
  },
  filterTab: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 16,
    marginRight: 8,
    backgroundColor: c.divider,
  },
  filterTabActive: {
    backgroundColor: c.info,
  },
  filterTabText: {
    fontSize: 14,
    color: c.textSecondary,
  },
  filterTabTextActive: {
    color: c.textInverse,
    fontWeight: '600',
  },
  listContent: {
    padding: 16,
    paddingBottom: 24,
  },
  alertItem: {
    flexDirection: 'row',
    backgroundColor: c.card,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  alertLeft: {
    alignItems: 'center',
    marginRight: 12,
  },
  levelTag: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginBottom: 8,
  },
  levelTagText: {
    fontSize: 10,
    color: c.textInverse,
    fontWeight: '600',
  },
  alertIcon: {
    fontSize: 24,
  },
  alertContent: {
    flex: 1,
  },
  alertHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  alertTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
    color: c.textPrimary,
  },
  alertTitleUnread: {
    fontWeight: '600',
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: c.info,
    marginLeft: 8,
  },
  alertText: {
    fontSize: 13,
    color: c.textSecondary,
    lineHeight: 18,
    marginBottom: 8,
  },
  alertFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  alertTime: {
    fontSize: 12,
    color: c.textTertiary,
  },
  alertType: {
    fontSize: 12,
    color: c.textTertiary,
    backgroundColor: c.divider,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  // 去完成按钮
  completeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.warning,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginTop: 10,
  },
  completeBtnText: {
    color: c.textInverse,
    fontSize: 13,
    fontWeight: '600',
  },
  completeBtnArrow: {
    color: c.textInverse,
    fontSize: 16,
    fontWeight: '300',
    marginLeft: 4,
  },
  handledBadge: {
    alignSelf: 'flex-start',
    marginTop: 10,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: c.tints.green,
  },
  handledBadgeText: {
    color: c.successText,
    fontSize: 12,
    fontWeight: '600',
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600',
    color: c.textPrimary,
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: c.textSecondary,
  },
  loadingContainer: {
    flex: 1,
    padding: 16,
  },
});

const useStyles = createThemedStyles(makeStyles);
