/**
 * 引导绑定页 - 已登录但未绑定设备
 * 温馨引导用户绑定第一个设备，或选择跳过
 */

import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Platform, SafeAreaView } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthStore } from '@/store';
import { useDeviceStore } from '@/store/useDeviceStore';
import { useBindingStore } from '@/store/useBindingStore';
import { radius, spacing, fontSize, fontWeight } from '@/styles/designTokens';
import { PressableScale } from '@/components/common/pressableScale';
import { boxShadowOf } from '@/styles/shadow';
import { type SemanticColors } from '@/styles/semanticTokens';
import { createThemedStyles } from '@/styles/useThemedStyles';

export default function BindGuide() {
  const styles = useStyles();

  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const devices = useDeviceStore((s) => s.devices);
  const setSkippedBinding = useBindingStore((s) => s.setSkippedBinding);

  // 如果已有设备，直接跳转
  useEffect(() => {
    if (devices.length > 0) {
      router.replace('/(tabs)');
    }
  }, [devices.length]);

  const handleBindDevice = () => {
    // 跳转配网页
    router.push('/devices/bind');
  };

  const handleSkip = async () => {
    // 标记跳过绑定，下次登录直接进入完整首页
    await setSkippedBinding(true);
    router.replace('/(tabs)');
  };

  const nickname = user?.nickname || user?.username || '用户';

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        {/* 问候区 */}
        <View style={styles.greetingSection}>
          <Text style={styles.waveEmoji}>👋</Text>
          <Text style={styles.greeting}>
            欢迎回来，{nickname}！
          </Text>
        </View>

        {/* 插画 */}
        <View style={styles.illustrationSection}>
          <View style={styles.illustrationCard}>
            <Text style={styles.mainEmoji}>🤖</Text>
            <Text style={styles.mainEmojiLabel}>小智机器人</Text>
          </View>
        </View>

        {/* 引导文案 */}
        <View style={styles.guideSection}>
          <Text style={styles.guideTitle}>把小智带回家吧</Text>
          <Text style={styles.guideDesc}>
            绑定小智机器人，开启 AI 陪伴之旅{'\n'}
            养成好习惯、开心对话、收集勋章
          </Text>
        </View>

        {/* 功能特点 */}
        <View style={styles.features}>
          <View style={styles.featureItem}>
            <Text style={styles.featureEmoji}>🌱</Text>
            <Text style={styles.featureText}>习惯养成</Text>
          </View>
          <View style={styles.featureItem}>
            <Text style={styles.featureEmoji}>💬</Text>
            <Text style={styles.featureText}>趣味对话</Text>
          </View>
          <View style={styles.featureItem}>
            <Text style={styles.featureEmoji}>🏆</Text>
            <Text style={styles.featureText}>勋章激励</Text>
          </View>
        </View>
      </View>

      {/* 底部按钮 */}
      <View style={styles.bottomSection}>
        <PressableScale {...({
          onPress: handleBindDevice,
          style: styles.primaryBtn as any,
          scaleTo: 0.97,
          accessibilityRole: "button",
          accessibilityLabel: "绑定小智机器人",
        } as any)}>
          <Text style={styles.primaryBtnText}>🔗 绑定你的小智</Text>
        </PressableScale>

        <PressableScale {...({
          onPress: handleSkip,
          style: styles.skipBtn as any,
          scaleTo: 0.97,
          accessibilityRole: "button",
          accessibilityLabel: "跳过绑定",
        } as any)}>
          <Text style={styles.skipBtnText}>跳过，稍后绑定</Text>
        </PressableScale>

        <Text style={styles.skipHint}>
          💡 跳过后可随时在"小智的家"重新绑定设备
        </Text>
      </View>
    </SafeAreaView>
  );
}

const makeStyles = (c: SemanticColors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: c.page,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xxxl,
  },

  // 问候
  greetingSection: {
    alignItems: 'center',
    marginBottom: spacing.xxl,
  },
  waveEmoji: { fontSize: 36, marginBottom: spacing.sm },
  greeting: {
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
    color: c.textPrimary,
    textAlign: 'center',
  },

  // 插画
  illustrationSection: { marginBottom: spacing.xxl },
  illustrationCard: {
    backgroundColor: c.card,
    borderRadius: radius.largeCard,
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.xxxl,
    alignItems: 'center',
    ...Platform.select({
      web: { boxShadow: boxShadowOf({ y: 4, blur: 12, color: c.brand, opacity: 0.15 }) },
      default: {
        boxShadow: boxShadowOf({ y: 8, blur: 16, color: c.brand, opacity: 0.15 }),
        elevation: 6,
      },
    }),
  },
  mainEmoji: { fontSize: 72, marginBottom: spacing.sm },
  mainEmojiLabel: {
    fontSize: fontSize.base,
    color: c.textSecondary,
  },

  // 引导文案
  guideSection: { alignItems: 'center', marginBottom: spacing.xl },
  guideTitle: {
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
    color: c.textPrimary,
    marginBottom: spacing.sm,
  },
  guideDesc: {
    fontSize: fontSize.base,
    color: c.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },

  // 功能特点
  features: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.xxl,
  },
  featureItem: { alignItems: 'center' },
  featureEmoji: { fontSize: 28, marginBottom: spacing.xxs },
  featureText: {
    fontSize: fontSize.sm,
    color: c.textSecondary,
  },

  // 底部
  bottomSection: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xxl,
    gap: spacing.sm,
  },
  primaryBtn: {
    backgroundColor: c.brand,
    borderRadius: radius.button,
    paddingVertical: 15,
    alignItems: 'center',
    ...Platform.select({
      web: { boxShadow: boxShadowOf({ y: 2, blur: 6, color: c.brand, opacity: 0.35 }) },
      default: {
        boxShadow: boxShadowOf({ y: 4, blur: 8, color: c.brand, opacity: 0.35 }),
        elevation: 4,
      },
    }),
  },
  primaryBtnText: {
    color: c.textInverse,
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
  },
  skipBtn: {
    borderRadius: radius.button,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: c.border as any,
  },
  skipBtnText: {
    color: c.textSecondary,
    fontSize: fontSize.md,
    fontWeight: fontWeight.medium,
  },
  skipHint: {
    color: c.textTertiary,
    fontSize: fontSize.sm,
    textAlign: 'center',
    paddingTop: spacing.sm,
    lineHeight: 20,
  },
});

const useStyles = createThemedStyles(makeStyles);
