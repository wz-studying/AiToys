/**
 * AlertBanner
 *
 * 统一预警横幅（首页中部 / 我的页面 / 其他位置均使用同一组件）
 * - 数据源：useAlertStore（单点真相）
 * - 显示：最新一条未读预警的标题 + 类型图标 + 级别色条
 * - 行为：点击跳转 /alerts 列表（ListItem 形式复用）
 * - 变体：
 *    - 'full'   默认在首页中部使用的"带图标 + 文字 + 箭头"完整版
 *    - 'inline' 我的页面菜单项使用的紧凑版
 */

import React, { useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
  StyleProp,
  ViewStyle,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAlertStore, selectLatestUnread } from '@/store/useAlertStore';
import {
  getAlertTypeIcon,
  getAlertLevelColor,
} from '@/api/alertApi';
import type { AlertListItem, AlertLevel } from '@/api/alertApi';

export type AlertBannerVariant = 'full' | 'inline';

interface Props {
  variant?: AlertBannerVariant;
  style?: StyleProp<ViewStyle>;
  onPress?: (latest: AlertListItem | null) => void;
}

export function AlertBanner({ variant = 'full', style, onPress }: Props) {
  const router = useRouter();
  const alerts = useAlertStore((s) => s.alerts);
  const unreadCount = useAlertStore((s) => s.unreadCount);
  const latest = useMemo(() => selectLatestUnread(alerts), [alerts]);

  if (unreadCount <= 0) return null;

  const handlePress = () => {
    if (onPress) {
      onPress(latest);
      return;
    }
    if (latest) {
      router.push(`/alerts/${latest.id}` as any);
    } else {
      router.push('/alerts' as any);
    }
  };

  if (variant === 'inline') {
    return (
      <TouchableOpacity
        activeOpacity={0.85}
        style={[styles.inline, style]}
        onPress={handlePress}
      >
        <View style={styles.inlineIconBox}>
          <Text style={styles.inlineIcon}>
            {latest ? getAlertTypeIcon(latest.alertType) : '🔔'}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.inlineTitle} numberOfLines={1}>
            {latest?.alertTitle ?? '您有新的预警'}
          </Text>
          <Text style={styles.inlineSubtitle} numberOfLines={1}>
            {latest?.alertContent ?? '点击查看预警详情'}
          </Text>
        </View>
        <View style={styles.inlineBadge}>
          <Text style={styles.inlineBadgeText}>
            {unreadCount > 99 ? '99+' : unreadCount}
          </Text>
        </View>
      </TouchableOpacity>
    );
  }

  // variant === 'full'：首页中部横幅
  const levelColor = latest
    ? getAlertLevelColor(latest.alertLevel as AlertLevel)
    : '#FF9500';

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      style={[styles.full, { borderLeftColor: levelColor }, style]}
      onPress={handlePress}
    >
      <View style={styles.fullIconBox}>
        <Text style={styles.fullIcon}>
          {latest ? getAlertTypeIcon(latest.alertType) : '⚠️'}
        </Text>
      </View>
      <View style={styles.fullBody}>
        <View style={styles.fullTopRow}>
          <Text style={styles.fullTitle} numberOfLines={1}>
            {latest?.alertTitle ?? '您有新的预警'}
          </Text>
          <View style={[styles.fullUnreadDot, { backgroundColor: levelColor }]}>
            <Text style={styles.fullUnreadDotText}>
              {unreadCount > 9 ? '9+' : unreadCount}
            </Text>
          </View>
        </View>
        <Text style={styles.fullContent} numberOfLines={2}>
          {latest?.alertContent ?? '点击查看详情'}
        </Text>
      </View>
      <Text style={[styles.fullArrow, { color: levelColor }]}>›</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  // ========== full（首页中部横幅）==========
  full: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF8EC',
    marginHorizontal: 16,
    marginBottom: 12,
    padding: 12,
    borderRadius: 12,
    borderLeftWidth: 4,
    ...Platform.select({
      web: { boxShadow: '0 2px 6px rgba(15, 23, 42, 0.06)' },
      default: {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 4,
        elevation: 2,
      },
    }),
  },
  fullIconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 149, 0, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  fullIcon: { fontSize: 20 },
  fullBody: { flex: 1 },
  fullTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  fullTitle: {
    flex: 1,
    fontSize: 14,
    color: '#0F172A',
    fontWeight: '700',
    marginRight: 6,
  },
  fullUnreadDot: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullUnreadDotText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
  },
  fullContent: {
    fontSize: 12,
    color: '#7A4A00',
    lineHeight: 18,
  },
  fullArrow: {
    fontSize: 22,
    fontWeight: '300',
    marginLeft: 6,
  },

  // ========== inline（我的页面菜单项内部）==========
  inline: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF8EC',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    marginTop: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#FF9500',
  },
  inlineIconBox: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 149, 0, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  inlineIcon: { fontSize: 16 },
  inlineTitle: {
    fontSize: 13,
    color: '#0F172A',
    fontWeight: '600',
  },
  inlineSubtitle: {
    fontSize: 11,
    color: '#7A4A00',
    marginTop: 2,
  },
  inlineBadge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#FF3B30',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    marginLeft: 8,
  },
  inlineBadgeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '700',
  },
});
