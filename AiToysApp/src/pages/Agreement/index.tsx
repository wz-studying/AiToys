/**
 * 协议详情页
 *
 * 路由：
 *   /agreement?type=user       → 用户协议
 *   /agreement?type=privacy    → 隐私政策
 *
 * 本页面使用 ScrollView 渲染结构化文本，避免引入 webview 依赖。
 * 内容源见 ./content.ts，法务正式版替换即可。
 */

import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Platform,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getAgreementMeta, type AgreementType, AGREEMENT_EFFECTIVE_DATE } from './content';

function isAgreementType(v: unknown): v is AgreementType {
  return v === 'user' || v === 'privacy';
}

export default function AgreementPage() {
  const router = useRouter();
  const params = useLocalSearchParams<{ type?: string }>();

  const type: AgreementType = isAgreementType(params.type) ? params.type : 'user';
  const meta = useMemo(() => getAgreementMeta(type), [type]);

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* 顶部导航 */}
      <View style={styles.header}>
        <Text
          style={styles.backBtn}
          onPress={() => router.back()}
          accessibilityRole="button"
        >
          ‹
        </Text>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {meta.title}
        </Text>
        <View style={styles.headerPlaceholder} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* 头部标题区 */}
        <View style={styles.heroBlock}>
          <Text style={styles.heroTitle}>{meta.title}</Text>
          <Text style={styles.heroEffective}>
            生效日期：{AGREEMENT_EFFECTIVE_DATE}
          </Text>
          <Text style={styles.heroIntro}>
            {type === 'privacy'
              ? '我们深知个人信息的重要性，本政策说明我们如何收集、使用、存储和保护您与孩子的信息。'
              : '本协议是您与 AiToys 之间就使用 App 及配套服务订立的协议，请仔细阅读。'}
          </Text>
        </View>

        {/* 章节 */}
        {meta.sections.map((section, idx) => (
          <View key={`${type}-${idx}`} style={styles.section}>
            <Text style={styles.sectionTitle}>
              第{idx + 1}条 · {section.title}
            </Text>
            {section.paragraphs.map((p, pIdx) => (
              <Text key={pIdx} style={styles.paragraph}>
                {p}
              </Text>
            ))}
          </View>
        ))}

        {/* 底部声明 */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            {type === 'privacy'
              ? '感谢您对我们的信任。我们将持续努力，保障您与孩子的信息安全与体验品质。'
              : '感谢您选择 AiToys，让我们陪孩子一起成长。'}
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 52,
    paddingHorizontal: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E5E7EB',
    backgroundColor: '#fff',
  },
  backBtn: {
    width: 36,
    fontSize: 30,
    lineHeight: 34,
    color: '#0F172A',
    textAlign: 'center',
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 17,
    fontWeight: '600',
    color: '#0F172A',
  },
  headerPlaceholder: { width: 36 },

  scroll: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 40,
  },

  heroBlock: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 20,
    marginBottom: 16,
    ...Platform.select({
      web: { boxShadow: '0 6px 18px rgba(15, 23, 42, 0.06)' },
      default: {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.06,
        shadowRadius: 12,
        elevation: 2,
      },
    }),
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 6,
  },
  heroEffective: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 12,
  },
  heroIntro: {
    fontSize: 14,
    lineHeight: 22,
    color: '#475569',
  },

  section: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 18,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0F172A',
    marginBottom: 10,
  },
  paragraph: {
    fontSize: 14,
    lineHeight: 24,
    color: '#334155',
    marginBottom: 8,
  },

  footer: {
    marginTop: 16,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 13,
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 20,
  },
});