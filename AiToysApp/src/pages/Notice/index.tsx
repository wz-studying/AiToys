/**
 * 预警通知页面
 */

import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  FlatList,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { EmptyState } from '@/components/common';
import { useAlertStore, useChildStore, alert } from '@/store';
import { getAlertTypeIcon, getAlertLevelColor } from '@/api/alert';
import type { AlertListItem } from '@/api/alert';

export default function NoticePage() {
  const router = useRouter();
  const { currentChild } = useChildStore();
  const {
    alerts,
    unreadCount,
    isLoading,
    fetchAlerts,
    markAsRead,
    markAsHandled,
    deleteAlert,
  } = useAlertStore();

  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadData();
  }, [currentChild]);

  const loadData = async () => {
    if (currentChild) {
      await fetchAlerts(currentChild.id);
    } else {
      await fetchAlerts();
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleMarkRead = async (alert: AlertListItem) => {
    if (!alert.isRead) {
      await markAsRead(alert.id);
    }
  };

  const handleMarkAllRead = async () => {
    for (const alert of alerts.filter(a => !a.isRead)) {
      await markAsRead(alert.id);
    }
  };

  const handleHandle = async (alert: AlertListItem) => {
    if (!alert.isHandled) {
      await markAsHandled(alert.id);
    }
  };

  const handleDelete = (item: AlertListItem) => {
    alert.confirm(
      '删除确认',
      '确定要删除这条预警吗？',
      async () => {
        await deleteAlert(item.id);
      }
    );
  };

  const renderAlert = ({ item }: { item: AlertListItem }) => (
    <TouchableOpacity
      style={[
        styles.alertCard,
        !item.isRead && styles.alertCardUnread,
      ]}
      onPress={() => handleMarkRead(item)}
      onLongPress={() => handleDelete(item)}
    >
      <View style={styles.alertIcon}>
        <Text style={styles.alertIconText}>{getAlertTypeIcon(item.alertType)}</Text>
      </View>
      <View style={styles.alertContent}>
        <View style={styles.alertHeader}>
          <View style={styles.alertTitleRow}>
            {!item.isRead && <View style={styles.unreadDot} />}
            <Text style={[
              styles.alertTitle,
              !item.isRead && styles.alertTitleUnread,
            ]}>
              {item.alertTitle}
            </Text>
          </View>
          <View style={[
            styles.levelBadge,
            { backgroundColor: getAlertLevelColor(item.alertLevel) + '20' }
          ]}>
            <Text style={[
              styles.levelText,
              { color: getAlertLevelColor(item.alertLevel) }
            ]}>
              {item.alertLevel === 1 ? '提示' : item.alertLevel === 2 ? '警告' : '严重'}
            </Text>
          </View>
        </View>
        <Text style={styles.alertBody} numberOfLines={2}>
          {item.alertContent}
        </Text>
        <View style={styles.alertFooter}>
          {item.childName && (
            <Text style={styles.alertChild}>{item.childName}</Text>
          )}
          <Text style={styles.alertTime}>
            {new Date(item.createdAt).toLocaleDateString('zh-CN')}
          </Text>
        </View>
        {!item.isHandled && (
          <TouchableOpacity
            style={styles.handleButton}
            onPress={() => handleHandle(item)}
          >
            <Text style={styles.handleButtonText}>标记已处理</Text>
          </TouchableOpacity>
        )}
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* 顶部导航 */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backText}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>预警通知</Text>
        {unreadCount > 0 ? (
          <TouchableOpacity onPress={handleMarkAllRead}>
            <Text style={styles.markAllText}>全部已读</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.placeholder} />
        )}
      </View>

      {/* 未读数提示 */}
      {unreadCount > 0 && (
        <View style={styles.unreadBanner}>
          <Text style={styles.unreadText}>
            有 {unreadCount} 条未读预警
          </Text>
        </View>
      )}

      <FlatList
        data={alerts}
        renderItem={renderAlert}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <EmptyState
            icon="🔔"
            title="暂无预警"
            description="孩子的健康状况良好，继续保持"
          />
        }
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E8E8E8',
  },
  backButton: {
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backText: {
    fontSize: 28,
    color: '#007AFF',
    fontWeight: '300',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: '#333',
  },
  markAllText: {
    fontSize: 14,
    color: '#007AFF',
  },
  placeholder: {
    width: 50,
  },
  unreadBanner: {
    backgroundColor: '#FFF8E1',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  unreadText: {
    fontSize: 13,
    color: '#FF9800',
  },
  listContent: {
    padding: 12,
    flexGrow: 1,
  },
  alertCard: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
  },
  alertCardUnread: {
    backgroundColor: '#F8F9FF',
  },
  alertIcon: {
    width: 38,
    height: 38,
    backgroundColor: '#F5F5F5',
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  alertIconText: {
    fontSize: 18,
  },
  alertContent: {
    flex: 1,
  },
  alertHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  alertTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  unreadDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#007AFF',
    marginRight: 5,
  },
  alertTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
    flex: 1,
  },
  alertTitleUnread: {
    fontWeight: '600',
  },
  levelBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    marginLeft: 6,
  },
  levelText: {
    fontSize: 10,
    fontWeight: '600',
  },
  alertBody: {
    fontSize: 13,
    color: '#666',
    lineHeight: 18,
    marginBottom: 4,
  },
  alertFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  alertChild: {
    fontSize: 11,
    color: '#007AFF',
  },
  alertTime: {
    fontSize: 11,
    color: '#999',
  },
  handleButton: {
    marginTop: 6,
    paddingVertical: 4,
    paddingHorizontal: 10,
    backgroundColor: '#E3F2FD',
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  handleButtonText: {
    fontSize: 11,
    color: '#007AFF',
    fontWeight: '500',
  },
});
