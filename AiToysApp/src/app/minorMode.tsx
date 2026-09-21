/**
 * 未成年人模式（独立全屏页面）
 *
 * 路由: /MinorMode
 *
 * 交互说明：
 *  - 页面顶部展示当前状态（开启/未开启）
 *  - 底部一个明确的"操作按钮"，文案随当前状态变化（开启/关闭）
 *  - 点击按钮才真正切换状态 —— 解决"点击一下已开启点击一下已关闭"的歧义
 *  - 切换后通过 toast 反馈结果
 *
 * 未来接入持久化：
 *  - 当前 useState 是 mock，应替换为 useAuthStore / userStore 中的字段
 *  - 接入 API 后建议在 useEffect 中调用 fetchMinorMode() 同步状态
 */

import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { useRouter } from 'expo-router';
import { toastSuccess } from '@/utils/toastUtils';

const BG_COLOR = '#FFEEF6';
const CARD_COLOR = '#FFFFFF';
const TITLE_COLOR = '#000000';
const SUB_COLOR = '#666666';
const ON_COLOR = '#34C759';
const OFF_COLOR = '#999999';
const ACCENT_COLOR = '#FF6B9D';

export default function MinorModePage() {
  const router = useRouter();
  const [enabled, setEnabled] = useState(false);

  const handleToggle = useCallback(() => {
    const next = !enabled;
    setEnabled(next);
    if (next) {
      toastSuccess('已开启未成年人模式');
    } else {
      toastSuccess('已关闭未成年人模式');
    }
  }, [enabled]);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={BG_COLOR} />

      {/* 顶部导航 */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => router.back()}
          hitSlop={10}
        >
          <Text style={styles.backArrow}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>未成年人模式</Text>
        <View style={styles.headerRightPlaceholder} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* 状态卡 */}
        <View style={styles.card}>
          <View style={styles.statusRow}>
            <Text style={styles.statusLabel}>未成年人模式</Text>
            <View style={styles.statusIndicator}>
              <View
                style={[
                  styles.statusDot,
                  { backgroundColor: enabled ? ON_COLOR : OFF_COLOR },
                ]}
              />
              <Text
                style={[
                  styles.statusText,
                  { color: enabled ? ON_COLOR : OFF_COLOR },
                ]}
              >
                {enabled ? '已开启' : '未开启'}
              </Text>
            </View>
          </View>

          <View style={styles.divider} />

          <Text style={styles.descTitle}>关于未成年人模式</Text>
          <Text style={styles.descText}>
            开启后，App 将自动过滤不适宜内容，并启用青少年友好的对话风格与内容推荐。
          </Text>
          <Text style={styles.descText}>
            同时会限制每日使用时长、夜间使用、付费充值等高风险操作。
          </Text>

          <View style={styles.featureList}>
            <View style={styles.featureItem}>
              <Text style={styles.featureEmoji}>🛡️</Text>
              <Text style={styles.featureText}>过滤敏感内容与不当对话</Text>
            </View>
            <View style={styles.featureItem}>
              <Text style={styles.featureEmoji}>⏰</Text>
              <Text style={styles.featureText}>限制每日使用时长</Text>
            </View>
            <View style={styles.featureItem}>
              <Text style={styles.featureEmoji}>🌙</Text>
              <Text style={styles.featureText}>夜间禁用提醒</Text>
            </View>
            <View style={styles.featureItem}>
              <Text style={styles.featureEmoji}>💳</Text>
              <Text style={styles.featureText}>禁止 Token 充值等付费操作</Text>
            </View>
          </View>
        </View>

        {/* 提示 */}
        <Text style={styles.tip}>
          点击下方按钮{enabled ? '关闭' : '开启'}未成年人模式
        </Text>

        {/* 操作按钮 */}
        <TouchableOpacity
          style={[
            styles.actionButton,
            enabled ? styles.actionButtonOff : styles.actionButtonOn,
          ]}
          onPress={handleToggle}
          activeOpacity={0.85}
        >
          <Text style={styles.actionButtonText}>
            {enabled ? '关闭未成年人模式' : '开启未成年人模式'}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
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

  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 40,
  },

  // 状态卡
  card: {
    backgroundColor: CARD_COLOR,
    borderRadius: 16,
    padding: 20,
    marginTop: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  statusLabel: {
    fontSize: 17,
    fontWeight: '600',
    color: TITLE_COLOR,
  },
  statusIndicator: {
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
    fontWeight: '600',
  },

  divider: {
    height: 1,
    backgroundColor: '#EEEEEE',
    marginVertical: 16,
  },

  descTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: TITLE_COLOR,
    marginBottom: 8,
  },
  descText: {
    fontSize: 13,
    color: SUB_COLOR,
    lineHeight: 20,
    marginBottom: 6,
  },

  featureList: {
    marginTop: 12,
    backgroundColor: '#FFF7FB',
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  featureEmoji: {
    fontSize: 18,
    marginRight: 12,
  },
  featureText: {
    fontSize: 14,
    color: '#333',
    flex: 1,
  },

  // 提示 + 按钮
  tip: {
    fontSize: 12,
    color: '#888',
    textAlign: 'center',
    marginTop: 20,
    marginBottom: 10,
  },
  actionButton: {
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  actionButtonOn: {
    backgroundColor: ACCENT_COLOR,
  },
  actionButtonOff: {
    backgroundColor: '#999999',
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
