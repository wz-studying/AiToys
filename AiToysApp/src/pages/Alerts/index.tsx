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
  Alert as RNAlert,
} from 'react-native';
import { useChildStore } from '@/store';
import { alertApi, getAlertTypeLabel, getAlertTypeIcon, getAlertLevelColor } from '@/api/alert';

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
      const list = res?.data || res?.list || [];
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
    RNAlert.alert('删除预警', '确定要删除这条预警吗？', [
      { text: '取消', style: 'cancel' },
      {
        text: '删除',
        style: 'destructive',
        onPress: async () => {
          try {
            await alertApi.deleteAlert(alertId);
            setAlerts((prev) => prev.filter((a) => a.id !== alertId));
          } catch (error) {
            console.error('[Alerts] deleteAlert error:', error);
          }
        },
      },
    ]);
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

    RNAlert.alert(
      alert.alertTitle,
      `${alert.alertContent}\n\n类型：${getAlertTypeLabel(alert.alertType as any)}\n时间：${new Date(alert.createdAt).toLocaleString('zh-CN')}`,
      [
        { text: '关闭', style: 'cancel' },
        !alert.isHandled
          ? {
              text: '标记已处理',
              onPress: () => handleMarkAsHandled(alert.id),
            }
          : { text: '已处理', style: 'cancel' },
      ]
    );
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
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>🔔</Text>
            <Text style={styles.emptyText}>暂无预警通知</Text>
            <Text style={styles.emptySubtext}>孩子的状态一切正常</Text>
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
    backgroundColor: '#F5F5F5',
  },
  scrollContent: {
    padding: 12,
    paddingBottom: 24,
  },
  filterBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  filterGroup: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 4,
  },
  filterBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  filterBtnActive: {
    backgroundColor: '#007AFF',
  },
  filterBtnText: {
    fontSize: 13,
    color: '#666',
  },
  filterBtnTextActive: {
    color: '#fff',
    fontWeight: '600',
  },
  markAllText: {
    fontSize: 13,
    color: '#007AFF',
    fontWeight: '500',
  },
  alertCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
  },
  alertCardUnread: {
    borderLeftWidth: 3,
    borderLeftColor: '#FF9500',
  },
  alertHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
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
    fontSize: 12,
    color: '#666',
    marginRight: 8,
  },
  alertLevelBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  alertLevelText: {
    fontSize: 10,
    color: '#fff',
    fontWeight: '600',
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FF3B30',
  },
  alertTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333',
    marginBottom: 6,
  },
  alertTitleUnread: {
    fontWeight: '700',
  },
  alertContent: {
    fontSize: 13,
    color: '#666',
    lineHeight: 20,
    marginBottom: 8,
  },
  alertFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  alertTime: {
    fontSize: 12,
    color: '#999',
  },
  handledTag: {
    fontSize: 11,
    color: '#34C759',
    fontWeight: '600',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyIcon: {
    fontSize: 56,
    marginBottom: 12,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
  },
});
