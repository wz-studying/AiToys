/**
 * SettingPage.tsx - 全部设置页面
 *
 * Phase 2 重构：从 profile.tsx 拆分出的全部设置页面
 * 包含：外观设置、通知设置、账号与安全、其他设置、注销账户
 *
 * 风格：暖色系（主色 #FF8A65）、圆润卡片、柔和阴影
 * 使用全局 theme 设计令牌（palette / radius / spacing / fontSize / shadow）
 */

import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useAuthStore } from '@/store';
import { useTheme } from '@/hooks/useTheme';
import {
  palette,
  radius,
  spacing,
  fontSize,
  fontWeight,
  shadow,
} from '@/styles/designTokens';

// ============== 外观设置 ==============

function AppearanceSection() {
  const router = useRouter();
  const theme = useTheme();
  const isDark = theme.theme.colors.background === '#121212' || theme.theme.colors.background === '#000000';

  const handleDarkMode = useCallback(() => {
    router.push('/themeSettings' as any);
  }, [router]);

  return (
    <View style={isDark ? darkStyles.section : styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={isDark ? darkStyles.sectionTitle : styles.sectionTitle}>🎨 外观设置</Text>
      </View>

      <View style={isDark ? darkStyles.menuCard : styles.menuCard}>
        <TouchableOpacity
          style={[styles.menuRow, styles.menuRowFirst]}
          activeOpacity={0.7}
          onPress={handleDarkMode}
        >
          <View style={[styles.menuIconWrap, { backgroundColor: '#1E1E1E' }]}>
            <Text style={styles.menuIcon}>🌙</Text>
          </View>
          <View style={styles.menuContent}>
            <Text style={isDark ? darkStyles.menuTitle : styles.menuTitle}>深色模式</Text>
            <Text style={isDark ? darkStyles.menuSubtitle : styles.menuSubtitle}>跟随系统 / 浅色 / 深色 / 定时自动切换</Text>
          </View>
          <View style={isDark ? darkStyles.menuBadge : styles.menuBadge}>
            <Text style={isDark ? darkStyles.menuBadgeText : styles.menuBadgeText}>跟随系统</Text>
          </View>
          <Text style={isDark ? darkStyles.menuChevron : styles.menuChevron}>›</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ============== 通知设置 ==============

function NotificationSection() {
  const router = useRouter();
  const theme = useTheme();
  const isDark = theme.theme.colors.background === '#121212' || theme.theme.colors.background === '#000000';

  const handleNotice = useCallback(() => {
    router.push('/pushNotification' as any);
  }, [router]);

  return (
    <View style={isDark ? darkStyles.section : styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={isDark ? darkStyles.sectionTitle : styles.sectionTitle}>🔔 通知设置</Text>
      </View>

      <View style={isDark ? darkStyles.menuCard : styles.menuCard}>
        <TouchableOpacity
          style={[styles.menuRow, styles.menuRowFirst]}
          activeOpacity={0.7}
          onPress={handleNotice}
        >
          <View style={[styles.menuIconWrap, { backgroundColor: '#FFF4E0' }]}>
            <Text style={styles.menuIcon}>🔔</Text>
          </View>
          <View style={styles.menuContent}>
            <Text style={isDark ? darkStyles.menuTitle : styles.menuTitle}>推送通知</Text>
            <Text style={isDark ? darkStyles.menuSubtitle : styles.menuSubtitle}>管理预警和提醒通知</Text>
          </View>
          <Text style={isDark ? darkStyles.menuChevron : styles.menuChevron}>›</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ============== 账号与安全 ==============

function AccountSection() {
  const router = useRouter();
  const { user, logout } = useAuthStore();
  const [loggingOut, setLoggingOut] = useState(false);
  const theme = useTheme();
  const isDark = theme.theme.colors.background === '#121212' || theme.theme.colors.background === '#000000';

  const accountDisplay = useMemo(() => {
    const phone = (user as any)?.phone as string | undefined;
    const email = (user as any)?.email as string | undefined;
    const username = (user as any)?.username as string | undefined;
    const raw = phone || email || username || '未登录';
    if (raw === '未登录') return raw;
    if (/^1\d{10}$/.test(raw)) {
      return raw.replace(/^(\d{3})\d{4}(\d{4})$/, '$1****$2');
    }
    const atIdx = raw.indexOf('@');
    if (atIdx > 2) {
      return `${raw.slice(0, 2)}****${raw.slice(atIdx)}`;
    }
    return raw;
  }, [user]);

  const handleMinorMode = useCallback(() => {
    router.push('/minorMode' as any);
  }, [router]);

  const handleSwitchAccount = useCallback(() => {
    router.push('/accountSwitch' as any);
  }, [router]);

  const handleChangePassword = useCallback(() => {
    router.push('/changePassword' as any);
  }, [router]);

  const handleLogout = useCallback(() => {
    // 复用 profile.tsx 原有逻辑
    const { alert } = require('@/store/useDialogStore');
    const { toast } = require('@/store/useToastStore');
    alert.confirm(
      '退出登录',
      '确定要退出当前账号吗？退出后需要重新登录。',
      async () => {
        setLoggingOut(true);
        try {
          await logout();
          toast.success('已退出登录');
          router.replace('/login' as any);
        } catch {
          toast.error('退出失败，请重试');
        } finally {
          setLoggingOut(false);
        }
      },
    );
  }, [logout, router]);

  return (
    <View style={isDark ? darkStyles.section : styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={isDark ? darkStyles.sectionTitle : styles.sectionTitle}>👤 账号与安全</Text>
      </View>

      <View style={isDark ? darkStyles.menuCard : styles.menuCard}>
        {/* 当前账号行 */}
        <View style={[styles.menuRow, styles.menuRowFirst]}>
          <View style={[styles.menuIconWrap, { backgroundColor: '#F5F3EF' }]}>
            <Text style={styles.menuIcon}>📱</Text>
          </View>
          <View style={styles.menuContent}>
            <Text style={isDark ? darkStyles.menuTitle : styles.menuTitle}>当前账号</Text>
          </View>
          <Text style={isDark ? darkStyles.menuValue : styles.menuValue}>{accountDisplay}</Text>
        </View>

        <View style={isDark ? darkStyles.menuDivider : styles.menuDivider} />

        {/* 未成年人模式 */}
        <TouchableOpacity
          style={styles.menuRow}
          activeOpacity={0.7}
          onPress={handleMinorMode}
        >
          <View style={[styles.menuIconWrap, { backgroundColor: '#E8F5E9' }]}>
            <Text style={styles.menuIcon}>🛡️</Text>
          </View>
          <View style={styles.menuContent}>
            <Text style={isDark ? darkStyles.menuTitle : styles.menuTitle}>未成年人模式</Text>
            <Text style={isDark ? darkStyles.menuSubtitle : styles.menuSubtitle}>为孩子提供安全的聊天环境</Text>
          </View>
          <Text style={isDark ? darkStyles.menuChevron : styles.menuChevron}>›</Text>
        </TouchableOpacity>

        <View style={isDark ? darkStyles.menuDivider : styles.menuDivider} />

        {/* 切换账号 */}
        <TouchableOpacity
          style={styles.menuRow}
          activeOpacity={0.7}
          onPress={handleSwitchAccount}
        >
          <View style={[styles.menuIconWrap, { backgroundColor: '#FFF4E0' }]}>
            <Text style={styles.menuIcon}>🔁</Text>
          </View>
          <View style={styles.menuContent}>
            <Text style={isDark ? darkStyles.menuTitle : styles.menuTitle}>切换账号</Text>
            <Text style={isDark ? darkStyles.menuSubtitle : styles.menuSubtitle}>切换到其他已登录账号</Text>
          </View>
          <Text style={isDark ? darkStyles.menuChevron : styles.menuChevron}>›</Text>
        </TouchableOpacity>

        <View style={isDark ? darkStyles.menuDivider : styles.menuDivider} />

        {/* 修改密码 */}
        <TouchableOpacity
          style={styles.menuRow}
          activeOpacity={0.7}
          onPress={handleChangePassword}
        >
          <View style={[styles.menuIconWrap, { backgroundColor: '#FFF0F4' }]}>
            <Text style={styles.menuIcon}>🔒</Text>
          </View>
          <View style={styles.menuContent}>
            <Text style={isDark ? darkStyles.menuTitle : styles.menuTitle}>修改密码</Text>
            <Text style={isDark ? darkStyles.menuSubtitle : styles.menuSubtitle}>定期更换密码更安全</Text>
          </View>
          <Text style={isDark ? darkStyles.menuChevron : styles.menuChevron}>›</Text>
        </TouchableOpacity>

        <View style={isDark ? darkStyles.menuDivider : styles.menuDivider} />

        {/* 退出登录 */}
        <TouchableOpacity
          style={[styles.menuRow, styles.menuRowLast]}
          activeOpacity={0.7}
          onPress={handleLogout}
          disabled={loggingOut}
        >
          <View style={[styles.menuIconWrap, { backgroundColor: '#FFF0F0' }]}>
            <Text style={styles.menuIcon}>🚪</Text>
          </View>
          <View style={styles.menuContent}>
            <Text style={[isDark ? darkStyles.menuTitle : styles.menuTitle, styles.menuTitleDanger]}>
              退出登录
            </Text>
            <Text style={isDark ? darkStyles.menuSubtitle : styles.menuSubtitle}>退出当前账号</Text>
          </View>
          {loggingOut ? (
            <ActivityIndicator size="small" color={palette.danger} />
          ) : (
            <Text style={[isDark ? darkStyles.menuChevron : styles.menuChevron, styles.menuChevronDanger]}>
              ›
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ============== 其他设置 ==============

function OthersSection() {
  const router = useRouter();
  const theme = useTheme();
  const isDark = theme.theme.colors.background === '#121212' || theme.theme.colors.background === '#000000';

  const handleUserAgreement = useCallback(() => {
    router.push('/agreement?type=user' as any);
  }, [router]);

  const handlePrivacy = useCallback(() => {
    router.push('/agreement?type=privacy' as any);
  }, [router]);

  const handleAbout = useCallback(() => {
    router.push('/about' as any);
  }, [router]);

  const handleHelp = useCallback(() => {
    router.push('/help' as any);
  }, [router]);

  return (
    <View style={isDark ? darkStyles.section : styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={isDark ? darkStyles.sectionTitle : styles.sectionTitle}>📄 其他设置</Text>
      </View>

      <View style={isDark ? darkStyles.menuCard : styles.menuCard}>
        {/* 用户协议 */}
        <TouchableOpacity
          style={[styles.menuRow, styles.menuRowFirst]}
          activeOpacity={0.7}
          onPress={handleUserAgreement}
        >
          <View style={[styles.menuIconWrap, { backgroundColor: '#EBF4FB' }]}>
            <Text style={styles.menuIcon}>📄</Text>
          </View>
          <View style={styles.menuContent}>
            <Text style={isDark ? darkStyles.menuTitle : styles.menuTitle}>用户协议</Text>
            <Text style={isDark ? darkStyles.menuSubtitle : styles.menuSubtitle}>使用条款与服务说明</Text>
          </View>
          <Text style={isDark ? darkStyles.menuChevron : styles.menuChevron}>›</Text>
        </TouchableOpacity>

        <View style={isDark ? darkStyles.menuDivider : styles.menuDivider} />

        {/* 隐私协议 */}
        <TouchableOpacity
          style={styles.menuRow}
          activeOpacity={0.7}
          onPress={handlePrivacy}
        >
          <View style={[styles.menuIconWrap, { backgroundColor: '#E8F5E9' }]}>
            <Text style={styles.menuIcon}>🛡️</Text>
          </View>
          <View style={styles.menuContent}>
            <Text style={isDark ? darkStyles.menuTitle : styles.menuTitle}>隐私协议</Text>
            <Text style={isDark ? darkStyles.menuSubtitle : styles.menuSubtitle}>了解我们如何保护您的隐私</Text>
          </View>
          <Text style={isDark ? darkStyles.menuChevron : styles.menuChevron}>›</Text>
        </TouchableOpacity>

        <View style={isDark ? darkStyles.menuDivider : styles.menuDivider} />

        {/* 关于我们 */}
        <TouchableOpacity
          style={styles.menuRow}
          activeOpacity={0.7}
          onPress={handleAbout}
        >
          <View style={[styles.menuIconWrap, { backgroundColor: '#F3EFF9' }]}>
            <Text style={styles.menuIcon}>ℹ️</Text>
          </View>
          <View style={styles.menuContent}>
            <Text style={isDark ? darkStyles.menuTitle : styles.menuTitle}>关于我们</Text>
            <Text style={isDark ? darkStyles.menuSubtitle : styles.menuSubtitle}>了解 AiToys 团队</Text>
          </View>
          <Text style={isDark ? darkStyles.menuChevron : styles.menuChevron}>›</Text>
        </TouchableOpacity>

        <View style={isDark ? darkStyles.menuDivider : styles.menuDivider} />

        {/* 帮助中心 */}
        <TouchableOpacity
          style={[styles.menuRow, styles.menuRowLast]}
          activeOpacity={0.7}
          onPress={handleHelp}
        >
          <View style={[styles.menuIconWrap, { backgroundColor: '#F5F3EF' }]}>
            <Text style={styles.menuIcon}>❓</Text>
          </View>
          <View style={styles.menuContent}>
            <Text style={isDark ? darkStyles.menuTitle : styles.menuTitle}>帮助中心</Text>
            <Text style={isDark ? darkStyles.menuSubtitle : styles.menuSubtitle}>常见问题与使用指南</Text>
          </View>
          <Text style={isDark ? darkStyles.menuChevron : styles.menuChevron}>›</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ============== 注销账户 ==============

function DeactivateSection() {
  const router = useRouter();
  const theme = useTheme();
  const isDark = theme.theme.colors.background === '#121212' || theme.theme.colors.background === '#000000';

  const handlePress = useCallback(() => {
    try {
      router.push('/deleteAccount' as any);
    } catch (e) {
      // eslint-disable-next-line no-console
      console.warn('[DeactivateSection] navigate failed:', e);
    }
  }, [router]);

  return (
    <View style={isDark ? darkStyles.section : styles.section}>
      <TouchableOpacity
        activeOpacity={0.7}
        style={isDark ? darkStyles.deactivateButton : styles.deactivateButton}
        onPress={handlePress}
      >
        <Text style={styles.deactivateText}>🗑️ 注销账户</Text>
      </TouchableOpacity>
    </View>
  );
}

// ============== 主页面 ==============

export default function SettingPage() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const isDark = theme.theme.colors.background === '#121212' || theme.theme.colors.background === '#000000';

  return (
    <View style={[styles.container, { backgroundColor: isDark ? '#0F0F0F' : palette.bg.page }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'light-content'} />

      {/* 顶部标题栏 */}
      <View style={[styles.topBar, { paddingTop: insets.top + spacing.sm, backgroundColor: isDark ? '#1A1A1A' : palette.brand }]}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back() as any} hitSlop={8}>
          <Text style={styles.backBtnText}>‹</Text>
        </TouchableOpacity>
        <Text style={[styles.topTitle, { color: '#FFFFFF' }]}>⚙️ 全部设置</Text>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + spacing.xxxl },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* ① 外观设置 */}
        <AppearanceSection />

        {/* ② 通知设置 */}
        <NotificationSection />

        {/* ③ 账号与安全 */}
        <AccountSection />

        {/* ④ 其他设置 */}
        <OthersSection />

        {/* ⑤ 注销账户 */}
        <DeactivateSection />

        {/* 版本号 */}
        <Text style={isDark ? darkStyles.versionText : styles.versionText}>版本 v2.1.3</Text>
      </ScrollView>
    </View>
  );
}

// ============== 样式 ==============

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },

  // ===== 顶部标题栏 =====
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
    borderBottomLeftRadius: radius.large,
    borderBottomRightRadius: radius.large,
  },
  backBtn: {
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backBtnText: {
    fontSize: 32,
    color: '#FFFFFF',
    fontWeight: '300',
    lineHeight: 34,
  },
  topTitle: {
    flex: 1,
    fontSize: fontSize.display,
    fontWeight: fontWeight.bold,
    textAlign: 'center',
  },

  // ===== 通用 Section =====
  section: {
    marginBottom: spacing.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  sectionTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: palette.text.primary,
  },

  // ===== 通用菜单卡片 =====
  menuCard: {
    backgroundColor: palette.bg.card,
    borderRadius: radius.large,
    overflow: 'hidden',
    ...shadow.light,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  menuRowFirst: {},
  menuRowLast: {},
  menuIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  menuIcon: {
    fontSize: 18,
  },
  menuContent: {
    flex: 1,
  },
  menuTitle: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.medium,
    color: palette.text.primary,
    marginBottom: 1,
  },
  menuTitleDanger: {
    color: palette.danger,
  },
  menuSubtitle: {
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
  },
  menuValue: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
    fontWeight: fontWeight.medium,
  },
  menuChevron: {
    fontSize: fontSize.xl,
    color: palette.text.tertiary,
    marginLeft: spacing.sm,
  },
  menuChevronDanger: {
    color: palette.danger,
  },
  menuDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: palette.gray[200],
    marginLeft: spacing.md + 36 + spacing.md,
  },
  menuBadge: {
    backgroundColor: palette.brandLight,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
    borderRadius: radius.small,
    marginRight: spacing.sm,
  },
  menuBadgeText: {
    fontSize: fontSize.xs,
    color: palette.brand,
    fontWeight: fontWeight.semibold,
  },

  // ===== 注销按钮 =====
  deactivateButton: {
    alignItems: 'center',
    paddingVertical: spacing.md,
    backgroundColor: palette.bg.card,
    borderRadius: radius.large,
    ...shadow.light,
  },
  deactivateText: {
    fontSize: fontSize.base,
    color: palette.danger,
    fontWeight: fontWeight.semibold,
  },

  // ===== 底部版权 =====
  versionText: {
    textAlign: 'center',
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
    marginTop: spacing.lg,
    marginBottom: spacing.md,
  },
});

// 深色模式样式
const darkStyles = StyleSheet.create({
  section: {
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: '#F5F5F5',
  },

  menuCard: {
    backgroundColor: '#1A1A1A',
    borderRadius: radius.large,
    overflow: 'hidden',
    ...shadow.light,
  },
  menuDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#3D3D3D',
    marginLeft: spacing.md + 36 + spacing.md,
  },
  menuTitle: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.medium,
    color: '#F5F5F5',
    marginBottom: 1,
  },
  menuSubtitle: {
    fontSize: fontSize.xs,
    color: '#6B7280',
  },
  menuChevron: {
    fontSize: fontSize.xl,
    color: '#6B7280',
    marginLeft: spacing.sm,
  },
  menuValue: {
    fontSize: fontSize.sm,
    color: '#9CA3AF',
    fontWeight: fontWeight.medium,
  },
  menuBadge: {
    backgroundColor: '#2A1A10',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
    borderRadius: radius.small,
    marginRight: spacing.sm,
  },
  menuBadgeText: {
    fontSize: fontSize.xs,
    color: palette.brand,
    fontWeight: fontWeight.semibold,
  },

  deactivateButton: {
    alignItems: 'center',
    paddingVertical: spacing.md,
    backgroundColor: '#1A1A1A',
    borderRadius: radius.large,
    ...shadow.light,
  },

  versionText: {
    textAlign: 'center',
    fontSize: fontSize.xs,
    color: '#6B7280',
    marginTop: spacing.lg,
    marginBottom: spacing.md,
  },
});
