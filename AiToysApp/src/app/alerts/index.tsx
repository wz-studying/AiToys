/**
 * 预警通知列表页
 * 显示所有预警记录，支持筛选、下拉刷新、分页
 */

import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useChildStore } from '@/store';
import { alertApi, type AlertListItem, type AlertLevel } from '@/api/alert';
import { getAlertTypeLabel, getAlertTypeIcon, getAlertLevelColor } from '@/api/alert';
import { SkeletonCard } from '@/components/common/Skeleton';

const FILTER_TABS = [
  { key: 'all', label: '全部' },
  { key: 'unread', label: '未读' },
  { key: 'read', label: '已读' },
];

const mockAlerts: AlertListItem[] = [
  {
    id: 1,
    childId: 1,
    deviceId: 1,
    childName: '小明',
    alertType: 'POSTURE_WARNING',
    alertLevel: 2,
    alertTitle: '不良姿态提醒',
    alertContent: '检测到孩子弯腰驼背，已持续2分钟',
    isRead: false,
    isHandled: false,
    createdAt: '2026-07-23T15:30:00',
  },
  {
    id: 2,
    childId: 1,
    deviceId: 1,
    childName: '小明',
    alertType: 'LONG_SESSION',
    alertLevel: 1,
    alertTitle: '使用超时提醒',
    alertContent: '已连续使用设备超过30分钟，建议休息一下',
    isRead: false,
    isHandled: false,
    createdAt: '2026-07-23T14:20:00',
  },
  {
    id: 3,
    childId: 1,
    deviceId: 1,
    childName: '小明',
    alertType: 'HABIT_MISSING',
    alertLevel: 2,
    alertTitle: '习惯打卡提醒',
    alertContent: '今日「睡前阅读」习惯还未完成，记得打卡哦',
    isRead: true,
    isHandled: false,
    createdAt: '2026-07-22T20:00:00',
  },
  {
    id: 4,
    childId: 1,
    deviceId: 1,
    childName: '小明',
    alertType: 'DEVICE_OFFLINE',
    alertLevel: 1,
    alertTitle: '设备离线通知',
    alertContent: '小玩偶已断开连接，请检查设备电量或网络',
    isRead: true,
    isHandled: true,
    createdAt: '2026-07-22T10:15:00',
  },
  {
    id: 5,
    childId: 1,
    deviceId: 1,
    childName: '小明',
    alertType: 'EMOTIONAL_CHANGE',
    alertLevel: 2,
    alertTitle: '情绪变化提醒',
    alertContent: '连续3天情绪低落，建议多关注孩子心理状态',
    isRead: false,
    isHandled: false,
    createdAt: '2026-07-21T18:30:00',
  },
];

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

interface AlertItemProps {
  item: AlertListItem;
  onPress: () => void;
}

function AlertItem({ item, onPress }: AlertItemProps) {
  const levelColor = getAlertLevelColor(item.alertLevel as AlertLevel);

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
      </View>
    </TouchableOpacity>
  );
}

export default function AlertsPage() {
  const router = useRouter();
  const { currentChild } = useChildStore();

  const [filter, setFilter] = useState<'all' | 'unread' | 'read'>('all');
  const [alerts, setAlerts] = useState<AlertListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  const fetchAlerts = useCallback(async (isRefresh = false) => {
    if (!currentChild) return;

    try {
      const params: any = { childId: currentChild.id };
      if (filter === 'unread') params.isRead = false;
      if (filter === 'read') params.isRead = true;

      const res: any = await alertApi.getAlerts(params);
      const list: AlertListItem[] = res?.data?.list || res?.list || [];

      if (isRefresh) {
        setAlerts(list);
      } else {
        setAlerts(isRefresh ? list : [...alerts, ...list]);
      }
      setHasMore(list.length >= 10);
    } catch (e) {
      console.warn('[Alerts] fetch error, using mock data', e);
      let filtered = [...mockAlerts];
      if (filter === 'unread') filtered = filtered.filter(a => !a.isRead);
      if (filter === 'read') filtered = filtered.filter(a => a.isRead);

      if (isRefresh) {
        setAlerts(filtered);
      } else {
        setAlerts(filtered);
      }
      setHasMore(false);
    }
  }, [currentChild, filter]);

  useEffect(() => {
    setLoading(true);
    setPage(1);
    fetchAlerts(true).finally(() => setLoading(false));
  }, [filter]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setPage(1);
    fetchAlerts(true).finally(() => setRefreshing(false));
  }, [fetchAlerts]);

  const onEndReached = useCallback(() => {
    if (!hasMore || loading) return;
    setPage(p => p + 1);
    fetchAlerts(false);
  }, [hasMore, loading, fetchAlerts]);

  const handleAlertPress = useCallback((alert: AlertListItem) => {
    router.push(`/alerts/${alert.id}`);
  }, [router]);

  const renderItem = useCallback(({ item }: { item: AlertListItem }) => (
    <AlertItem item={item} onPress={() => handleAlertPress(item)} />
  ), [handleAlertPress]);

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

  const renderFooter = () => {
    if (!hasMore || alerts.length === 0) return null;
    return (
      <View style={styles.footer}>
        <ActivityIndicator size="small" color="#9AA3B2" />
        <Text style={styles.footerText}>加载中...</Text>
      </View>
    );
  };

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
        {FILTER_TABS.map(tab => (
          <TouchableOpacity
            key={tab.key}
            style={[styles.filterTab, filter === tab.key && styles.filterTabActive]}
            onPress={() => setFilter(tab.key as any)}
          >
            <Text style={[styles.filterTabText, filter === tab.key && styles.filterTabTextActive]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* 预警列表 */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <SkeletonCard count={4} />
        </View>
      ) : (
        <FlatList
          data={alerts}
          renderItem={renderItem}
          keyExtractor={item => String(item.id)}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          onEndReached={onEndReached}
          onEndReachedThreshold={0.3}
          ListEmptyComponent={renderEmpty}
          ListFooterComponent={renderFooter}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F2F4F7',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  backBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backBtnText: {
    fontSize: 28,
    color: '#0F172A',
    fontWeight: '300',
    marginTop: -2,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: '#0F172A',
  },
  headerRight: {
    width: 36,
  },
  filterBar: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  filterTab: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 16,
    marginRight: 8,
    backgroundColor: '#F3F4F6',
  },
  filterTabActive: {
    backgroundColor: '#007AFF',
  },
  filterTabText: {
    fontSize: 14,
    color: '#6B7280',
  },
  filterTabTextActive: {
    color: '#fff',
    fontWeight: '600',
  },
  listContent: {
    padding: 16,
    paddingBottom: 24,
  },
  alertItem: {
    flexDirection: 'row',
    backgroundColor: '#fff',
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
    color: '#fff',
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
    color: '#0F172A',
  },
  alertTitleUnread: {
    fontWeight: '600',
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#007AFF',
    marginLeft: 8,
  },
  alertText: {
    fontSize: 13,
    color: '#6B7280',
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
    color: '#9AA3B2',
  },
  alertType: {
    fontSize: 12,
    color: '#9AA3B2',
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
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
    color: '#0F172A',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#6B7280',
  },
  loadingContainer: {
    flex: 1,
    padding: 16,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
  },
  footerText: {
    fontSize: 14,
    color: '#9AA3B2',
    marginLeft: 8,
  },
});

function getAlertLevelLabel(level: AlertLevel): string {
  switch (level) {
    case 1: return '提示';
    case 2: return '警告';
    case 3: return '严重';
    default: return '未知';
  }
}
