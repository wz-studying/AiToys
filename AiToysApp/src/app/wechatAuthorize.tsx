/**
 * 微信授权确认页
 *
 * 路由: /WechatAuthorize
 *
 * 业务流程：
 *  1. 展示微信授权请求的权限说明
 *  2. 用户点击"授权并登录"后调用微信 SDK 获取 code
 *  3. 用 code 调后端接口完成登录
 *  4. 成功 → 跳转首页；失败 → 弹窗提示
 */

import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  TouchableOpacity,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { authApi, storeToken, storeUser } from '@/api/authApi';
import { useDeviceStore, alert, useBindingStore } from '@/store';
import { LOGIN_PAGE } from '@/constants/messages';

const BG_COLOR = '#F2F4F7';
const CARD_COLOR = '#FFFFFF';
const WECHAT_GREEN = '#07C160';

export default function WechatAuthorizePage() {
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const fetchDevices = useDeviceStore((s) => s.fetchDevices);
  const skippedBinding = useBindingStore((s) => s.skippedBinding);

  /**
   * 登录成功后决定下一页：
   *  - 有设备 → 直接进完整首页
   *  - 无设备 → 引导绑定
   */
  const goNextByDeviceState = useCallback(async () => {
    try {
      await fetchDevices();
      const { devices } = useDeviceStore.getState();
      const skipped = useBindingStore.getState().skippedBinding;
      // 有设备或已跳过绑定 → 完整首页；否则 → BindGuide
      if (devices.length > 0 || skipped) {
        router.replace('/(tabs)' as any);
      } else {
        router.replace('/bindGuide' as any);
      }
    } catch {
      router.replace('/bindGuide' as any);
    }
  }, [fetchDevices, router]);

  const handleAuthorize = useCallback(async () => {
    setLoading(true);
    try {
      // TODO: 接入真实微信 SDK 后，替换以下模拟逻辑：
      // const result = await WechatSdk.auth();
      // const response = await authApi.wechatLogin(result.code);

      // 模拟：直接用占位 code 调接口（后端未实现时抛出 404）
      const response = await (authApi as any).wechatLogin('MOCK_WECHAT_CODE');
      await storeToken(response.token);
      await storeUser(response.user);
      await goNextByDeviceState();
    } catch (e: any) {
      const isNotImpl =
        e?.code === 404 || e?.message === 'NOT_IMPLEMENTED' || e?.code === -1;
      alert.show(
        '授权失败',
        isNotImpl
          ? '微信登录功能正在接入中，请先使用账号密码登录'
          : '微信授权失败，请重试',
      );
    } finally {
      setLoading(false);
    }
  }, [goNextByDeviceState]);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={BG_COLOR} />

      {/* 顶部导航 */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => router.back() as any}
          hitSlop={10}
        >
          <Text style={styles.backArrow}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>微信授权</Text>
        <View style={styles.headerRightPlaceholder} />
      </View>

      <View style={styles.content}>
        {/* 微信 Logo */}
        <View style={styles.logoWrap}>
          <View style={styles.logoCircle}>
            <Text style={styles.logoIcon}>💚</Text>
          </View>
        </View>

        {/* 授权说明卡片 */}
        <View style={styles.card}>
          <Text style={styles.appName}>AI智能陪伴玩具</Text>
          <Text style={styles.cardDesc}>
            申请获取以下权限以完成微信快速登录
          </Text>

          <View style={styles.permissionList}>
            <PermissionItem
              icon="👤"
              title="微信昵称和头像"
              desc="用于在应用中展示您的身份"
            />
            <View style={styles.permissionDivider} />
            <PermissionItem
              icon="🔐"
              title="唯一标识（OpenID）"
              desc="用于识别您的微信账号并关联登录"
            />
          </View>

          <Text style={styles.privacyNote}>
            我们仅获取上述基本信息，不会访问您的微信好友、钱包等敏感权限。
            登录即代表同意《用户协议》和《隐私政策》。
          </Text>
        </View>

        {/* 授权按钮 */}
        <TouchableOpacity
          style={[styles.authorizeBtn, loading && styles.authorizeBtnDisabled]}
          onPress={handleAuthorize}
          disabled={loading}
          activeOpacity={0.8}
        >
          {loading ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <>
              <Text style={styles.wechatIcon}>💚</Text>
              <Text style={styles.authorizeBtnText}>
                {(LOGIN_PAGE as any).wechatLogin ?? '微信登录'}
              </Text>
            </>
          )}
        </TouchableOpacity>

        {/* 取消 */}
        <TouchableOpacity
          style={styles.cancelBtn}
          onPress={() => router.back() as any}
          disabled={loading}
        >
          <Text style={styles.cancelText}>暂不使用</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

function PermissionItem({
  icon,
  title,
  desc,
}: {
  icon: string;
  title: string;
  desc: string;
}) {
  return (
    <View style={styles.permissionItem}>
      <Text style={styles.permissionIcon}>{icon}</Text>
      <View style={styles.permissionText}>
        <Text style={styles.permissionTitle}>{title}</Text>
        <Text style={styles.permissionDesc}>{desc}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BG_COLOR,
  },

  // 顶部导航
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 44,
    paddingHorizontal: 4,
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

  // 内容区
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 20,
  },

  // Logo
  logoWrap: {
    alignItems: 'center',
    marginBottom: 28,
  },
  logoCircle: {
    width: 72,
    height: 72,
    borderRadius: 16,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      web: { boxShadow: '0 4px 16px rgba(7,193,96,0.25)' },
      default: {
        shadowColor: WECHAT_GREEN,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.25,
        shadowRadius: 8,
        elevation: 4,
      },
    }),
  },
  logoIcon: {
    fontSize: 36,
  },

  // 卡片
  card: {
    backgroundColor: CARD_COLOR,
    borderRadius: 16,
    paddingVertical: 24,
    paddingHorizontal: 20,
    marginBottom: 28,
    ...Platform.select({
      web: { boxShadow: '0 2px 12px rgba(0,0,0,0.06)' },
      default: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
        elevation: 2,
      },
    }),
  },
  appName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
    textAlign: 'center',
    marginBottom: 8,
  },
  cardDesc: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 20,
  },

  // 权限列表
  permissionList: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  permissionItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  permissionDivider: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginVertical: 14,
  },
  permissionIcon: {
    fontSize: 20,
    marginRight: 12,
    marginTop: 1,
  },
  permissionText: {
    flex: 1,
  },
  permissionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 2,
  },
  permissionDesc: {
    fontSize: 13,
    color: '#6B7280',
    lineHeight: 18,
  },

  // 隐私声明
  privacyNote: {
    fontSize: 12,
    color: '#9AA3B2',
    lineHeight: 18,
    textAlign: 'center',
  },

  // 授权按钮
  authorizeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 52,
    borderRadius: 12,
    backgroundColor: WECHAT_GREEN,
    marginBottom: 16,
    ...Platform.select({
      web: { boxShadow: '0 4px 12px rgba(7,193,96,0.3)' },
      default: {
        shadowColor: WECHAT_GREEN,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 4,
      },
    }),
  },
  authorizeBtnDisabled: {
    opacity: 0.65,
  },
  wechatIcon: {
    fontSize: 20,
    marginRight: 8,
  },
  authorizeBtnText: {
    fontSize: 17,
    fontWeight: '600',
    color: '#fff',
    letterSpacing: 0.5,
  },

  // 取消
  cancelBtn: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  cancelText: {
    fontSize: 15,
    color: '#6B7280',
  },
});
