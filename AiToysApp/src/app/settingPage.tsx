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
import { useSemanticColors } from '@/styles/useThemedStyles';
import { getSemanticColors } from '@/styles/semanticTokens';
import {
   radius, spacing, fontSize, fontWeight,
  shadow,
} from '@/styles/designTokens';

// 明暗共用一套结构，只切换语义色
function useSettingStyles() {
  const { isDark } = useTheme();
  return useMemo(() => makeSettingStyles(isDark), [isDark]);
}

// ============== 外观设置 ==============

function AppearanceSection() {
  const tint = useSemanticColors();
  const router = useRouter();
  const styles = useSettingStyles();

  const handleDarkMode = useCallback(() => {
    router.push('/themeSettings');
  }, [router]);

  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>🎨 外观设置</Text>
      </View>

      <View style={styles.menuCard}>
        <TouchableOpacity
          style={[styles.menuRow, styles.menuRowFirst]}
          activeOpacity={0.7}
          onPress={handleDarkMode}
        >
          <View style={[styles.menuIconWrap, { backgroundColor: tint.cardAlt }]}>
            <Text style={styles.menuIcon}>🌙</Text>
          </View>
          <View style={styles.menuContent}>
            <Text style={styles.menuTitle}>深色模式</Text>
            <Text style={styles.menuSubtitle}>跟随系统 / 浅色 / 深色 / 定时自动切换</Text>
          </View>
          <View style={styles.menuBadge}>
            <Text style={styles.menuBadgeText}>跟随系统</Text>
          </View>
          <Text style={styles.menuChevron}>›</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ============== 通知设置 ==============

function NotificationSection() {
  const tint = useSemanticColors();
  const router = useRouter();
  const styles = useSettingStyles();

  const handleNotice = useCallback(() => {
    router.push('/pushNotification');
  }, [router]);

  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>🔔 通知设置</Text>
      </View>

      <View style={styles.menuCard}>
        <TouchableOpacity
          style={[styles.menuRow, styles.menuRowFirst]}
          activeOpacity={0.7}
          onPress={handleNotice}
        >
          <View style={[styles.menuIconWrap, { backgroundColor: tint.warningTint }]}>
            <Text style={styles.menuIcon}>🔔</Text>
          </View>
          <View style={styles.menuContent}>
            <Text style={styles.menuTitle}>推送通知</Text>
            <Text style={styles.menuSubtitle}>管理预警和提醒通知</Text>
          </View>
          <Text style={styles.menuChevron}>›</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ============== 账号与安全 ==============

function AccountSection() {
  const tint = useSemanticColors();
  const router = useRouter();
  const { user, logout } = useAuthStore();
  const [loggingOut, setLoggingOut] = useState(false);
  const styles = useSettingStyles();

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
    router.push('/minorMode');
  }, [router]);

  const handleSwitchAccount = useCallback(() => {
    router.push('/accountSwitch');
  }, [router]);

  const handleChangePassword = useCallback(() => {
    router.push('/changePassword');
  }, [router]);

  const handleLogout = useCallback(() => {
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
          router.replace('/login');
        } catch {
          toast.error('退出失败，请重试');
        } finally {
          setLoggingOut(false);
        }
      },
    );
  }, [logout, router]);

  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>👤 账号与安全</Text>
      </View>

      <View style={styles.menuCard}>
        <View style={[styles.menuRow, styles.menuRowFirst]}>
          <View style={[styles.menuIconWrap, { backgroundColor: tint.cardAlt }]}>
            <Text style={styles.menuIcon}>📱</Text>
          </View>
          <View style={styles.menuContent}>
            <Text style={styles.menuTitle}>当前账号</Text>
          </View>
          <Text style={styles.menuValue}>{accountDisplay}</Text>
        </View>

        <View style={styles.menuDivider} />

        <TouchableOpacity
          style={styles.menuRow}
          activeOpacity={0.7}
          onPress={handleMinorMode}
        >
          <View style={[styles.menuIconWrap, { backgroundColor: tint.tints.green }]}>
            <Text style={styles.menuIcon}>🛡️</Text>
          </View>
          <View style={styles.menuContent}>
            <Text style={styles.menuTitle}>未成年人模式</Text>
            <Text style={styles.menuSubtitle}>为孩子提供安全的聊天环境</Text>
          </View>
          <Text style={styles.menuChevron}>›</Text>
        </TouchableOpacity>

        <View style={styles.menuDivider} />

        <TouchableOpacity
          style={styles.menuRow}
          activeOpacity={0.7}
          onPress={handleSwitchAccount}
        >
          <View style={[styles.menuIconWrap, { backgroundColor: tint.warningTint }]}>
            <Text style={styles.menuIcon}>🔁</Text>
          </View>
          <View style={styles.menuContent}>
            <Text style={styles.menuTitle}>切换账号</Text>
            <Text style={styles.menuSubtitle}>切换到其他已登录账号</Text>
          </View>
          <Text style={styles.menuChevron}>›</Text>
        </TouchableOpacity>

        <View style={styles.menuDivider} />

        <TouchableOpacity
          style={styles.menuRow}
          activeOpacity={0.7}
          onPress={handleChangePassword}
        >
          <View style={[styles.menuIconWrap, { backgroundColor: tint.dangerTint }]}>
            <Text style={styles.menuIcon}>🔒</Text>
          </View>
          <View style={styles.menuContent}>
            <Text style={styles.menuTitle}>修改密码</Text>
            <Text style={styles.menuSubtitle}>定期更换密码更安全</Text>
          </View>
          <Text style={styles.menuChevron}>›</Text>
        </TouchableOpacity>

        <View style={styles.menuDivider} />

        <TouchableOpacity
          style={[styles.menuRow, styles.menuRowLast]}
          activeOpacity={0.7}
          onPress={handleLogout}
          disabled={loggingOut}
        >
          <View style={[styles.menuIconWrap, { backgroundColor: tint.dangerTint }]}>
            <Text style={styles.menuIcon}>🚪</Text>
          </View>
          <View style={styles.menuContent}>
            <Text style={[styles.menuTitle, styles.menuTitleDanger]}>
              退出登录
            </Text>
            <Text style={styles.menuSubtitle}>退出当前账号</Text>
          </View>
          {loggingOut ? (
            <ActivityIndicator size="small" color={styles.dangerColor.color} />
          ) : (
            <Text style={[styles.menuChevron, styles.menuChevronDanger]}>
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
  const tint = useSemanticColors();
  const router = useRouter();
  const styles = useSettingStyles();

  const handleUserAgreement = useCallback(() => {
    router.push('/agreement?type=user');
  }, [router]);

  const handlePrivacy = useCallback(() => {
    router.push('/agreement?type=privacy');
  }, [router]);

  const handleAbout = useCallback(() => {
    router.push('/about');
  }, [router]);

  const handleHelp = useCallback(() => {
    router.push('/help');
  }, [router]);

  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>📄 其他设置</Text>
      </View>

      <View style={styles.menuCard}>
        <TouchableOpacity
          style={[styles.menuRow, styles.menuRowFirst]}
          activeOpacity={0.7}
          onPress={handleUserAgreement}
        >
          <View style={[styles.menuIconWrap, { backgroundColor: tint.infoTint }]}>
            <Text style={styles.menuIcon}>📄</Text>
          </View>
          <View style={styles.menuContent}>
            <Text style={styles.menuTitle}>用户协议</Text>
            <Text style={styles.menuSubtitle}>使用条款与服务说明</Text>
          </View>
          <Text style={styles.menuChevron}>›</Text>
        </TouchableOpacity>

        <View style={styles.menuDivider} />

        <TouchableOpacity
          style={styles.menuRow}
          activeOpacity={0.7}
          onPress={handlePrivacy}
        >
          <View style={[styles.menuIconWrap, { backgroundColor: tint.tints.green }]}>
            <Text style={styles.menuIcon}>🛡️</Text>
          </View>
          <View style={styles.menuContent}>
            <Text style={styles.menuTitle}>隐私协议</Text>
            <Text style={styles.menuSubtitle}>了解我们如何保护您的隐私</Text>
          </View>
          <Text style={styles.menuChevron}>›</Text>
        </TouchableOpacity>

        <View style={styles.menuDivider} />

        <TouchableOpacity
          style={styles.menuRow}
          activeOpacity={0.7}
          onPress={handleAbout}
        >
          <View style={[styles.menuIconWrap, { backgroundColor: tint.cardAlt }]}>
            <Text style={styles.menuIcon}>ℹ️</Text>
          </View>
          <View style={styles.menuContent}>
            <Text style={styles.menuTitle}>关于我们</Text>
            <Text style={styles.menuSubtitle}>了解 AiToys 团队</Text>
          </View>
          <Text style={styles.menuChevron}>›</Text>
        </TouchableOpacity>

        <View style={styles.menuDivider} />

        <TouchableOpacity
          style={[styles.menuRow, styles.menuRowLast]}
          activeOpacity={0.7}
          onPress={handleHelp}
        >
          <View style={[styles.menuIconWrap, { backgroundColor: tint.cardAlt }]}>
            <Text style={styles.menuIcon}>❓</Text>
          </View>
          <View style={styles.menuContent}>
            <Text style={styles.menuTitle}>帮助中心</Text>
            <Text style={styles.menuSubtitle}>常见问题与使用指南</Text>
          </View>
          <Text style={styles.menuChevron}>›</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ============== 注销账户 ==============

function DeactivateSection() {
  const router = useRouter();
  const styles = useSettingStyles();

  const handlePress = useCallback(() => {
    router.push('/deleteAccount');
  }, [router]);

  return (
    <View style={styles.section}>
      <TouchableOpacity
        activeOpacity={0.7}
        style={styles.deactivateButton}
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
  const styles = useSettingStyles();

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      <View style={[styles.topBar, { paddingTop: insets.top + spacing.sm }]}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} hitSlop={8}>
          <Text style={styles.backBtnText}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.topTitle}>⚙️ 全部设置</Text>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + spacing.xxxl },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <AppearanceSection />
        <NotificationSection />
        <AccountSection />
        <OthersSection />
        <DeactivateSection />

        <Text style={styles.versionText}>版本 v2.1.3</Text>
      </ScrollView>
    </View>
  );
}

