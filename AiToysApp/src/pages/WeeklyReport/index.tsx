/**
 * WeeklyReportPage — 周报详情页
 *
 * 展示一份完整的周报：
 *  顶部：周报标题 + 周次 + 孩子名
 *  中部（滚动）：
 *    - 主亮点 banner
 *    - 完成率趋势（周一~周日）
 *    - 本周新获得勋章
 *    - 本周金句
 *    - 本周积分
 *    - 下周展望
 *  底部：上/下一周切换 + 生成/分享按钮
 *
 * 数据源：useWeeklyReportStore
 */

import React, { useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Platform,
  Pressable,
  Share,
  Alert,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { PageHeader } from '@/components/ui';
import { useWeeklyReportStore } from './store';
import { useWeeklyReportData } from './hooks/useWeeklyReportData';
import { useChildStore } from '@/store';
import {
  weekKeyOf,
  nextWeekStartKey,
  prevWeekStartKey,
  WEEKDAY_LABELS,
  weekEndKeyOf,
} from './utils/date';
import type { WeeklyReport, WeekMedal, EmotionDist } from './types';
import { EmotionTrendChart } from '@/pages/Habit/components/EmotionTrendChart';
import { palette, spacing, radius, fontSize, fontWeight } from '@/styles/designTokens';

const VERDICT_COLORS = {
  improve: { main: '#16A34A', bg: '#DCFCE7', sub: '#15803D' },
  same: { main: '#6B7280', bg: '#F3F4F6', sub: '#4B5563' },
  decline: { main: '#EA580C', bg: '#FED7AA', sub: '#C2410C' },
};

const EMOTION_META: Record<EmotionDist['emotion'], { emoji: string; label: string; color: string }> = {
  happy: { emoji: '😊', label: '开心', color: '#FBBF24' },
  calm: { emoji: '😌', label: '平静', color: '#34D399' },
  sad: { emoji: '😢', label: '难过', color: '#60A5FA' },
  angry: { emoji: '😠', label: '生气', color: '#F87171' },
  scared: { emoji: '😨', label: '害怕', color: '#A78BFA' },
};

/** 把情绪分布汇总成一句"本周情绪关键词" */
function summarizeEmotionKeywords(dist: EmotionDist[]): string {
  const positive = (dist.find((d) => d.emotion === 'happy')?.count ?? 0);
  const calm = (dist.find((d) => d.emotion === 'calm')?.count ?? 0);
  const sad = (dist.find((d) => d.emotion === 'sad')?.count ?? 0);
  const angry = (dist.find((d) => d.emotion === 'angry')?.count ?? 0);
  const scared = (dist.find((d) => d.emotion === 'scared')?.count ?? 0);
  const parts: string[] = [];
  if (positive > 0) parts.push(`开心${positive}次`);
  if (calm > 0) parts.push(`平静${calm}次`);
  if (sad > 0) parts.push(`难过${sad}次`);
  if (angry > 0) parts.push(`生气${angry}次`);
  if (scared > 0) parts.push(`害怕${scared}次`);
  if (parts.length === 0) return '本周暂无情绪记录';
  return `本周情绪关键词：${parts.join('、')}`;
}

export default function WeeklyReportPage() {
  const router = useRouter();
  const { childId: childIdParam, weekStart: weekParam } = useLocalSearchParams<{
    childId?: string;
    weekStart?: string;
  }>();
  const { currentChild } = useChildStore();
  const childId = childIdParam ? Number(childIdParam) : currentChild?.id ?? null;

  const { hydrate, getReport, generateThisWeek, getReports, hasUnreadReport } =
    useWeeklyReportStore();

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  const targetWeekStart = weekParam ?? weekKeyOf();
  const reports = childId ? getReports(childId) : [];
  const currentReport: WeeklyReport | undefined =
    (childId ? getReport(childId, targetWeekStart) : undefined) ?? reports[0];

  const isThisWeek = targetWeekStart === weekKeyOf();
  const isLatest = currentReport?.weekStart === reports[0]?.weekStart;
  const hasUnread = childId ? hasUnreadReport(childId) : false;

  // 当前报告无该周，尝试生成一份（仅当目标周是本周时）
  const { input: weeklyData, emotionHistory } = useWeeklyReportData(childId);
  useEffect(() => {
    if (isThisWeek && childId && weeklyData && !currentReport) {
      generateThisWeek(weeklyData).catch(() => {});
    }
  }, [isThisWeek, childId, weeklyData, currentReport, generateThisWeek]);

  // ====== 操作 ======
  const handleRegenerate = useCallback(async () => {
    if (!childId || !weeklyData) {
      Alert.alert('提示', '暂无可用数据生成周报');
      return;
    }
    const r = await generateThisWeek(weeklyData);
    Alert.alert('已重新生成', `${r.weekLabel} 周报已刷新`);
  }, [childId, weeklyData, generateThisWeek]);

  const handleShare = useCallback(async () => {
    if (!currentReport) return;
    try {
      await Share.share({
        title: `${currentChild?.name ?? '孩子'}的一周成长报告`,
        message:
          `📊 ${currentChild?.name ?? '孩子'}的一周成长报告\n` +
          `${currentReport.weekLabel}\n\n` +
          `${currentReport.highlight}\n\n` +
          `本周完成率 ${currentReport.weeklyRate}%\n` +
          `连续打卡 ${currentReport.streakDays} 天\n` +
          `本周获得积分 +${currentReport.weeklyPoints}\n\n` +
          `🌟 AiToys 成长助手`,
      });
    } catch {
      /* 用户取消 */
    }
  }, [currentReport, currentChild?.name]);

  // ====== 历史切换 ======
  const goPrev = useCallback(() => {
    if (!childId) return;
    const target = prevWeekStartKey(currentReport?.weekStart ?? targetWeekStart);
    router.push({
      pathname: '/habit/report' as any,
      params: { childId: String(childId), weekStart: target },
    });
  }, [childId, currentReport, targetWeekStart, router]);

  const goNext = useCallback(() => {
    if (!childId) return;
    const target = nextWeekStartKey(currentReport?.weekStart ?? targetWeekStart);
    router.push({
      pathname: '/habit/report' as any,
      params: { childId: String(childId), weekStart: target },
    });
  }, [childId, currentReport, targetWeekStart, router]);

  const goLatest = useCallback(() => {
    if (!childId) return;
    router.push({
      pathname: '/habit/report' as any,
      params: { childId: String(childId), weekStart: weekKeyOf() },
    });
  }, [childId, router]);

  if (!currentReport) {
    return (
      <SafeAreaView style={styles.container}>
        <PageHeader title="周报" onBack={() => router.back()} />
        <View style={styles.emptyWrap}>
          <Text style={styles.emptyEmoji}>📊</Text>
          <Text style={styles.emptyTitle}>暂无周报</Text>
          <Text style={styles.emptyText}>
            点击下方"立即生成"按钮，基于本周数据生成第一份周报
          </Text>
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={handleRegenerate}
            activeOpacity={0.85}
          >
            <Text style={styles.primaryBtnText}>立即生成</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const verdict = computeVerdict(currentReport.rateChange);
  const vColor = VERDICT_COLORS[verdict];

  return (
    <SafeAreaView style={styles.container}>
      <PageHeader
        title={`${currentChild?.name ?? '孩子'}的周报`}
        onBack={() => router.back()}
        rightSlot={
          hasUnread ? (
            <View style={styles.unreadDot} />
          ) : undefined
        }
      />

      {/* 周次选择器 */}
      <View style={styles.weekNav}>
        <TouchableOpacity onPress={goPrev} hitSlop={10} style={styles.weekNavBtn}>
          <Text style={styles.weekNavIcon}>‹</Text>
        </TouchableOpacity>
        <View style={{ alignItems: 'center' }}>
          <Text style={styles.weekLabel}>{currentReport.weekLabel}</Text>
          {!isLatest && (
            <TouchableOpacity onPress={goLatest}>
              <Text style={styles.jumpLatest}>回到本周</Text>
            </TouchableOpacity>
          )}
        </View>
        <TouchableOpacity onPress={goNext} hitSlop={10} style={styles.weekNavBtn}>
          <Text style={styles.weekNavIcon}>›</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ===== 主亮点 banner ===== */}
        <View style={[styles.highlightBanner, { backgroundColor: vColor.bg }]}>
          <Text style={[styles.highlightEmoji]}>⭐</Text>
          <Text style={[styles.highlightText, { color: vColor.sub }]}>
            本周亮点
          </Text>
          <Text style={[styles.highlightTitle, { color: vColor.main }]}>
            {currentReport.highlight}
          </Text>
          <View style={[styles.verdictBadge, { backgroundColor: vColor.main + '22' }]}>
            <Text style={[styles.verdictText, { color: vColor.main }]}>
              {verdict === 'improve'
                ? `↑${currentReport.rateChange}%`
                : verdict === 'decline'
                ? `↓${Math.abs(currentReport.rateChange)}%`
                : '持平'}
            </Text>
            <Text style={[styles.verdictSub, { color: vColor.sub }]}>对比上周</Text>
          </View>
        </View>

        {/* ===== 完成率趋势 ===== */}
        <Section title="📈 完成率趋势" subtitle="本周每天习惯完成情况">
          <View style={styles.trendCard}>
            {currentReport.dailyRates.map((d, idx) => (
              <View key={idx} style={styles.trendRow}>
                <Text style={styles.trendDay}>{WEEKDAY_LABELS[idx]}</Text>
                <View style={styles.trendBarWrap}>
                  <View
                    style={[
                      styles.trendBar,
                      {
                        width: `${Math.max(4, d.rate)}%`,
                        backgroundColor:
                          d.rate >= 80 ? '#34D399' : d.rate >= 50 ? '#FBBF24' : '#F87171',
                      },
                    ]}
                  />
                </View>
                <Text style={styles.trendRate}>{d.rate}%</Text>
                <Text style={styles.trendCompleted}>
                  {d.completed}/{d.total}
                </Text>
              </View>
            ))}
          </View>
        </Section>

        {/* ===== 本周新获得勋章 ===== */}
        {currentReport.newMedals.length > 0 && (
          <Section title="🏅 本周新获得" subtitle={`解锁了 ${currentReport.newMedals.length} 枚新勋章`}>
            <View style={styles.medalList}>
              {currentReport.newMedals.map((m: WeekMedal, idx: number) => (
                <View key={idx} style={styles.medalItem}>
                  <Text style={styles.medalEmoji}>{m.icon}</Text>
                  <Text style={styles.medalName} numberOfLines={1}>
                    {m.name}
                  </Text>
                </View>
              ))}
            </View>
          </Section>
        )}

        {/* ===== 本周金句 ===== */}
        <Section title="💬 本周金句" subtitle="孩子最有趣的对话">
          <View style={styles.quoteCard}>
            <Text style={styles.quoteText}>{currentReport.goldenQuote}</Text>
          </View>
        </Section>

        {/* ===== 积分汇总 ===== */}
        <Section title="💰 本周积分" subtitle="积分成长轨迹">
          <View style={styles.pointsCard}>
            <View style={styles.pointsLeft}>
              <Text style={styles.pointsLabel}>获得</Text>
              <Text style={[styles.pointsValue, { color: '#16A34A' }]}>
                +{currentReport.weeklyPoints}
              </Text>
              <Text style={styles.pointsUnit}>分</Text>
            </View>
            <View style={styles.pointsDivider} />
            <View style={styles.pointsLeft}>
              <Text style={styles.pointsLabel}>累计</Text>
              <Text style={styles.pointsValue}>{currentReport.totalPoints}</Text>
              <Text style={styles.pointsUnit}>分</Text>
            </View>
          </View>
        </Section>

        {/* ===== 情绪趋势 + 关键词 ===== */}
        {currentReport.emotionDist.some((e) => e.count > 0) && (
          <Section title="📈 本周情绪趋势" subtitle="周一到周日，心情曲线">
            <EmotionTrendChart
              history={emotionHistory as any}
              childName={(currentReport as any).childName ?? '孩子'}
            />
            <View style={styles.emotionList}>
              {currentReport.emotionDist
                .filter((e) => e.count > 0)
                .map((e) => (
                  <View key={e.emotion} style={styles.emotionChip}>
                    <Text style={styles.emotionEmoji}>
                      {EMOTION_META[e.emotion].emoji}
                    </Text>
                    <Text style={styles.emotionLabel}>
                      {EMOTION_META[e.emotion].label}
                    </Text>
                    <Text style={styles.emotionCount}>×{e.count}</Text>
                  </View>
                ))}
            </View>
            <Text style={styles.emotionKeyword}>
              {summarizeEmotionKeywords(currentReport.emotionDist)}
            </Text>
          </Section>
        )}

        {/* ===== 情绪分布 ===== */}
        {currentReport.emotionDist.some((e) => e.count > 0) && (
          <Section title="❤️ 情绪分布" subtitle="本周孩子情绪状态">
            <View style={styles.emotionList}>
              {currentReport.emotionDist
                .filter((e) => e.count > 0)
                .map((e) => (
                  <View key={e.emotion} style={styles.emotionChip}>
                    <Text style={styles.emotionEmoji}>
                      {EMOTION_META[e.emotion].emoji}
                    </Text>
                    <Text style={styles.emotionLabel}>
                      {EMOTION_META[e.emotion].label}
                    </Text>
                    <Text style={styles.emotionCount}>×{e.count}</Text>
                  </View>
                ))}
            </View>
          </Section>
        )}

        {/* ===== 下周展望 ===== */}
        <Section title="📅 下周展望" subtitle="继续努力的小目标">
          <View style={styles.outlookCard}>
            <Text style={styles.outlookText}>{currentReport.nextOutlook}</Text>
          </View>
        </Section>

        <View style={{ height: 32 }} />
      </ScrollView>

      {/* ===== 底部按钮区 ===== */}
      <View style={styles.bottomBar}>
        <TouchableOpacity style={styles.secondaryBtn} onPress={handleRegenerate}>
          <Text style={styles.secondaryBtnText}>
            {isThisWeek ? '🔄 重新生成' : '查看本周'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.primaryBtn} onPress={handleShare}>
          <Text style={styles.primaryBtnText}>📤 分享</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

function computeVerdict(change: number): 'improve' | 'same' | 'decline' {
  if (change > 0) return 'improve';
  if (change < 0) return 'decline';
  return 'same';
}

function Section({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {subtitle ? <Text style={styles.sectionSubtitle}>{subtitle}</Text> : null}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: palette.bg.page ?? '#F2F4F7',
  },
  emptyWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  emptyEmoji: {
    fontSize: 56,
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 6,
  },
  emptyText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },

  unreadDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#EF4444',
  },

  weekNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  weekNavBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekNavIcon: {
    fontSize: 22,
    color: '#374151',
    lineHeight: 24,
  },
  weekLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#0F172A',
  },
  jumpLatest: {
    fontSize: 12,
    color: '#2563EB',
    marginTop: 2,
  },

  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.md,
    paddingBottom: 24,
  },

  highlightBanner: {
    borderRadius: radius.card,
    padding: 18,
    marginBottom: spacing.md,
    alignItems: 'center',
  },
  highlightEmoji: {
    fontSize: 32,
    marginBottom: 4,
  },
  highlightText: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 1,
    marginBottom: 6,
  },
  highlightTitle: {
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 22,
  },
  verdictBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 10,
    gap: 6,
  },
  verdictText: {
    fontSize: 14,
    fontWeight: '700',
  },
  verdictSub: {
    fontSize: 11,
  },

  section: {
    marginBottom: spacing.md,
  },
  sectionHeader: {
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  sectionSubtitle: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },

  trendCard: {
    backgroundColor: '#fff',
    borderRadius: radius.card,
    padding: spacing.md,
    ...Platform.select({
      web: { boxShadow: '0 1px 4px rgba(0,0,0,0.04)' },
      default: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 3,
        elevation: 1,
      },
    }),
  },
  trendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 5,
    gap: 8,
  },
  trendDay: {
    fontSize: 12,
    color: '#6B7280',
    width: 28,
  },
  trendBarWrap: {
    flex: 1,
    height: 12,
    backgroundColor: '#F3F4F6',
    borderRadius: 6,
    overflow: 'hidden',
  },
  trendBar: {
    height: '100%',
    borderRadius: 6,
  },
  trendRate: {
    fontSize: 11,
    color: '#374151',
    width: 36,
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
  },
  trendCompleted: {
    fontSize: 11,
    color: '#9CA3AF',
    width: 36,
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
  },

  medalList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  medalItem: {
    backgroundColor: '#fff',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
    alignItems: 'center',
    minWidth: 84,
    ...Platform.select({
      web: { boxShadow: '0 1px 4px rgba(0,0,0,0.04)' },
      default: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 3,
        elevation: 1,
      },
    }),
  },
  medalEmoji: {
    fontSize: 24,
    marginBottom: 2,
  },
  medalName: {
    fontSize: 11,
    color: '#374151',
  },

  quoteCard: {
    backgroundColor: '#FFFBEB',
    borderLeftWidth: 4,
    borderLeftColor: '#FBBF24',
    borderRadius: radius.card,
    padding: spacing.md,
  },
  quoteText: {
    fontSize: 15,
    color: '#92400E',
    fontStyle: 'italic',
    lineHeight: 22,
  },

  pointsCard: {
    backgroundColor: '#fff',
    borderRadius: radius.card,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    ...Platform.select({
      web: { boxShadow: '0 1px 4px rgba(0,0,0,0.04)' },
      default: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 3,
        elevation: 1,
      },
    }),
  },
  pointsLeft: {
    flex: 1,
    alignItems: 'center',
  },
  pointsLabel: {
    fontSize: 11,
    color: '#9CA3AF',
    marginBottom: 4,
  },
  pointsValue: {
    fontSize: 22,
    fontWeight: '700',
    color: '#0F172A',
  },
  pointsUnit: {
    fontSize: 11,
    color: '#9CA3AF',
    marginTop: 2,
  },
  pointsDivider: {
    width: 1,
    height: 36,
    backgroundColor: '#F3F4F6',
  },

  emotionList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  emotionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    gap: 6,
    ...Platform.select({
      web: { boxShadow: '0 1px 4px rgba(0,0,0,0.04)' },
      default: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 3,
        elevation: 1,
      },
    }),
  },
  emotionEmoji: {
    fontSize: 18,
  },
  emotionLabel: {
    fontSize: 13,
    color: '#374151',
  },
  emotionCount: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  emotionKeyword: {
    marginTop: 8,
    fontSize: 12,
    color: '#6B7280',
    fontStyle: 'italic',
  },

  outlookCard: {
    backgroundColor: '#EFF6FF',
    borderRadius: radius.card,
    padding: spacing.md,
  },
  outlookText: {
    fontSize: 14,
    color: '#1E40AF',
    lineHeight: 22,
  },

  bottomBar: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  secondaryBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 24,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
  },
  secondaryBtnText: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '600',
  },
  primaryBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 24,
    backgroundColor: palette.brand ?? '#FF8A65',
    alignItems: 'center',
  },
  primaryBtnText: {
    fontSize: 14,
    color: '#fff',
    fontWeight: '700',
  },
});