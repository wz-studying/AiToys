
import React, { useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Linking,
  Platform,
} from 'react-native';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { radius, spacing, fontSize, fontWeight } from '@/styles/designTokens';
import { ExternalLink } from '@/components/externalLink';
import { PageHeader } from '@/components/common';
import { boxShadowOf } from '@/styles/shadow';
import { type SemanticColors } from '@/styles/semanticTokens';
import { createThemedStyles, useSemanticColors } from '@/styles/useThemedStyles';
import {
  COMPANY_NAME,
  PRIVACY_URL,
  SUPPORT_EMAIL,
  SUPPORT_PHONE,
  TERMS_URL,
  WEBSITE_URL,
} from '@/config/appConfig';

const COPYRIGHT_YEAR = new Date().getFullYear();

export default function AboutPage() {
  const styles = useStyles();
  const c = useSemanticColors();

  const router = useRouter();
  const appVersion = (Constants?.expoConfig?.version as string) || '2.1.3';

  const handleBack = useCallback(() => {
    if (router.canGoBack?.()) router.back();
    else router.replace('/(tabs)/profile');
  }, [router]);

  const handleEmail = useCallback(() => {
    Linking.openURL(`mailto:${SUPPORT_EMAIL}`).catch(() => {});
  }, []);

  const handlePhone = useCallback(() => {
    Linking.openURL(`tel:${SUPPORT_PHONE.replace(/[^\d+]/g, '')}`).catch(() => {});
  }, []);

  const handleWebsite = useCallback(() => {
    if (WEBSITE_URL) Linking.openURL(WEBSITE_URL).catch(() => {});
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={c.cardAlt} />

      {/* 顶部导航 */}
      <PageHeader title="关于我们" onBack={handleBack} />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ===== Logo + 名称 + 版本号 ===== */}
        <View style={styles.hero}>
          <View style={styles.logo}>
            <Text style={styles.logoEmoji}>🤖</Text>
          </View>
          <Text style={styles.appName}>AI 智能陪伴玩具</Text>
          <Text style={styles.slogan}>让每个孩子都有专属的 AI 伙伴</Text>
          <View style={styles.versionBadge}>
            <Text style={styles.versionBadgeText}>v{appVersion}</Text>
          </View>
        </View>

        {/* ===== 团队 / 版权 ===== */}
        <View style={styles.card}>
          <InfoRow label="开发团队" value={COMPANY_NAME} />
          {WEBSITE_URL ? (
            <>
              <View style={styles.divider} />
              <InfoRow label="官方网站" value={WEBSITE_URL} onPress={handleWebsite} />
            </>
          ) : null}
        </View>

        {/* ===== 联系方式 ===== */}
        <View style={styles.card}>
          {SUPPORT_EMAIL ? (
            <ContactRow icon="📧" label="邮箱" value={SUPPORT_EMAIL} onPress={handleEmail} />
          ) : null}
          {SUPPORT_EMAIL && SUPPORT_PHONE ? <View style={styles.divider} /> : null}
          {SUPPORT_PHONE ? (
            <ContactRow icon="📞" label="客服电话" value={SUPPORT_PHONE} onPress={handlePhone} />
          ) : null}
          {WEBSITE_URL ? (
            <>
              <View style={styles.divider} />
              <ContactRow icon="🌐" label="官网" value={WEBSITE_URL} onPress={handleWebsite} />
            </>
          ) : null}
        </View>

        {/* ===== 公司简介 ===== */}
        <View style={styles.card}>
          <Text style={styles.aboutTitle}>关于我们</Text>
          <Text style={styles.aboutText}>
            我们是一支专注于 AI 陪伴的团队，致力于让每个孩子都能拥有安全、温暖、有趣的智能伙伴。
            通过语音对话、习惯养成、情绪陪伴等功能，帮助家长更好地陪伴孩子健康成长。
          </Text>
          <Text style={styles.aboutText}>
            核心团队来自一线互联网公司，深耕 AI 大模型与儿童教育多年。
          </Text>
        </View>

        {/* ===== 协议入口 ===== */}
        <View style={styles.footerAgreement}>
          {TERMS_URL ? (
            <ExternalLink href={TERMS_URL as any} style={styles.footerLink}>
              <Text style={styles.footerLinkText}>用户协议</Text>
            </ExternalLink>
          ) : null}
          {TERMS_URL && PRIVACY_URL ? <View style={styles.footerDivider} /> : null}
          {PRIVACY_URL ? (
            <ExternalLink href={PRIVACY_URL as any} style={styles.footerLink}>
              <Text style={styles.footerLinkText}>隐私协议</Text>
            </ExternalLink>
          ) : null}
        </View>

        {/* ===== 版权 ===== */}
        <Text style={styles.copyright}>
          © {COPYRIGHT_YEAR} {COMPANY_NAME}{'\n'}
          All rights reserved.
        </Text>

        <View style={{ height: 32 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

// ===== 单行信息 =====
function InfoRow({ label, value, onPress }: { label: string; value: string; onPress?: () => void }) {
  const styles = useStyles();

  const Container: any = onPress ? TouchableOpacity : View;
  return (
    <Container style={styles.row} activeOpacity={0.7} onPress={onPress}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={[styles.rowValue, onPress && styles.rowValueLink]} numberOfLines={1}>
        {value}
      </Text>
    </Container>
  );
}

// ===== 联系方式行 =====
function ContactRow({
  icon,
  label,
  value,
  onPress,
}: {
  icon: string;
  label: string;
  value: string;
  onPress?: () => void;
}) {
  const styles = useStyles();

  return (
    <TouchableOpacity
      style={styles.row}
      activeOpacity={0.7}
      onPress={onPress}
      disabled={!onPress}
    >
      <Text style={styles.contactIcon}>{icon}</Text>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={[styles.rowValue, styles.rowValueLink]} numberOfLines={1}>
        {value}
      </Text>
    </TouchableOpacity>
  );
}

const makeStyles = (c: SemanticColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.cardAlt },
  scrollContent: {
    paddingBottom: spacing.xl,
  },

  // ===== Hero =====
  hero: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.md,
  },
  logo: {
    width: 96,
    height: 96,
    borderRadius: 24,
    backgroundColor: c.tints.ice,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
    boxShadow: boxShadowOf({ y: 4, blur: 12, color: c.brand, opacity: 0.15 }),
    elevation: 4,
  },
  logoEmoji: {
    fontSize: 56,
  },
  appName: {
    fontSize: 22,
    fontWeight: fontWeight.bold,
    color: c.textPrimary,
    marginBottom: 6,
  },
  slogan: {
    fontSize: fontSize.sm,
    color: c.textSecondary,
    marginBottom: spacing.sm,
  },
  versionBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: c.brandTint,
  },
  versionBadgeText: {
    fontSize: fontSize.xs,
    color: c.brand,
    fontWeight: fontWeight.semibold,
  },

  // ===== 卡片 =====
  card: {
    backgroundColor: c.card,
    borderRadius: radius.largeCard,
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    boxShadow: boxShadowOf({ y: 1, blur: 4, color: c.textPrimary, opacity: 0.04 }),
    elevation: 1,
  },

  // ===== 行 =====
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    minHeight: 48,
  },
  contactIcon: {
    fontSize: 20,
    marginRight: spacing.sm,
  },
  rowLabel: {
    fontSize: fontSize.md,
    color: c.textPrimary,
    flex: 1,
  },
  rowValue: {
    fontSize: fontSize.md,
    color: c.textSecondary,
    maxWidth: '60%',
    textAlign: 'right',
  },
  rowValueLink: {
    color: c.brand,
  },

  divider: {
    height: 1,
    backgroundColor: c.divider,
    marginLeft: 0,
  },

  // ===== 关于我们 =====
  aboutTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: c.textPrimary,
    marginTop: spacing.sm,
    marginBottom: spacing.sm,
  },
  aboutText: {
    fontSize: fontSize.sm,
    color: c.textSecondary,
    lineHeight: 22,
    marginBottom: spacing.sm,
  },

  // ===== 底部协议入口 =====
  footerAgreement: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.lg,
    marginBottom: spacing.md,
  },
  footerLink: {
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
  },
  footerLinkText: {
    fontSize: fontSize.sm,
    color: c.brand,
  },
  footerDivider: {
    width: 1,
    height: 14,
    backgroundColor: c.segmentBg,
  },

  // ===== 版权 =====
  copyright: {
    fontSize: 12,
    color: c.textTertiary,
    textAlign: 'center',
    marginTop: spacing.sm,
    lineHeight: 18,
  },
});

const useStyles = createThemedStyles(makeStyles);
