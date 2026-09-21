/**
 * 空状态首页 — 已登录但未绑定设备
 *
 * 路由：/EmptyHomepage
 *
 * 设计理念（差异化）：
 *  - 习惯养成功能无需绑定设备即可使用，是本产品对竞品的核心差异点。
 *  - 因此不再强制首屏绑定设备，而是给出双入口：
 *      ① 绑定小智，开启 AI 对话（主）
 *      ② 先设置孩子的习惯计划（次，零门槛）
 *  - 通过"先养成习惯，配对小智后它会主动提醒"的价值钩子，把两条路径自然串起来。
 */

import React, { useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore, useBindingStore } from '@/store';
import { palette, radius, spacing, fontSize, fontWeight, shadow } from '@/styles/designTokens';
import { PressableScale } from '@/components/common/pressableScale';

export default function EmptyHomepage() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const skippedBinding = useBindingStore((s) => s.skippedBinding);

  // 跳过绑定后访问 EmptyHomepage，重定向到完整首页
  useEffect(() => {
    if (skippedBinding) {
      router.replace('/(tabs)' as any);
    }
  }, [skippedBinding, router]);

  const nickname = user?.nickname || user?.username || '家长';
  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? '上午好' : hour < 18 ? '下午好' : '晚上好';

  const handleBindDevice = () => {
    router.push('/devices/bind' as any);
  };

  const handleSetupHabits = () => {
    // 直接进入习惯 Tab —— 纯软件能力，零绑定门槛
    router.push('/(tabs)/habits' as any);
  };

  const handleSkip = async () => {
    await useBindingStore.getState().setSkippedBinding(true);
    router.replace('/(tabs)' as any);
  };

  return (
    <SafeAreaView style={s.container}>
      {/* 顶部问候 */}
      <View style={s.header}>
        <Text style={s.greeting}>{greeting}，{nickname}</Text>
        <Text style={s.subtitle}>小智还在盒子里，先从让孩子养成好习惯开始吧</Text>
      </View>

      <ScrollView
        contentContainerStyle={s.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* 设备状态卡（轻量化，不抢戏） */}
        <View style={s.deviceCard}>
          <View style={s.deviceEmojiWrap}>
            <Text style={s.deviceEmoji}>🤖</Text>
          </View>
          <View style={s.deviceInfo}>
            <Text style={s.deviceName}>小智机器人</Text>
            <View style={s.deviceStatusRow}>
              <View style={s.deviceStatusDot} />
              <Text style={s.deviceStatusText}>未绑定 · 不影响使用习惯功能</Text>
            </View>
          </View>
        </View>

        {/* 双入口行动卡 */}
        <View style={s.entrySection}>
          <Text style={s.sectionTitle}>选择你的第一步</Text>

          {/* 主入口：绑定设备 */}
          <PressableScale
            onPress={handleBindDevice}
            style={s.primaryEntry}
            scaleTo={0.97}
            haptic="light"
          >
            <View style={s.entryBadge}>
              <Text style={s.entryBadgeText}>推荐</Text>
            </View>
            <Text style={s.primaryEntryIcon}>🔗</Text>
            <View style={s.primaryEntryBody}>
              <Text style={s.primaryEntryTitle}>绑定小智机器人</Text>
              <Text style={s.primaryEntryDesc}>开启 AI 对话、语音互动、远程陪伴</Text>
            </View>
            <Text style={s.entryArrow}>›</Text>
          </PressableScale>

          {/* 次入口：先设置习惯（差异化卖点） */}
          <PressableScale
            onPress={handleSetupHabits}
            style={s.secondaryEntry}
            scaleTo={0.97}
            haptic="light"
          >
            <Text style={s.secondaryEntryIcon}>📋</Text>
            <View style={s.secondaryEntryBody}>
              <Text style={s.secondaryEntryTitle}>先设置孩子的习惯计划</Text>
              <Text style={s.secondaryEntryDesc}>
                早睡早起 / 刷牙 / 学习 / 运动，纯软件就能用
              </Text>
            </View>
            <Text style={s.entryArrow}>›</Text>
          </PressableScale>
        </View>

        {/* 价值钩子：把两条路径串起来 */}
        <View style={s.hookCard}>
          <Text style={s.hookEmoji}>💡</Text>
          <Text style={s.hookText}>
            先在 App 里建立习惯计划，配对小智后，小智会在约定时间主动提醒孩子——陪伴与习惯，一气呵成。
          </Text>
        </View>

        {/* 功能预告 */}
        <View style={s.featureSection}>
          <Text style={s.sectionTitle}>小智上线后，你可以……</Text>
          <View style={s.featureList}>
            <View style={s.featureItem}>
              <Text style={s.featureEmoji}>💬</Text>
              <View style={s.featureTextGroup}>
                <Text style={s.featureName}>趣味对话</Text>
                <Text style={s.featureDesc}>与小智开心聊天，听故事、问问题</Text>
              </View>
            </View>
            <View style={s.featureItem}>
              <Text style={s.featureEmoji}>⏰</Text>
              <View style={s.featureTextGroup}>
                <Text style={s.featureName}>主动提醒</Text>
                <Text style={s.featureDesc}>习惯时间到，小智语音唤醒孩子</Text>
              </View>
            </View>
            <View style={s.featureItem}>
              <Text style={s.featureEmoji}>🏆</Text>
              <View style={s.featureTextGroup}>
                <Text style={s.featureName}>勋章激励</Text>
                <Text style={s.featureDesc}>坚持打卡收集勋章，收获成就感</Text>
              </View>
            </View>
          </View>
        </View>

        {/* 跳过 */}
        <TouchableOpacity style={s.skipRow} onPress={handleSkip} activeOpacity={0.6}>
          <Text style={s.skipText}>稍后再说，先逛逛 →</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = {
  container: {
    flex: 1,
    backgroundColor: palette.bg.page,
  } as const,

  // 顶部
  header: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
    backgroundColor: palette.primary,
    borderBottomLeftRadius: radius.largeCard,
    borderBottomRightRadius: radius.largeCard,
  } as const,
  greeting: {
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
    color: palette.text.inverse,
  } as const,
  subtitle: {
    fontSize: fontSize.sm,
    color: 'rgba(255,255,255,0.85)',
    marginTop: spacing.xxs,
  } as const,

  scroll: {
    flexGrow: 1,
    padding: spacing.xl,
    paddingBottom: spacing.huge,
  } as const,

  // 设备状态卡
  deviceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.bg.card,
    borderRadius: radius.largeCard,
    padding: spacing.md,
    marginBottom: spacing.xl,
    ...shadow.small,
  } as const,
  deviceEmojiWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: palette.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  } as const,
  deviceEmoji: { fontSize: 26 } as const,
  deviceInfo: { flex: 1 } as const,
  deviceName: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
  } as const,
  deviceStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  } as const,
  deviceStatusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: palette.text.tertiary,
    marginRight: 6,
  } as const,
  deviceStatusText: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
  } as const,

  // 行动入口
  entrySection: { marginBottom: spacing.xl } as const,
  sectionTitle: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.semibold,
    color: palette.text.secondary,
    marginBottom: spacing.md,
  } as const,

  primaryEntry: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.primary,
    borderRadius: radius.largeCard,
    padding: spacing.md,
    marginBottom: spacing.md,
    ...shadow.brand,
  } as const,
  entryBadge: {
    position: 'absolute',
    top: -8,
    right: spacing.md,
    backgroundColor: palette.warning,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.pill,
  } as const,
  entryBadgeText: {
    color: '#fff',
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
  } as const,
  primaryEntryIcon: {
    fontSize: 32,
    marginRight: spacing.md,
  } as const,
  primaryEntryBody: { flex: 1 } as const,
  primaryEntryTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    color: palette.text.inverse,
    marginBottom: 2,
  } as const,
  primaryEntryDesc: {
    fontSize: fontSize.sm,
    color: 'rgba(255,255,255,0.9)',
  } as const,
  entryArrow: {
    fontSize: 28,
    color: 'rgba(255,255,255,0.9)',
    marginLeft: spacing.xs,
  } as const,

  secondaryEntry: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.bg.card,
    borderRadius: radius.largeCard,
    padding: spacing.md,
    borderWidth: 2,
    borderColor: palette.success,
    ...shadow.small,
  } as const,
  secondaryEntryIcon: {
    fontSize: 32,
    marginRight: spacing.md,
  } as const,
  secondaryEntryBody: { flex: 1 } as const,
  secondaryEntryTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    color: palette.text.primary,
    marginBottom: 2,
  } as const,
  secondaryEntryDesc: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
  } as const,

  // 价值钩子
  hookCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: palette.warningLight,
    borderRadius: radius.largeCard,
    padding: spacing.md,
    marginBottom: spacing.xl,
  } as const,
  hookEmoji: {
    fontSize: 20,
    marginRight: spacing.sm,
    marginTop: 2,
  } as const,
  hookText: {
    flex: 1,
    fontSize: fontSize.sm,
    color: '#7A4A12',
    lineHeight: 20,
  } as const,

  // 功能预告
  featureSection: { marginBottom: spacing.lg } as const,
  featureList: { gap: spacing.sm } as const,
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.bg.card,
    borderRadius: radius.card,
    padding: spacing.md,
  } as const,
  featureEmoji: {
    fontSize: 24,
    marginRight: spacing.md,
  } as const,
  featureTextGroup: { flex: 1 } as const,
  featureName: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
  } as const,
  featureDesc: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
    marginTop: 2,
  } as const,

  // 跳过
  skipRow: {
    alignItems: 'center',
    paddingVertical: spacing.md,
  } as const,
  skipText: {
    fontSize: fontSize.base,
    color: palette.text.tertiary,
  } as const,
};


