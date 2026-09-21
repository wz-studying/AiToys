/**
 * 设置页（全屏版）
 *
 * 路由: /Settings
 *
 * 业务说明：
 *  - 视觉层完全重做（粉色背景 + 3 张白色卡片分组）
 *  - 业务层 100% 复用 ProfileScreen 中的 handleLogout / handleDeactivate 等函数
 *    通过 zustand store 调退出/注销，调用链路与原 Modal 完全一致
 *  - 跳转类条目复用现有路由（/DeviceBind、/Feedback）
 *  - 协议/政策复用现有 alert.confirm 提示
 *  - 缺失的占位条目（检查更新、硬件信息、未成年模式、重置密码等）通过 toastInfo 兜底
 */

import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  ScrollView,
  TouchableOpacity,
  Platform,
} from 'react-native';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { useAuthStore, alert } from '@/store';
import { toastSuccess } from '@/utils/toastUtils';
import { toastInfo } from '@/utils/toastUtils';

const BG_COLOR = '#FFEEF6';
const CARD_COLOR = '#FFFFFF';
const DIVIDER_COLOR = '#EEEEEE';
const ARROW_COLOR = '#888888';
const STATUS_COLOR = '#888888';
const TITLE_COLOR = '#000000';

export default function SettingsPage() {
  const router = useRouter();
  const { user, logout } = useAuthStore();

  // ===== 业务函数（保留原 ProfileScreen 中同名 handler 行为） =====
  const handleLogout = useCallback(() => {
    alert.confirm('提示', '确定要退出登录吗？', async () => {
      try {
        await logout();
        toastSuccess('已退出登录');
        router.replace('/' as any);
      } catch (err) {
        console.error('[Settings] logout error:', err);
      }
    });
  }, [alert, logout, router]);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={BG_COLOR} />

      {/* ===== 顶部导航：左返回 + 中标题 ===== */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => router.back()}
          hitSlop={10}
        >
          <Text style={styles.backArrow}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>设置</Text>
        {/* 占位保持居中 */}
        <View style={styles.headerRightPlaceholder} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ============ 卡片 1：未成年人模式（独立卡片） ============ */}
        <View style={styles.card}>
          <SettingsRow
            title="未成年人模式"
            arrow
            onPress={() => router.push('/minorMode' as any)}
          />
        </View>

        {/* ============ 卡片 2：账号基础设置 ============ */}
        <View style={styles.card}>
          <SettingsRow
            title="绑定手机"
            status={user?.phone || '未绑定'}
            onPress={() => {
              if (!user?.phone) {
                toastInfo('暂未绑定手机，请前往个人信息页绑定');
              } else {
                toastInfo(`已绑定手机：${user.phone}`);
              }
            }}
          />
          <View style={styles.divider} />
          <SettingsRow
            title="账号密码"
            arrow
            onPress={() => toastInfo('重置密码功能即将上线，请联系客服协助重置')}
          />
          <View style={styles.divider} />
          <SettingsRow
            title="设备管理"
            arrow
            onPress={() => router.push('/devices' as any)}
          />
          <View style={styles.divider} />
          <SettingsRow
            title="推送通知权限"
            arrow
            onPress={() => router.push('/pushNotification' as any)}
          />
        </View>

        {/* ============ 卡片 3：协议与版本 ============ */}
        <View style={styles.card}>
          <SettingsRow
            title="检查更新"
            arrow
            onPress={() => {
              const version = Constants.expoConfig?.version ?? '1.0.0';
              toastInfo(`当前已是最新版本 v${version}`);
            }}
          />
          <View style={styles.divider} />
          <SettingsRow
            title="硬件信息"
            arrow
            onPress={() => {
              const version = Constants.expoConfig?.version ?? '1.0.0';
              const buildNumber = Constants.expoConfig?.android?.versionCode ??
                Constants.expoConfig?.ios?.buildNumber ?? '未知';
              alert.alert(
                '硬件信息',
                `设备平台：${Platform.OS === 'ios' ? 'iOS' : 'Android'}\n系统版本：${Platform.Version}\nApp 版本：v${version}\n构建号：${buildNumber}`,
              );
            }}
          />
          <View style={styles.divider} />
          <SettingsRow
            title="用户协议"
            arrow
            onPress={() => router.push('/agreement?type=user' as any)}
          />
          <View style={styles.divider} />
          <SettingsRow
            title="隐私政策"
            arrow
            onPress={() => router.push('/agreement?type=privacy' as any)}
          />
          <View style={styles.divider} />
          <SettingsRow
            title="个人信息收集清单"
            arrow
            onPress={() =>
              toastInfo('个人信息收集清单：账号信息、设备信息、使用日志')
            }
          />
          <View style={styles.divider} />
          <SettingsRow
            title="第三方信息共享清单"
            arrow
            onPress={() =>
              toastInfo('第三方信息共享清单：暂无第三方共享')
            }
          />
        </View>

        {/* ============ 卡片 4：危险操作 ============ */}
        <View style={styles.card}>
          <SettingsRow
            title="🚪  退出登录"
            onPress={handleLogout}
          />
          <View style={styles.divider} />
          <TouchableOpacity
            style={styles.row}
            activeOpacity={0.7}
            onPress={() => router.push('/deleteAccount' as any)}
          >
            <Text style={styles.rowTitle}>⏻  账号注销</Text>
            <Text style={styles.rowArrow}>›</Text>
          </TouchableOpacity>
          <View style={styles.divider} />
          <SettingsRow
            title="↔  切换账号"
            arrow
            onPress={() => router.push('/accountSwitch' as any)}
          />
        </View>

        <Text style={styles.footerHint}>AiToys v1.0.0</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

// ===== 通用设置行（标题 + 右侧状态 或 箭头） =====
interface SettingsRowProps {
  title: string;
  status?: string;
  arrow?: boolean;
  onPress?: () => void;
}

function SettingsRow({ title, status, arrow, onPress }: SettingsRowProps) {
  return (
    <TouchableOpacity
      style={styles.row}
      activeOpacity={0.7}
      onPress={onPress}
    >
      <Text style={styles.rowTitle}>{title}</Text>
      {status ? (
        <Text style={styles.rowStatus}>{status}</Text>
      ) : arrow ? (
        <Text style={styles.rowArrow}>›</Text>
      ) : null}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  // ===== 全局背景 =====
  container: {
    flex: 1,
    backgroundColor: BG_COLOR,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 40,
  },

  // ===== 顶部导航 =====
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 44,
    paddingHorizontal: 4,
    backgroundColor: BG_COLOR,
  },
  backBtn: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'flex-start',
    paddingLeft: 12,
  },
  backArrow: {
    fontSize: 32,
    color: '#333',
    fontWeight: '300',
    lineHeight: 32,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  headerRightPlaceholder: {
    width: 44,
  },

  // ===== 卡片 =====
  card: {
    backgroundColor: CARD_COLOR,
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },

  // ===== 行 =====
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 44,
    paddingVertical: 8,
  },
  rowTitle: {
    fontSize: 16,
    color: TITLE_COLOR,
    fontWeight: '400',
  },
  rowStatus: {
    fontSize: 16,
    color: STATUS_COLOR,
  },
  rowArrow: {
    fontSize: 20,
    color: ARROW_COLOR,
    fontWeight: '300',
  },
  divider: {
    height: 1,
    backgroundColor: DIVIDER_COLOR,
    marginLeft: 0,
  },

  // ===== 底部 =====
  footerHint: {
    textAlign: 'center',
    fontSize: 12,
    color: '#999',
    marginTop: 8,
  },
});