// ============== 样式 ==============

function makeSettingStyles(isDark: boolean) {
  const c = getSemanticColors(isDark);

  return StyleSheet.create({
    dangerColor: { color: c.danger },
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
      backgroundColor: isDark ? c.card : c.brand,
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
      color: c.textInverse,
      fontWeight: '300',
      lineHeight: 34,
    },
    topTitle: {
      flex: 1,
      fontSize: fontSize.display,
      fontWeight: fontWeight.bold,
      color: c.textInverse,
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
      color: c.textPrimary,
    },

    // ===== 通用菜单卡片 =====
    menuCard: {
      backgroundColor: c.card,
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
      color: c.textPrimary,
      marginBottom: 1,
    },
    menuTitleDanger: {
      color: c.danger,
    },
    menuSubtitle: {
      fontSize: fontSize.xs,
      color: c.textTertiary,
    },
    menuValue: {
      fontSize: fontSize.sm,
      color: c.textSecondary,
      fontWeight: fontWeight.medium,
    },
    menuChevron: {
      fontSize: fontSize.xl,
      color: c.textTertiary,
      marginLeft: spacing.sm,
    },
    menuChevronDanger: {
      color: c.danger,
    },
    menuDivider: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: c.divider,
      marginLeft: spacing.md + 36 + spacing.md,
    },
    menuBadge: {
      backgroundColor: c.brandTint,
      paddingHorizontal: spacing.sm,
      paddingVertical: spacing.xxs,
      borderRadius: radius.small,
      marginRight: spacing.sm,
    },
    menuBadgeText: {
      fontSize: fontSize.xs,
      color: c.brandText,
      fontWeight: fontWeight.semibold,
    },

    // ===== 注销按钮 =====
    deactivateButton: {
      alignItems: 'center',
      paddingVertical: spacing.md,
      backgroundColor: c.card,
      borderRadius: radius.large,
      ...shadow.light,
    },
    deactivateText: {
      fontSize: fontSize.base,
      color: c.danger,
      fontWeight: fontWeight.semibold,
    },

    // ===== 底部版权 =====
    versionText: {
      textAlign: 'center',
      fontSize: fontSize.xs,
      color: c.textTertiary,
      marginTop: spacing.lg,
      marginBottom: spacing.md,
    },
  });
}
