/**
 * 品牌欢迎页 - 未登录用户第一眼看到的页面
 * 目标：清晰传达产品价值，引导用户完成注册/登录
 */

import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Platform, Modal, Linking, SafeAreaView } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { radius, spacing, fontSize, fontWeight } from '@/styles/designTokens';
import { PressableScale } from '@/components/common/pressableScale';
import { boxShadowOf } from '@/styles/shadow';
import { wechatGreen } from '@/styles/decorTokens';
import { type SemanticColors } from '@/styles/semanticTokens';
import { createThemedStyles } from '@/styles/useThemedStyles';

export default function BrandWelcome() {
  const styles = useStyles();

  const router = useRouter();
  const [agreed, setAgreed] = useState(false);

  const handlePhoneLogin = async () => {
    if (!agreed) {
      return;
    }
    // 记住勾选状态
    await AsyncStorage.setItem('@aitoys_agreed', '1').catch(() => {});
    router.push('/login');
  };

  const openUserAgreement = () => {
    Linking.openURL('/agreement?type=user');
  };

  const openPrivacyPolicy = () => {
    Linking.openURL('/agreement?type=privacy');
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {/* 品牌区 */}
        <View style={styles.brandSection}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarEmoji}>🤖</Text>
          </View>
          <Text style={styles.appName}>小智</Text>
          <Text style={styles.slogan}>让孩子在 AI 陪伴中快乐成长</Text>
        </View>

        {/* 装饰插画 */}
        <View style={styles.illustrationSection}>
          <View style={styles.illustrationCard}>
            <Text style={styles.illustrationEmoji}>🌱</Text>
            <Text style={styles.illustrationText}>养成好习惯</Text>
          </View>
          <View style={styles.illustrationCard}>
            <Text style={styles.illustrationEmoji}>💬</Text>
            <Text style={styles.illustrationText}>趣味对话</Text>
          </View>
          <View style={styles.illustrationCard}>
            <Text style={styles.illustrationEmoji}>🏆</Text>
            <Text style={styles.illustrationText}>获得勋章</Text>
          </View>
        </View>

        {/* 主按钮 */}
        <View style={styles.actionSection}>
          <PressableScale {...({
            onPress: handlePhoneLogin,
            style: [styles.primaryBtn, !agreed && styles.primaryBtnDisabled] as any,
            scaleTo: 0.97,
          } as any)}>
            <Text style={styles.primaryBtnText}>📱 手机号一键登录</Text>
          </PressableScale>

          {/* 微信登录 */}
          <TouchableOpacity
            style={styles.wechatBtn}
            onPress={() => router.push('/wechatAuthorize')}
            activeOpacity={0.7}
          >
            <Text style={styles.wechatBtnText}>微信一键登录</Text>
          </TouchableOpacity>

          {/* 次入口 */}
          <TouchableOpacity
            style={styles.secondaryBtn}
            onPress={() => router.push('/login')}
            activeOpacity={0.7}
          >
            <Text style={styles.secondaryBtnText}>已有账号？去登录</Text>
          </TouchableOpacity>
        </View>

        {/* 协议区 */}
        <View style={styles.agreementSection}>
          <TouchableOpacity
            style={styles.agreementRow}
            onPress={() => setAgreed(!agreed)}
            activeOpacity={0.7}
          >
            <View style={[styles.checkbox, agreed && styles.checkboxChecked]}>
              {agreed && <Text style={styles.checkmark}>✓</Text>}
            </View>
            <Text style={styles.agreementText}>
              我已阅读并同意
              <Text style={styles.link} onPress={openUserAgreement}>《用户协议》</Text>
              和
              <Text style={styles.link} onPress={openPrivacyPolicy}>《隐私政策》</Text>
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (c: SemanticColors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: c.page,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xxxl,
    paddingBottom: spacing.xxl,
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  // 品牌区
  brandSection: {
    alignItems: 'center',
    marginBottom: spacing.xxl,
  },
  avatarCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: c.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
    ...Platform.select({
      web: { boxShadow: boxShadowOf({ y: 4, blur: 12, color: c.brand, opacity: 0.25 }) },
      default: {
        boxShadow: boxShadowOf({ y: 6, blur: 16, color: c.brand, opacity: 0.25 }),
        elevation: 8,
      },
    }),
  },
  avatarEmoji: { fontSize: 52 },
  appName: {
    fontSize: 32,
    fontWeight: fontWeight.bold,
    color: c.textPrimary,
    letterSpacing: 2,
    marginBottom: spacing.xs,
  },
  slogan: {
    fontSize: fontSize.base,
    color: c.textSecondary,
    letterSpacing: 0.5,
  },

  // 插画区
  illustrationSection: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.md,
    marginBottom: spacing.xxl,
  },
  illustrationCard: {
    backgroundColor: c.card,
    borderRadius: radius.largeCard,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    alignItems: 'center',
    width: 96,
    ...Platform.select({
      web: { boxShadow: boxShadowOf({ y: 2, blur: 6, color: c.textPrimary, opacity: 0.08 }) },
      default: {
        boxShadow: boxShadowOf({ y: 4, blur: 8, color: c.textPrimary, opacity: 0.08 }),
        elevation: 3,
      },
    }),
  },
  illustrationEmoji: { fontSize: 28, marginBottom: spacing.xxs },
  illustrationText: {
    fontSize: fontSize.xs,
    color: c.textSecondary,
    textAlign: 'center',
  },

  // 操作区
  actionSection: {
    width: '100%',
    gap: spacing.sm,
    marginBottom: spacing.lg,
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
  primaryBtnDisabled: {
    opacity: 0.5,
  },
  primaryBtnText: {
    color: c.textInverse,
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
  },
  wechatBtn: {
    backgroundColor: wechatGreen,
    borderRadius: radius.button,
    paddingVertical: 15,
    alignItems: 'center',
    ...Platform.select({
      web: { boxShadow: boxShadowOf({ y: 2, blur: 6, color: c.success, opacity: 0.3 }) },
      default: {
        boxShadow: boxShadowOf({ y: 4, blur: 8, color: wechatGreen, opacity: 0.3 }),
        elevation: 4,
      },
    }),
  },
  wechatBtnText: {
    color: c.textInverse,
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
  },
  secondaryBtn: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  secondaryBtnText: {
    color: c.textSecondary,
    fontSize: fontSize.base,
  },

  // 协议区
  agreementSection: {
    alignItems: 'center',
  },
  agreementRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xs,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: c.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
    backgroundColor: c.card,
  },
  checkboxChecked: {
    backgroundColor: c.brand,
    borderColor: c.brand,
  },
  checkmark: {
    color: c.textInverse,
    fontSize: 12,
    fontWeight: fontWeight.bold,
  },
  agreementText: {
    fontSize: fontSize.sm,
    color: c.textTertiary,
    lineHeight: 20,
    flex: 1,
  },
  link: {
    color: c.brand,
  },
});

const useStyles = createThemedStyles(makeStyles);
