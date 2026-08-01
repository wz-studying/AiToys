/**
 * 空状态首页 — 已登录但未绑定设备
 *
 * 路由：/EmptyHomepage
 *
 * 与完整首页相同的 Tab 导航，但各 Tab 内容为空状态引导。
 * 用户已登录且已跳过首次绑定引导后进入此页。
 */

import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore, useBindingStore } from '@/store';
import { palette, radius, spacing, fontSize, fontWeight } from '@/styles/designTokens';
import { PressableScale } from '@/components/common/PressableScale';

export default function EmptyHomepage() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const skippedBinding = useBindingStore((s) => s.skippedBinding);

  // 跳过绑定后访问 EmptyHomepage，重定向到完整首页
  useEffect(() => {
    if (skippedBinding) {
      router.replace('/(tabs)');
    }
  }, [skippedBinding]);

  const nickname = user?.nickname || user?.username || '家长';
  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? '上午好' : hour < 18 ? '下午好' : '晚上好';

  const handleBindDevice = () => {
    router.push('/devices/bind');
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* 顶部问候 */}
      <View style={styles.header}>
        <View style={styles.greetingRow}>
          <Text style={styles.greeting}>{greeting}，{nickname}</Text>
        </View>
        <Text style={styles.subtitle}>请先绑定小智机器人，开始智能陪伴之旅</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* 插画区 */}
        <View style={styles.illustrationCard}>
          <Text style={styles.robotEmoji}>🤖</Text>
          <Text style={styles.robotLabel}>小智机器人</Text>
          <Text style={styles.hintText}>尚未绑定设备</Text>
        </View>

        {/* 功能预告 */}
        <View style={styles.featureSection}>
          <Text style={styles.sectionTitle}>绑定后可享受</Text>
          <View style={styles.featureList}>
            <View style={styles.featureItem}>
              <Text style={styles.featureEmoji}>🌱</Text>
              <View style={styles.featureTextGroup}>
                <Text style={styles.featureName}>习惯养成</Text>
                <Text style={styles.featureDesc}>每日打卡，养成好习惯</Text>
              </View>
            </View>
            <View style={styles.featureItem}>
              <Text style={styles.featureEmoji}>💬</Text>
              <View style={styles.featureTextGroup}>
                <Text style={styles.featureName}>趣味对话</Text>
                <Text style={styles.featureDesc}>与 AI 伙伴开心聊天</Text>
              </View>
            </View>
            <View style={styles.featureItem}>
              <Text style={styles.featureEmoji}>🏆</Text>
              <View style={styles.featureTextGroup}>
                <Text style={styles.featureName}>勋章激励</Text>
                <Text style={styles.featureDesc}>收集勋章，收获成就感</Text>
              </View>
            </View>
          </View>
        </View>

        {/* 绑定按钮 */}
        <PressableScale
          onPress={handleBindDevice}
          style={styles.bindButton}
          activeScale={0.97}
        >
          <Text style={styles.bindButtonText}>🔗 立即绑定小智</Text>
        </PressableScale>
      </ScrollView>

      {/* 底部 Tab 栏 */}
      <View style={styles.tabBar}>
        <TabItem emoji="🌱" label="成长"     active={true}  disabled />
        <TabItem emoji="📋" label="习惯"     active={false} disabled />
        <TabItem emoji="🏠" label="小智的家" active={false} disabled />
      </View>
    </SafeAreaView>
  );
}

function TabItem({
  emoji,
  label,
  active,
  onPress,
  disabled,
}: {
  emoji: string;
  label: string;
  active: boolean;
  onPress?: () => void;
  disabled?: boolean;
}) {
  return (
    <TouchableOpacity
      style={styles.tabItem}
      onPress={disabled ? undefined : onPress}
      activeOpacity={disabled ? 1 : 0.7}
    >
      <Text style={[styles.tabEmoji, active && styles.tabEmojiActive, disabled && styles.tabEmojiDisabled]}>
        {emoji}
      </Text>
      <Text style={[styles.tabLabel, active && styles.tabLabelActive, disabled && styles.tabLabelDisabled]}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: palette.bg.page,
  },

  // 顶部
  header: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
    backgroundColor: palette.primary,
    borderBottomLeftRadius: radius.largeCard,
    borderBottomRightRadius: radius.largeCard,
  },
  greetingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  greeting: {
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
    color: '#fff',
  },
  subtitle: {
    fontSize: fontSize.sm,
    color: 'rgba(255,255,255,0.8)',
    marginTop: spacing.xxs,
  },

  // 滚动内容
  scroll: {
    flexGrow: 1,
    padding: spacing.xl,
    paddingBottom: 80,
  },

  // 插画
  illustrationCard: {
    alignItems: 'center',
    backgroundColor: palette.bg.card,
    borderRadius: radius.largeCard,
    paddingVertical: spacing.xxxl,
    marginBottom: spacing.xl,
    shadowColor: palette.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 6,
  },
  robotEmoji: { fontSize: 72, marginBottom: spacing.sm },
  robotLabel: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: palette.text.primary,
    marginBottom: spacing.xxs,
  },
  hintText: {
    fontSize: fontSize.sm,
    color: palette.text.tertiary,
  },

  // 功能预告
  featureSection: {
    marginBottom: spacing.xl,
  },
  sectionTitle: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.semibold,
    color: palette.text.secondary,
    marginBottom: spacing.md,
  },
  featureList: {
    gap: spacing.sm,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.bg.card,
    borderRadius: radius.card,
    padding: spacing.md,
  },
  featureEmoji: { fontSize: 28, marginRight: spacing.md },
  featureTextGroup: { flex: 1 },
  featureName: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
  },
  featureDesc: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
    marginTop: 2,
  },

  // 绑定按钮
  bindButton: {
    backgroundColor: palette.primary,
    borderRadius: radius.button,
    paddingVertical: 15,
    alignItems: 'center',
    marginBottom: spacing.md,
    shadowColor: palette.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 4,
  },
  bindButtonText: {
    color: '#fff',
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
  },

  // 跳过
  skipRow: {
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  skipText: {
    fontSize: fontSize.base,
    color: palette.text.tertiary,
  },

  // 底部 Tab 栏
  tabBar: {
    flexDirection: 'row',
    backgroundColor: palette.bg.card,
    borderTopWidth: 1,
    borderTopColor: palette.border,
    paddingBottom: 6,
    paddingTop: 6,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 6,
  },
  tabEmoji: { fontSize: 22, opacity: 0.6 },
  tabEmojiActive: { opacity: 1 },
  tabEmojiDisabled: { opacity: 0.4 },
  tabLabel: {
    fontSize: 10,
    fontWeight: '500',
    color: palette.text.tertiary,
    marginTop: 2,
  },
  tabLabelActive: {
    color: palette.primary,
  },
  tabLabelDisabled: {
    color: palette.text.tertiary,
  },
});
