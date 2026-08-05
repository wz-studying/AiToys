/**
 * 预警通知列表页
 * 展示儿童的所有预警通知记录
 */

import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  FlatList,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useChildStore, alert } from '@/store';
import { alertApi, getAlertTypeLabel, getAlertTypeIcon, getAlertLevelColor } from '@/api/alert';
import { ScenarioEmpty } from '@/components/common/ScenarioEmpty';
import { PageHeader } from '@/components/ui';
import { MSG, PAGE_TITLE } from '@/copy/messages';
import {
  palette,
  radius,
  spacing,
  fontSize,
  fontWeight,
  shadow,
} from '@/styles/designTokens';

type FilterStatus = 'all' | 'unread' | 'read';

interface AlertItem {
  id: number;
  childId: number;
  alertType: string;
  alertLevel: number;
  alertTitle: string;
  alertContent: string;
  isRead: boolean;
  isHandled: boolean;
  createdAt: string;
}

export default function AlertsPage() {
  const router = useRouter();
  const { currentChild } = useChildStore();

  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<FilterStatus>('all');

  // 加载预警列表
  const loadAlerts = useCallback(async () => {
    if (!currentChild) return;

    try {
      const res = await alertApi.getChildAlerts(currentChild.id);
      const list = (res as any)?.data || (res as any)?.list || res || [];
      setAlerts(list);
    } catch (error) {
      console.error('[Alerts] loadAlerts error:', error);
      setAlerts([]);
    } finally {
      setLoading(false);
    }
  }, [currentChild]);

  // 初始化
  useEffect(() => {
    if (currentChild) {
      loadAlerts();
    }
  }, [currentChild]);

  // 下拉刷新
  const handleRefresh = async () => {
    if (!currentChild) return;
    setRefreshing(true);
    await loadAlerts();
    setRefreshing(false);
  };

  // 标记单条已读
  const handleMarkAsRead = async (alertId: number) => {
    try {
      await alertApi.markAsRead(alertId);
      setAlerts((prev) =>
        prev.map((a) => (a.id === alertId ? { ...a, isRead: true } : a))
      );
    } catch (error) {
      console.error('[Alerts] markAsRead error:', error);
    }
  };

  // 标记单条已处理
  const handleMarkAsHandled = async (alertId: number) => {
    try {
      await alertApi.markAsHandled(alertId);
      setAlerts((prev) =>
        prev.map((a) => (a.id === alertId ? { ...a, isHandled: true } : a))
      );
    } catch (error) {
      console.error('[Alerts] markAsHandled error:', error);
    }
  };

  // 删除预警
  const handleDelete = (alertId: number) => {
    alert.confirm('删除预警', '确定要删除这条预警吗？', async () => {
      try {
        await alertApi.deleteAlert(alertId);
        setAlerts((prev) => prev.filter((a) => a.id !== alertId));
      } catch (error) {
        console.error('[Alerts] deleteAlert error:', error);
      }
    });
  };

  // 全部标记已读
  const handleMarkAllAsRead = async () => {
    const unreadAlerts = alerts.filter((a) => !a.isRead);
    if (unreadAlerts.length === 0) return;

    try {
      await Promise.all(unreadAlerts.map((a) => alertApi.markAsRead(a.id)));
      setAlerts((prev) => prev.map((a) => ({ ...a, isRead: true })));
    } catch (error) {
      console.error('[Alerts] markAllAsRead error:', error);
    }
  };

  // 查看详情
  const handleViewDetail = (alert: AlertItem) => {
    if (!alert.isRead) {
      handleMarkAsRead(alert.id);
    }
    router.push(`/alerts/${alert.id}` as any);
  };

  // 筛选后的预警
  const filteredAlerts = alerts.filter((a) => {
    if (filter === 'unread') return !a.isRead;
    if (filter === 'read') return a.isRead;
    return true;
  });

  // 统计
  const unreadCount = alerts.filter((a) => !a.isRead).length;

  // 筛选按钮
  const FilterButton = ({
    type,
    label,
    count,
  }: {
    type: FilterStatus;
    label: string;
    count?: number;
  }) => (
    <TouchableOpacity
      style={[styles.filterBtn, filter === type && styles.filterBtnActive]}
      onPress={() => setFilter(type)}
    >
      <Text style={[styles.filterBtnText, filter === type && styles.filterBtnTextActive]}>
        {label}
        {count !== undefined && count > 0 ? ` (${count})` : ''}
      </Text>
    </TouchableOpacity>
  );

  // 格式化时间
  const formatTime = (dateStr: string) => {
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
    return date.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' });
  };

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      >
        {/* 筛选栏 */}
        <View style={styles.filterBar}>
          <View style={styles.filterGroup}>
            <FilterButton type="all" label="全部" />
            <FilterButton type="unread" label="未读" count={unreadCount} />
            <FilterButton type="read" label="已读" />
          </View>
          {unreadCount > 0 && (
            <TouchableOpacity onPress={handleMarkAllAsRead}>
              <Text style={styles.markAllText}>全部已读</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* 预警列表 */}
        {filteredAlerts.length === 0 ? (
          <View style={styles.emptyWrap}>
            <ScenarioEmpty
              icon="🔔"
              title="暂无预警通知"
              description="孩子的状态一切正常"
            />
          </View>
        ) : (
          filteredAlerts.map((alert) => (
            <TouchableOpacity
              key={alert.id}
              style={[styles.alertCard, !alert.isRead && styles.alertCardUnread]}
              onPress={() => handleViewDetail(alert)}
              onLongPress={() => handleDelete(alert.id)}
            >
              <View style={styles.alertHeader}>
                <View style={styles.alertTypeRow}>
                  <Text style={styles.alertIcon}>{getAlertTypeIcon(alert.alertType as any)}</Text>
                  <Text style={styles.alertType}>{getAlertTypeLabel(alert.alertType as any)}</Text>
                  <View
                    style={[
                      styles.alertLevelBadge,
                      { backgroundColor: getAlertLevelColor(alert.alertLevel as any) },
                    ]}
                  >
                    <Text style={styles.alertLevelText}>
                      {alert.alertLevel === 1 ? '提示' : alert.alertLevel === 2 ? '警告' : '严重'}
                    </Text>
                  </View>
                </View>
                {!alert.isRead && <View style={styles.unreadDot} />}
              </View>
              <Text style={[styles.alertTitle, !alert.isRead && styles.alertTitleUnread]}>
                {alert.alertTitle}
              </Text>
              <Text style={styles.alertContent} numberOfLines={2}>
                {alert.alertContent}
              </Text>
              <View style={styles.alertFooter}>
                <Text style={styles.alertTime}>{formatTime(alert.createdAt)}</Text>
                {alert.isHandled && <Text style={styles.handledTag}>已处理</Text>}
              </View>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: palette.bg.page,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  markAllBtn: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  markAllText: {
    fontSize: fontSize.sm,
    color: palette.primary,
    fontWeight: fontWeight.medium,
  },
  filterBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
    backgroundColor: palette.bg.card,
    borderRadius: radius.largeCard,
    padding: spacing.xs,
    paddingHorizontal: spacing.sm,
  },
  filterGroup: {
    flexDirection: 'row',
    backgroundColor: palette.bg.subtle,
    borderRadius: radius.card,
    padding: 2,
  },
  filterBtn: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.button,
  },
  filterBtnActive: {
    backgroundColor: palette.primary,
  },
  filterBtnText: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
    fontWeight: fontWeight.medium,
  },
  filterBtnTextActive: {
    color: palette.text.inverse,
    fontWeight: fontWeight.semibold,
  },
  scrollContent: {
    padding: spacing.md,
    paddingBottom: 80,
  },
  alertCard: {
    backgroundColor: palette.bg.card,
    borderRadius: radius.largeCard,
    padding: spacing.md,
    marginBottom: spacing.sm,
    ...shadow.light,
  },
  alertCardUnread: {
    borderLeftWidth: 3,
    borderLeftColor: palette.warning,
  },
  alertHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  alertTypeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  alertIcon: {
    fontSize: 16,
    marginRight: 6,
  },
  alertType: {
    fontSize: fontSize.xs,
    color: palette.text.secondary,
    marginRight: spacing.sm,
  },
  alertLevelBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radius.small,
  },
  alertLevelText: {
    fontSize: fontSize.xs,
    color: palette.text.inverse,
    fontWeight: fontWeight.bold,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: palette.danger,
  },
  alertTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
    marginBottom: spacing.xxs,
  },
  alertTitleUnread: {
    fontWeight: fontWeight.bold,
  },
  alertContent: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
    lineHeight: 20,
    marginBottom: spacing.sm,
  },
  alertFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  alertTime: {
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
  },
  handledTag: {
    fontSize: fontSize.xs,
    color: palette.success,
    fontWeight: fontWeight.semibold,
  },
  emptyWrap: {
    alignItems: 'center',
    paddingTop: spacing.huge * 2,
  },
  emptyIcon: {
    fontSize: 56,
    marginBottom: spacing.md,
  },
  emptyText: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
    marginBottom: spacing.xxs,
  },
  emptySubtext: {
    fontSize: fontSize.sm,
    color: palette.text.tertiary,
  },
});
