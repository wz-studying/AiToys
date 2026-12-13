
import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useAlertStore, useChildStore } from '@/store';
import { alertApi, type AlertLevel } from '@/api/alertApi';
import {
  getAlertTypeLabel,
  getAlertTypeIcon,
  getAlertLevelColor,
} from '@/api/alertApi';
import { type SemanticColors } from '@/styles/semanticTokens';
import { createThemedStyles, useSemanticColors } from '@/styles/useThemedStyles';

/** 习惯类预警：可触发「去完成」按钮跳转到今日打卡页 */
const HABIT_RELATED_TYPES = new Set(['HABIT_MISSING', 'POSTURE_WARNING']);

function formatDateTime(dateStr: string): string {
  const date = new Date(dateStr);
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日 ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
}

function getAlertLevelLabel(level: AlertLevel): string {
  switch (level) {
    case 1: return '提示';
    case 2: return '警告';
    case 3: return '严重';
    default: return '未知';
  }
}

export default function AlertDetailPage() {
  const styles = useStyles();
  const c = useSemanticColors();

  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { currentChild } = useChildStore();
  const alerts = useAlertStore((s) => s.alerts);
  const markAsRead = useAlertStore((s) => s.markAsRead);
  const markAsHandled = useAlertStore((s) => s.markAsHandled);
  const fetchAlerts = useAlertStore((s) => s.fetchAlerts);
  const [loading, setLoading] = useState(false);
  const [marking, setMarking] = useState(false);

  const alert = useMemo(
    () => alerts.find((a) => String(a.id) === String(id)) ?? null,
    [alerts, id],
  );

  const refreshDetail = useCallback(async () => {
    if (!currentChild) return;
    setLoading(true);
    try {
      await fetchAlerts(currentChild.id);
    } finally {
      setLoading(false);
    }
  }, [currentChild, fetchAlerts]);

  const handleMarkAsRead = useCallback(async () => {
    if (!alert || alert.isRead) return;
    setMarking(true);
    try {
      await markAsRead(alert.id);
    } finally {
      setMarking(false);
    }
  }, [alert, markAsRead]);

  const handleMarkAsHandled = useCallback(async () => {
    if (!alert) return;
    setMarking(true);
    try {
      await markAsHandled(alert.id);
    } finally {
      setMarking(false);
    }
  }, [alert, markAsHandled]);

  const handleComplete = useCallback(() => {
    if (!alert) return;
    router.push({
      pathname: '/habit',
      params: { fromAlertId: String(alert.id) },
    } as any);
  }, [alert, router]);

  if (loading && !alert) {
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
          <ActivityIndicator size="large" color={c.info} />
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
          <TouchableOpacity style={styles.retryBtn} onPress={refreshDetail}>
            <Text style={styles.retryBtnText}>重新加载</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const levelColor = getAlertLevelColor(alert.alertLevel as AlertLevel);
  const canComplete = HABIT_RELATED_TYPES.has(alert.alertType) && !alert.isHandled;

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
                backgroundColor: alert.isHandled ? c.success : alert.isRead ? c.warning : c.danger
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

        {/* 「去完成」按钮：习惯类预警且未完成时显示 */}
        {canComplete ? (
          <TouchableOpacity
            style={styles.completeBtn}
            onPress={handleComplete}
            activeOpacity={0.85}
          >
            <Text style={styles.completeBtnEmoji}>✅</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.completeBtnTitle}>去完成</Text>
              <Text style={styles.completeBtnSubtitle}>跳转今日打卡页，完成任务 +10 分</Text>
            </View>
            <Text style={styles.completeBtnArrow}>›</Text>
          </TouchableOpacity>
        ) : null}

        {/* 处理记录 */}
        {(alert.isRead || alert.isHandled || alert.readAt || alert.handledAt) ? (
          <View style={styles.recordCard}>
            <Text style={styles.recordTitle}>处理记录</Text>
            {alert.readAt ? (
              <View style={styles.recordItem}>
                <Text style={styles.recordIcon}>📖</Text>
                <View style={styles.recordContent}>
                  <Text style={styles.recordAction}>已读</Text>
                  <Text style={styles.recordTime}>{formatDateTime(alert.readAt)}</Text>
                </View>
              </View>
            ) : null}
            {alert.handledAt ? (
              <View style={styles.recordItem}>
                <Text style={styles.recordIcon}>✓</Text>
                <View style={styles.recordContent}>
                  <Text style={styles.recordAction}>已处理</Text>
                  <Text style={styles.recordTime}>{formatDateTime(alert.handledAt)}</Text>
                </View>
              </View>
            ) : null}
          </View>
        ) : null}

        {/* 操作按钮 */}
        <View style={styles.actionContainer}>
          {!alert.isRead ? (
            <TouchableOpacity
              style={[styles.actionBtn, styles.readBtn]}
              onPress={handleMarkAsRead}
              disabled={marking}
            >
              {marking ? (
                <ActivityIndicator size="small" color={c.textInverse} />
              ) : (
                <Text style={styles.actionBtnText}>标记已读</Text>
              )}
            </TouchableOpacity>
          ) : null}
          {!alert.isHandled ? (
            <TouchableOpacity
              style={[styles.actionBtn, styles.handleBtn]}
              onPress={handleMarkAsHandled}
              disabled={marking}
            >
              {marking ? (
                <ActivityIndicator size="small" color={c.textInverse} />
              ) : (
                <Text style={styles.actionBtnText}>标记已处理</Text>
              )}
            </TouchableOpacity>
          ) : null}
        </View>
      </ScrollView>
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
    color: c.textSecondary,
    marginBottom: 16,
  },
  retryBtn: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: c.info,
  },
  retryBtnText: {
    color: c.textInverse,
    fontSize: 14,
    fontWeight: '600',
  },
  titleSection: {
    alignItems: 'center',
    backgroundColor: c.card,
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
    color: c.textInverse,
    fontWeight: '600',
  },
  alertTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: c.textPrimary,
    textAlign: 'center',
  },
  infoCard: {
    backgroundColor: c.card,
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
    color: c.textSecondary,
  },
  infoValue: {
    fontSize: 14,
    color: c.textPrimary,
    fontWeight: '500',
  },
  divider: {
    height: 1,
    backgroundColor: c.divider,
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
    color: c.textPrimary,
    fontWeight: '500',
  },
  contentCard: {
    backgroundColor: c.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  contentTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: c.textPrimary,
    marginBottom: 12,
  },
  contentText: {
    fontSize: 14,
    color: c.textSecondary,
    lineHeight: 22,
  },
  // 「去完成」按钮
  completeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.warning,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 14,
    marginBottom: 16,
  },
  completeBtnEmoji: {
    fontSize: 24,
    marginRight: 12,
  },
  completeBtnTitle: {
    color: c.textInverse,
    fontSize: 16,
    fontWeight: '700',
  },
  completeBtnSubtitle: {
    color: c.textOnBrandMuted,
    fontSize: 12,
    marginTop: 2,
  },
  completeBtnArrow: {
    color: c.textInverse,
    fontSize: 22,
    fontWeight: '300',
  },
  recordCard: {
    backgroundColor: c.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  recordTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: c.textPrimary,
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
    color: c.textPrimary,
  },
  recordTime: {
    fontSize: 12,
    color: c.textTertiary,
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
    backgroundColor: c.info,
  },
  handleBtn: {
    backgroundColor: c.success,
  },
  actionBtnText: {
    fontSize: 16,
    color: c.textInverse,
    fontWeight: '600',
  },
});

const useStyles = createThemedStyles(makeStyles);
