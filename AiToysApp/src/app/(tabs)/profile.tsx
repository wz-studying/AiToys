/**
 * 我的 Tab
 */

import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthStore, useChildStore, useAlertStore, usePointsStore, alert } from '@/store';
import { toastInfo, toastWarning } from '@/utils';
import { palette, radius, spacing, fontSize, fontWeight, shadow } from '@/styles/designTokens';
import { AlertBanner } from '@/components/common/AlertBanner';

export default function ProfileScreen() {
  const router = useRouter();
  const { user, isLoggedIn, initialize, logout, deactivateAccount } = useAuthStore();
  const { children, fetchChildren } = useChildStore();
  const { alerts, fetchAlerts } = useAlertStore();
  const { account: pointsAccount, fetchAccount: fetchPoints } = usePointsStore();

  const [unread, setUnread] = useState(0);
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    initialize();
  }, []);

  useEffect(() => {
    if (isLoggedIn) {
      fetchChildren();
      fetchAlerts();
    }
  }, [isLoggedIn]);

  useEffect(() => {
    setUnread(alerts.filter(a => !a.isRead).length);
  }, [alerts]);

  // 加载积分
  useEffect(() => {
    if (children.length > 0) {
      fetchPoints(children[0].id);
    }
  }, [children]);

  // 退出登录
  const handleLogout = () => {
    setShowSettings(false);
        alert.confirm('退出登录', '确定要退出当前账号吗？', async () => {
          await logout();
          router.replace('/Login');
        });
  };

  // 注销账号
  const handleDeactivate = () => {
    setShowSettings(false);
        alert.confirm('注销账号', '注销后将删除您的所有数据，且无法恢复。确定要注销吗？', async () => {
          const ok = await deactivateAccount();
          if (ok) {
            router.replace('/Login');
          }
        });
  };

  // 设置菜单
  const settingsMenuItems = [
    {
      icon: '🔑',
      title: '修改密码',
      onPress: () => {
        setShowSettings(false);
        router.push('/ChangePassword');
      },
    },
    {
      icon: '🔔',
      title: '通知设置',
      onPress: () => {
        setShowSettings(false);
        toastInfo('通知设置功能开发中，敬请期待');
      },
    },
    {
      icon: '📄',
      title: '用户协议',
      onPress: () => {
        setShowSettings(false);
        alert.confirm('用户协议', '《AiToys 用户服务协议》\n\n服务条款内容...', () => {});
      },
    },
    {
      icon: '🔒',
      title: '隐私政策',
      onPress: () => {
        setShowSettings(false);
        alert.confirm('隐私政策', '《AiToys 隐私政策》\n\n我们如何收集和使用您的信息...', () => {});
      },
    },
    {
      icon: '💡',
      title: '意见反馈',
      onPress: () => {
        setShowSettings(false);
        router.push('/Feedback');
      },
    },
    {
      icon: '📱',
      title: '版本号',
      subtitle: 'v1.0.0',
      onPress: () => {},
    },
    {
      icon: '🚪',
      title: '退出登录',
      onPress: handleLogout,
      danger: true,
    },
    {
      icon: '🗑️',
      title: '注销账号',
      onPress: handleDeactivate,
      danger: true,
    },
  ];

  // 主菜单列表
  const menuItems = [
    {
      icon: '⭐',
      title: '我的积分',
      subTitle: `可用 ${pointsAccount?.availablePoints ?? 0} 积分`,
      route: '/points',
    },
    {
      icon: '👶',
      title: '儿童管理',
      subTitle: `${children.length} 个档案`,
      route: '/ChildManage',
    },
    {
      icon: '📱',
      title: '我的设备',
      subTitle: '绑定/解绑设备',
      route: '/DeviceBind',
    },
    {
      icon: '📊',
      title: '成长周报',
      subTitle: '查看本周数据',
      route: '/reports/weekly',
    },
    {
      icon: '🏅',
      title: '勋章墙',
      subTitle: '已解锁成就',
      route: '/MedalWall',
    },
    {
      icon: '🔔',
      title: '预警通知',
      subTitle: unread > 0 ? `${unread} 条未读` : '暂无未读',
      route: '/alerts',
      badge: unread,
    },
  ];

  // 渲染"预警通知"菜单项：当有未读时，在标题下方嵌入统一 AlertBanner（inline 变体），
  // 这样无论首页还是我的页面，预警内容来源完全一致
  const renderMenuItem = (item: typeof menuItems[number], index: number) => {
    const isAlertItem = item.route === '/alerts';
    return (
      <View key={index}>
        <TouchableOpacity
          style={styles.menuItem}
          onPress={() => router.push(item.route as any)}
        >
          <Text style={styles.menuIcon}>{item.icon}</Text>
          <View style={styles.menuContent}>
            <Text style={styles.menuTitle}>{item.title}</Text>
            <Text style={styles.menuSubTitle}>{item.subTitle}</Text>
          </View>
          {item.badge && item.badge > 0 ? (
            <View style={styles.menuBadge}>
              <Text style={styles.menuBadgeText}>{item.badge > 99 ? '99+' : item.badge}</Text>
            </View>
          ) : (
            <Text style={styles.menuArrow}>›</Text>
          )}
        </TouchableOpacity>
        {isAlertItem ? <AlertBanner variant="inline" /> : null}
      </View>
    );
  };

  if (!isLoggedIn) {
    return (
      <View style={styles.container}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.notLoggedCard}>
            <Text style={styles.notLoggedEmoji}>👋</Text>
            <Text style={styles.notLoggedTitle}>欢迎使用 AiToys</Text>
            <Text style={styles.notLoggedDesc}>登录后可管理儿童档案和设备</Text>
            <TouchableOpacity
              style={styles.loginButton}
              onPress={() => router.push('/Login')}
            >
              <Text style={styles.loginButtonText}>登录 / 注册</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* 用户卡片 */}
        <TouchableOpacity
          style={styles.userCard}
          onPress={() => router.push('/ProfileCenter')}
        >
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>👤</Text>
          </View>
          <View style={styles.userInfo}>
            <Text style={styles.userName}>{user?.nickname || user?.username || '用户'}</Text>
            <Text style={styles.userMeta}>@{user?.username}</Text>
          </View>
          <Text style={styles.menuArrow}>›</Text>
        </TouchableOpacity>

        {/* 数据统计卡片 */}
        <View style={styles.statsCard}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{children.length}</Text>
            <Text style={styles.statLabel}>儿童档案</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>
              {children.reduce((sum, c) => sum + (c.boundDevices || 0), 0)}
            </Text>
            <Text style={styles.statLabel}>绑定设备</Text>
          </View>
        </View>

        {/* 菜单列表 */}
        <View style={styles.menuList}>
          {menuItems.map((item, index) => renderMenuItem(item, index))}

          {/* 分隔 */}
          <View style={styles.menuDivider} />

          {/* 设置入口 */}
          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => setShowSettings(true)}
          >
            <Text style={styles.menuIcon}>⚙️</Text>
            <View style={styles.menuContent}>
              <Text style={styles.menuTitle}>设置</Text>
              <Text style={styles.menuSubTitle}>账号与安全</Text>
            </View>
            <Text style={styles.menuArrow}>›</Text>
          </TouchableOpacity>
        </View>

        {/* 版本信息 */}
        <Text style={styles.version}>AiToys v1.0.0</Text>
      </ScrollView>

      {/* 设置弹窗 */}
      <Modal
        visible={showSettings}
        transparent
        animationType="slide"
        onRequestClose={() => setShowSettings(false)}
      >
        <TouchableOpacity
          style={styles.settingsOverlay}
          activeOpacity={1}
          onPress={() => setShowSettings(false)}
        >
          <View style={styles.settingsSheet}>
            <View style={styles.settingsHandle} />
            <Text style={styles.settingsTitle}>设置</Text>
            {settingsMenuItems.map((item) => (
              <TouchableOpacity
                key={item.title}
                style={styles.settingsItem}
                onPress={item.onPress}
              >
                <Text style={styles.settingsIcon}>{item.icon}</Text>
                <View style={styles.settingsItemContent}>
                  <Text
                    style={[styles.settingsText, item.danger && styles.dangerText]}
                  >
                    {item.title}
                  </Text>
                  {item.subtitle ? (
                    <Text style={styles.settingsSubtitle}>{item.subtitle}</Text>
                  ) : null}
                </View>
                {!item.subtitle && (
                  <Text style={styles.settingsArrow}>›</Text>
                )}
              </TouchableOpacity>
            ))}
            <TouchableOpacity
              style={styles.settingsCancelBtn}
              onPress={() => setShowSettings(false)}
            >
              <Text style={styles.settingsCancelText}>取消</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: palette.bg.page,
  },
  scrollContent: {
    padding: spacing.md,
    paddingBottom: 80,
  },
  notLoggedCard: {
    backgroundColor: palette.bg.card,
    borderRadius: radius.largeCard,
    padding: spacing.xl,
    alignItems: 'center',
    marginTop: spacing.md,
    ...shadow.medium,
  },
  notLoggedEmoji: {
    fontSize: 56,
    marginBottom: spacing.md,
  },
  notLoggedTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
    marginBottom: spacing.xs,
  },
  notLoggedDesc: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
    marginBottom: spacing.lg,
    textAlign: 'center',
  },
  loginButton: {
    backgroundColor: palette.primary,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.pill,
  },
  loginButtonText: {
    color: palette.text.inverse,
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
  },

  // 用户卡片
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.bg.card,
    borderRadius: radius.largeCard,
    padding: spacing.md,
    marginBottom: spacing.md,
    ...shadow.light,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: palette.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  avatarText: {
    fontSize: 28,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: palette.text.primary,
    marginBottom: spacing.xxs,
  },
  userMeta: {
    fontSize: fontSize.sm,
    color: palette.text.tertiary,
  },
  menuArrow: {
    fontSize: 22,
    color: palette.text.tertiary,
    fontWeight: '300',
  },

  // 统计卡片
  statsCard: {
    flexDirection: 'row',
    backgroundColor: palette.bg.card,
    borderRadius: radius.largeCard,
    padding: spacing.md,
    marginBottom: spacing.md,
    ...shadow.light,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statDivider: {
    width: 1,
    backgroundColor: palette.border.light,
    alignSelf: 'stretch',
  },
  statValue: {
    fontSize: fontSize.xxl,
    fontWeight: fontWeight.bold,
    color: palette.text.primary,
    marginBottom: spacing.xxs,
  },
  statLabel: {
    fontSize: fontSize.sm,
    color: palette.text.tertiary,
  },

  // 菜单列表
  menuList: {
    backgroundColor: palette.bg.card,
    borderRadius: radius.largeCard,
    overflow: 'hidden',
    ...shadow.light,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: palette.border.light,
  },
  menuIcon: {
    fontSize: 22,
    marginRight: spacing.sm,
  },
  menuContent: {
    flex: 1,
  },
  menuTitle: {
    fontSize: fontSize.md,
    color: palette.text.primary,
    fontWeight: fontWeight.medium,
  },
  menuSubTitle: {
    fontSize: fontSize.sm,
    color: palette.text.tertiary,
    marginTop: 2,
  },
  menuDivider: {
    height: spacing.xs,
    backgroundColor: palette.bg.subtle,
  },
  menuBadge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: palette.danger,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    marginLeft: spacing.xs,
  },
  menuBadgeText: {
    color: palette.text.inverse,
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
  },
  version: {
    textAlign: 'center',
    fontSize: fontSize.sm,
    color: palette.text.tertiary,
    marginTop: spacing.xl,
    marginBottom: 80,
  },

  // 设置弹窗
  settingsOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  settingsSheet: {
    backgroundColor: palette.bg.card,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: spacing.md,
    paddingBottom: spacing.xl,
  },
  settingsHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: palette.border.default,
    alignSelf: 'center',
    marginBottom: spacing.md,
  },
  settingsTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  settingsItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: palette.border.light,
  },
  settingsItemContent: {
    flex: 1,
  },
  settingsIcon: {
    fontSize: 22,
    marginRight: spacing.sm,
  },
  settingsText: {
    fontSize: fontSize.md,
    color: palette.text.primary,
    fontWeight: fontWeight.medium,
  },
  settingsSubtitle: {
    fontSize: fontSize.sm,
    color: palette.text.tertiary,
    marginTop: 2,
  },
  settingsArrow: {
    fontSize: 18,
    color: palette.text.tertiary,
    fontWeight: '300',
  },
  dangerText: {
    color: palette.danger,
  },
  settingsCancelBtn: {
    marginTop: spacing.sm,
    paddingVertical: spacing.md,
    backgroundColor: palette.bg.subtle,
    borderRadius: radius.card,
    alignItems: 'center',
  },
  settingsCancelText: {
    fontSize: fontSize.md,
    color: palette.text.secondary,
    fontWeight: fontWeight.semibold,
  },
});
