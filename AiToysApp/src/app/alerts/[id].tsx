/**
 * 预警详情页
 * 显示单条预警完整信息，支持标记已读
 */

import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { alertApi, type AlertListItem, type AlertLevel } from '@/api/alert';
import {
  getAlertTypeLabel,
  getAlertTypeIcon,
  getAlertLevelColor,
} from '@/api/alert';

const mockAlert: AlertListItem = {
  id: 1,
  childId: 1,
  deviceId: 1,
  childName: '小明',
  alertType: 'POSTURE_WARNING',
  alertLevel: 2,
  alertTitle: '不良姿态提醒',
  alertContent: '检测到孩子弯腰驼背，已持续2分钟。请及时提醒孩子保持正确坐姿，保护脊椎健康。',
  isRead: false,
  isHandled: false,
  createdAt: '2026-07-23T15:30:00',
};

function formatDateTime(dateStr: string): string {
  const date = new Date(dateStr);
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日 ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
}

export default function AlertDetailPage() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [alert, setAlert] = useState<AlertListItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [marking, setMarking] = useState(false);

  useEffect(() => {
    fetchAlertDetail();
  }, [id]);

  const fetchAlertDetail = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const res: any = await alertApi.getAlert(Number(id));
      const data: AlertListItem = res?.data || res;
      if (data) {
        setAlert(data);
      } else {
        // 使用mock数据
        setAlert({ ...mockAlert, id: Number(id) });
      }
    } catch (e) {
      console.warn('[AlertDetail] fetch error', e);
      setAlert({ ...mockAlert, id: Number(id) });
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsRead = useCallback(async () => {
    if (!alert || alert.isRead) return;

    setMarking(true);
    try {
      await alertApi.markAsRead(alert.id);
      setAlert(prev => prev ? { ...prev, isRead: true } : null);
      Alert.alert('提示', '已标记为已读');
    } catch (e) {
      console.error('[AlertDetail] mark read error', e);
      Alert.alert('错误', '标记失败，请稍后重试');
    } finally {
      setMarking(false);
    }
  }, [alert]);

  const handleMarkAsHandled = useCallback(async () => {
    if (!alert) return;

    setMarking(true);
    try {
      await alertApi.markAsHandled(alert.id);
      setAlert(prev => prev ? { ...prev, isHandled: true } : null);
      Alert.alert('提示', '已标记为已处理');
    } catch (e) {
      console.error('[AlertDetail] mark handled error', e);
      Alert.alert('错误', '操作失败，请稍后重试');
    } finally {
      setMarking(false);
    }
  }, [alert]);

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <Text style={styles.backBtnText}>‹</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>预警详情</Text>
          <View style={styles.headerRight} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
        </View>
      </View>
    );
  }

  if (!alert) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <Text style={styles.backBtnText}>‹</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>预警详情</Text>
          <View style={styles.headerRight} />
        </View>
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>🔔</Text>
          <Text style={styles.emptyText}>预警不存在或已被删除</Text>
        </View>
      </View>
    );
  }

  const levelColor = getAlertLevelColor(alert.alertLevel as AlertLevel);

  return (
    <View style={styles.container}>
      {/* 顶部导航栏 */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backBtnText}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>预警详情</Text>
        <View style={styles.headerRight} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* 预警图标和标题 */}
        <View style={styles.titleSection}>
          <View style={[styles.iconContainer, { backgroundColor: levelColor + '20' }]}>
            <Text style={styles.icon}>{getAlertTypeIcon(alert.alertType)}</Text>
          </View>
          <View style={[styles.levelBadge, { backgroundColor: levelColor }]}>
            <Text style={styles.levelText}>{getAlertLevelLabel(alert.alertLevel as AlertLevel)}</Text>
          </View>
          <Text style={styles.alertTitle}>{alert.alertTitle}</Text>
        </View>

        {/* 基本信息卡片 */}
        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>预警类型</Text>
            <Text style={styles.infoValue}>{getAlertTypeLabel(alert.alertType)}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>发生时间</Text>
            <Text style={styles.infoValue}>{formatDateTime(alert.createdAt)}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>处理状态</Text>
            <View style={styles.statusContainer}>
              <View style={[styles.statusDot, {
                backgroundColor: alert.isHandled ? '#34C759' : alert.isRead ? '#FF9500' : '#FF3B30'
              }]} />
              <Text style={styles.statusText}>
                {alert.isHandled ? '已处理' : alert.isRead ? '已读' : '未读'}
              </Text>
            </View>
          </View>
          {alert.childName && (
            <>
              <View style={styles.divider} />
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>关联孩子</Text>
                <Text style={styles.infoValue}>{alert.childName}</Text>
              </View>
            </>
          )}
        </View>

        {/* 预警内容 */}
        <View style={styles.contentCard}>
          <Text style={styles.contentTitle}>预警内容</Text>
          <Text style={styles.contentText}>{alert.alertContent}</Text>
        </View>

        {/* 处理记录 */}
        {(alert.isRead || alert.isHandled || alert.readAt || alert.handledAt) && (
          <View style={styles.recordCard}>
            <Text style={styles.recordTitle}>处理记录</Text>
            {alert.readAt && (
              <View style={styles.recordItem}>
                <Text style={styles.recordIcon}>📖</Text>
                <View style={styles.recordContent}>
                  <Text style={styles.recordAction}>已读</Text>
                  <Text style={styles.recordTime}>{formatDateTime(alert.readAt)}</Text>
                </View>
              </View>
            )}
            {alert.handledAt && (
              <View style={styles.recordItem}>
                <Text style={styles.recordIcon}>✓</Text>
                <View style={styles.recordContent}>
                  <Text style={styles.recordAction}>已处理</Text>
                  <Text style={styles.recordTime}>{formatDateTime(alert.handledAt)}</Text>
                </View>
              </View>
            )}
          </View>
        )}

        {/* 操作按钮 */}
        <View style={styles.actionContainer}>
          {!alert.isRead && (
            <TouchableOpacity
              style={[styles.actionBtn, styles.readBtn]}
              onPress={handleMarkAsRead}
              disabled={marking}
            >
              {marking ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={styles.actionBtnText}>标记已读</Text>
              )}
            </TouchableOpacity>
          )}
          {!alert.isHandled && (
            <TouchableOpacity
              style={[styles.actionBtn, styles.handleBtn]}
              onPress={handleMarkAsHandled}
              disabled={marking}
            >
              {marking ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={styles.actionBtnText}>标记已处理</Text>
              )}
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

function getAlertLevelLabel(level: AlertLevel): string {
  switch (level) {
    case 1: return '提示';
    case 2: return '警告';
    case 3: return '严重';
    default: return '未知';
  }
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
  scroll: {
    padding: 16,
    paddingBottom: 40,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 16,
    color: '#6B7280',
  },
  titleSection: {
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    marginBottom: 16,
  },
  iconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  icon: {
    fontSize: 32,
  },
  levelBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 12,
  },
  levelText: {
    fontSize: 12,
    color: '#fff',
    fontWeight: '600',
  },
  alertTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0F172A',
    textAlign: 'center',
  },
  infoCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  infoLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
  infoValue: {
    fontSize: 14,
    color: '#0F172A',
    fontWeight: '500',
  },
  divider: {
    height: 1,
    backgroundColor: '#F3F4F6',
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  statusText: {
    fontSize: 14,
    color: '#0F172A',
    fontWeight: '500',
  },
  contentCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  contentTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#0F172A',
    marginBottom: 12,
  },
  contentText: {
    fontSize: 14,
    color: '#4B5563',
    lineHeight: 22,
  },
  recordCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  recordTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#0F172A',
    marginBottom: 12,
  },
  recordItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  recordIcon: {
    fontSize: 16,
    marginRight: 12,
  },
  recordContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  recordAction: {
    fontSize: 14,
    color: '#0F172A',
  },
  recordTime: {
    fontSize: 12,
    color: '#9AA3B2',
  },
  actionContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  actionBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  readBtn: {
    backgroundColor: '#007AFF',
  },
  handleBtn: {
    backgroundColor: '#34C759',
  },
  actionBtnText: {
    fontSize: 16,
    color: '#fff',
    fontWeight: '600',
  },
});
