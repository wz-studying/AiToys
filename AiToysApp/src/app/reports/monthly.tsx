
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useChildStore } from '@/store';
import { calculateAge } from '@/api/childApi';
import { ScenarioEmpty } from '@/components/common/scenarioEmpty';
import { SkeletonList } from '@/components/common/skeleton';
import { HabitTrendChart } from '@/components/common/habitTrendChart';
import { EmotionPieChart, type PieDatum } from '@/components/common/emotionPieChart';
import {
  monthlyReportApi,
  getCurrentMonth,
  canGoNextMonth,
  EMOTION_PIE_COLORS,
  EMOTION_LABEL,
  type MonthlyReport,
} from '@/api/monthlyReportApi';
import { EMOTION_KEY_MAP, type EmotionKey } from '@/api/weeklyStatsApi';
import { boxShadowOf } from '@/styles/shadow';

import { chart } from '@/styles/decorTokens';
import { type SemanticColors } from '@/styles/semanticTokens';
import { createThemedStyles, useSemanticColors } from '@/styles/useThemedStyles';
export default function MonthlyReportPage() {
  const c = useSemanticColors();
  const styles = useStyles();

  const router = useRouter();
  const { currentChild } = useChildStore();

  const initial = getCurrentMonth();
  const [year, setYear] = useState<number>(initial.year);
  const [month, setMonth] = useState<number>(initial.month);
  const [report, setReport] = useState<MonthlyReport | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  const childId = currentChild?.id ?? null;
  const childName = currentChild?.childName ?? '小星星';

  const load = useCallback(
    async (y: number, m: number, isRefresh = false) => {
      if (!childId) {
        setLoading(false);
        return;
      }
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      try {
        const data = await monthlyReportApi.getMonthlyReport(childId, y, m, childName);
        setReport(data);
      } catch {
        setReport(null);
      } finally {
        if (isRefresh) setRefreshing(false);
        else setLoading(false);
      }
    },
    [childId, childName],
  );

  useEffect(() => {
    if (childId) load(year, month, false);
  }, [childId, year, month, load]);

  const onPrevMonth = useCallback(() => {
    setMonth((prev) => {
      if (prev === 1) {
        setYear((y) => y - 1);
        return 12;
      }
      return prev - 1;
    });
  }, []);

  const onNextMonth = useCallback(() => {
    if (!canGoNextMonth(year, month)) return;
    setMonth((prev) => {
      if (prev === 12) {
        setYear((y) => y + 1);
        return 1;
      }
      return prev + 1;
    });
  }, [year, month]);

  const onRefresh = useCallback(() => {
    if (childId) load(year, month, true);
  }, [childId, year, month, load]);

  // ===== 派生 =====
  const monthLabel = `${year}年${month}月 成长月报`;
  const canGoNext = canGoNextMonth(year, month);
  const ageLabel = useMemo(() => {
    if (!currentChild?.birthDate) return '';
    const years = calculateAge(currentChild.birthDate);
    if (years >= 1) return `${years}岁`;
    // 不足 1 岁显示月龄
    const birth = new Date(currentChild.birthDate);
    const months = (year - birth.getFullYear()) * 12 + (month - 1 - birth.getMonth());
    return `${Math.max(0, months)}月龄`;
  }, [currentChild?.birthDate, year, month]);

  const performanceBadge = useMemo(() => {
    const rate = report?.habitCompletionRate ?? 0;
    if (rate >= 80) return { text: '🌟 优秀', color: c.success };
    if (rate >= 50) return { text: '💪 加油', color: c.warning };
    return { text: '📈 努力', color: c.danger };
  }, [report?.habitCompletionRate]);

  // 折线图数据
  const trendData = useMemo(() => {
    if (!report) return [];
    return report.dailyPoints.map((d) => ({
      label: d.label,
      date: d.date,
      rate: d.rate,
    }));
  }, [report]);

  // 饼图数据
  const pieData = useMemo<PieDatum[]>(() => {
    if (!report) return [];
    const dist = report.emotionDistribution;
    return (Object.keys(dist) as unknown as EmotionKey[]).map((k) => ({
      key: k,
      label: EMOTION_LABEL[k],
      value: dist[k],
      color: EMOTION_PIE_COLORS[k],
    }));
  }, [report]);

  // 是否有任何数据
  const hasAnyData = useMemo(() => {
    if (!report) return false;
    return (
      report.habitTotal > 0 ||
      report.pointsEarned > 0 ||
      report.medals.length > 0 ||
      Object.values(report.emotionDistribution).some((v) => v > 0)
    );
  }, [report]);

  // ===== Render =====
  if (loading && !report) {
    return (
      <SafeAreaView style={styles.container}>
        <Header
          monthLabel={monthLabel}
          canGoNext={canGoNext}
          onPrev={onPrevMonth}
          onNext={onNextMonth}
          onBack={() => router.back()}
        />
        <View style={{ padding: 16 }}>
          <SkeletonList rows={6} rowHeight={72} spacing={12} />
        </View>
      </SafeAreaView>
    );
  }

  if (!childId) {
    return (
      <SafeAreaView style={styles.container}>
        <Header
          monthLabel={monthLabel}
          canGoNext={canGoNext}
          onPrev={onPrevMonth}
          onNext={onNextMonth}
          onBack={() => router.back()}
        />
        <View style={styles.emptyWrap}>
          <ScenarioEmpty
            icon="🧒"
            tone="success"
            title="还没有添加宝贝"
            description="先添加一个孩子，再查看他的成长月报"
            actionText="去添加"
            onAction={() => router.push('/(tabs)/profile')}
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Header
        monthLabel={monthLabel}
        canGoNext={canGoNext}
        onPrev={onPrevMonth}
        onNext={onNextMonth}
        onBack={() => router.back()}
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* 儿童信息卡 */}
        <ChildInfoCard
          report={report}
          childName={currentChild?.childName ?? '小宝贝'}
          ageLabel={ageLabel}
          badge={performanceBadge}
        />

        {/* 2x2 月度概览 */}
        <View style={styles.metricsGrid}>
          <MetricBlock
            icon="✅"
            label="打卡完成数"
            value={report ? `${report.habitDone}` : '0'}
            unit="次"
            color={chart.series[0]}
          />
          <MetricBlock
            icon="📋"
            label="总任务数"
            value={report ? `${report.habitTotal}` : '0'}
            unit="项"
            color={chart.series[2]}
          />
          <MetricBlock
            icon="📈"
            label="完成率"
            value={report ? `${report.habitCompletionRate}` : '0'}
            unit="%"
            color={chart.series[1]}
            highlight
          />
          <MetricBlock
            icon="⭐"
            label="获得积分"
            value={report ? `${report.pointsEarned}` : '0'}
            unit="分"
            color={chart.series[4]}
          />
        </View>

        {/* 习惯完成趋势 */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>📈 习惯完成趋势</Text>
          <Text style={styles.cardSubtitle}>
            共 {report?.dailyPoints.length ?? 0} 天数据
          </Text>
          <View style={styles.chartWrap}>
            <HabitTrendChart data={trendData} height={180} />
          </View>
        </View>

        {/* 情绪分布 */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>🎭 情绪分布</Text>
          <View style={styles.emotionRow}>
            <View style={styles.emotionLeft}>
              {report?.dominantEmotion ? (
                <>
                  <Text style={styles.emotionEmoji}>
                    {EMOTION_KEY_MAP[report.dominantEmotion].emoji}
                  </Text>
                  <Text style={styles.emotionDominantLabel}>
                    主导情绪
                  </Text>
                  <Text style={styles.emotionDominantName}>
                    {EMOTION_KEY_MAP[report.dominantEmotion].label}
                  </Text>
                  <Text style={styles.emotionDominantCount}>
                    {report.emotionDistribution[report.dominantEmotion]} 次
                  </Text>
                </>
              ) : (
                <Text style={styles.emotionNone}>暂无情绪记录</Text>
              )}
            </View>
            <View style={styles.emotionRight}>
              <EmotionPieChart data={pieData} size={120} />
            </View>
          </View>
          {/* 图例 */}
          <View style={styles.legend}>
            {pieData.map((d) => (
              <View key={d.key} style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: d.color }]} />
                <Text style={styles.legendLabel}>{d.label}</Text>
                <Text style={styles.legendCount}>{d.value}次</Text>
              </View>
            ))}
          </View>
        </View>

        {/* 勋章成就 */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.cardTitle}>🏅 本月解锁勋章</Text>
            <Text style={styles.cardSubtitle}>
              {report?.medals.length ?? 0} 个
            </Text>
          </View>
          {report && report.medals.length > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.medalsScroll}
            >
              {report.medals.map((m) => (
                <View key={m.id} style={styles.medalCard}>
                  <Text style={styles.medalIcon}>{m.icon}</Text>
                  <Text style={styles.medalName} numberOfLines={1}>
                    {m.name}
                  </Text>
                  <Text style={styles.medalDesc} numberOfLines={2}>
                    {m.description}
                  </Text>
                </View>
              ))}
            </ScrollView>
          ) : (
            <View style={styles.medalsEmpty}>
              <Text style={styles.medalsEmptyText}>
                本月还没有解锁勋章，坚持打卡挑战自己吧～
              </Text>
            </View>
          )}
        </View>

        {/* 其他统计 */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>📊 其他数据</Text>
          <View style={styles.otherRow}>
            <OtherStat
              icon="💬"
              label="对话消息数"
              value={report?.other.chatMessages ?? 0}
              unit="条"
            />
            <OtherStat
              icon="🧍"
              label="姿态提醒"
              value={report?.other.postureReminders ?? 0}
              unit="次"
            />
            <OtherStat
              icon="🔄"
              label="主动纠正"
              value={report?.other.selfCorrections ?? 0}
              unit="次"
            />
          </View>
        </View>

        {/* 全部为 0 时的轻提示 */}
        {!hasAnyData && (
          <View style={styles.noDataNote}>
            <Text style={styles.noDataText}>
              本月暂无成长数据,陪伴孩子一起开始吧～
            </Text>
          </View>
        )}

        <View style={{ height: 32 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

// =================== 子组件 ===================

function Header({
  monthLabel,
  canGoNext,
  onPrev,
  onNext,
  onBack,
}: {
  monthLabel: string;
  canGoNext: boolean;
  onPrev: () => void;
  onNext: () => void;
  onBack: () => void;
}) {
  const styles = useStyles();

  return (
    <View style={styles.header}>
      <TouchableOpacity onPress={onBack} hitSlop={10} style={styles.headerIcon}>
        <Text style={styles.backArrow}>←</Text>
      </TouchableOpacity>
      <Text style={styles.headerTitle} numberOfLines={1}>
        {monthLabel}
      </Text>
      <View style={styles.headerRight}>
        <TouchableOpacity onPress={onPrev} hitSlop={8} style={styles.monthBtn}>
          <Text style={styles.monthBtnText}>‹</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={onNext}
          hitSlop={8}
          style={[styles.monthBtn, !canGoNext && styles.monthBtnDisabled]}
          disabled={!canGoNext}
        >
          <Text style={[styles.monthBtnText, !canGoNext && styles.monthBtnTextDisabled]}>
            ›
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

function ChildInfoCard({
  report,
  childName,
  ageLabel,
  badge,
}: {
  report: MonthlyReport | null;
  childName: string;
  ageLabel: string;
  badge: { text: string; color: string };
}) {
  const styles = useStyles();

  return (
    <View style={styles.infoCard}>
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>{childName?.[0] || '🧒'}</Text>
      </View>
      <View style={{ flex: 1, marginLeft: 12 }}>
        <Text style={styles.childName} numberOfLines={1}>
          {childName}
        </Text>
        <Text style={styles.childAge}>{ageLabel || '—'}</Text>
      </View>
      <View style={[styles.badge, { backgroundColor: badge.color + '15' }]}>
        <Text style={[styles.badgeText, { color: badge.color }]}>
          {badge.text}
        </Text>
      </View>
    </View>
  );
}

function MetricBlock({
  icon,
  label,
  value,
  unit,
  color,
  highlight,
}: {
  icon: string;
  label: string;
  value: string;
  unit: string;
  color: string;
  highlight?: boolean;
}) {
  const styles = useStyles();

  return (
    <View style={[styles.metricBlock, highlight && { borderColor: color }]}>
      <Text style={styles.metricIcon}>{icon}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
      <View style={styles.metricValueRow}>
        <Text style={[styles.metricValue, { color }]}>{value}</Text>
        <Text style={styles.metricUnit}>{unit}</Text>
      </View>
    </View>
  );
}

function OtherStat({
  icon,
  label,
  value,
  unit,
}: {
  icon: string;
  label: string;
  value: number;
  unit: string;
}) {
  const styles = useStyles();

  return (
    <View style={styles.otherStat}>
      <Text style={styles.otherIcon}>{icon}</Text>
      <Text style={styles.otherValue}>{value}</Text>
      <Text style={styles.otherUnit}>{unit}</Text>
      <Text style={styles.otherLabel}>{label}</Text>
    </View>
  );
}

// =================== 样式 ===================

const makeStyles = (c: SemanticColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.cardAlt },
  scroll: { paddingBottom: 24 },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: c.card,
    borderBottomWidth: 1,
    borderBottomColor: c.border,
  },
  headerIcon: {
    width: 40,
    height: 40,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  backArrow: {
    fontSize: 26,
    color: c.textPrimary,
    lineHeight: 28,
  },
  headerTitle: {
    flex: 1,
    fontSize: 17,
    fontWeight: '600',
    color: c.textPrimary,
    textAlign: 'center',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  monthBtn: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: c.divider,
    marginLeft: 6,
  },
  monthBtnDisabled: { backgroundColor: c.cardAlt },
  monthBtnText: { fontSize: 18, color: c.textPrimary, lineHeight: 20 },
  monthBtnTextDisabled: { color: c.textTertiary },

  // 儿童信息卡
  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.card,
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 12,
    padding: 16,
    borderRadius: 12,
    ...Platform.select({
      web: { boxShadow: boxShadowOf({ y: 1, blur: 4, color: c.textPrimary, opacity: 0.04 }) },
      default: {
        boxShadow: boxShadowOf({ y: 1, blur: 3, color: c.textPrimary, opacity: 0.04 }),
        elevation: 1,
      },
    }),
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: c.tints.green,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 22,
    fontWeight: '700',
    color: c.success,
  },
  childName: { fontSize: 18, fontWeight: '700', color: c.textPrimary },
  childAge: { fontSize: 12, color: c.textSecondary, marginTop: 4 },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  badgeText: { fontSize: 13, fontWeight: '600' },

  // 2x2 概览
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 12,
    marginBottom: 4,
  },
  metricBlock: {
    width: '46%',
    backgroundColor: c.card,
    marginHorizontal: '2%',
    marginBottom: 12,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'transparent',
    ...Platform.select({
      web: { boxShadow: boxShadowOf({ y: 1, blur: 4, color: c.textPrimary, opacity: 0.04 }) },
      default: {
        boxShadow: boxShadowOf({ y: 1, blur: 3, color: c.textPrimary, opacity: 0.04 }),
        elevation: 1,
      },
    }),
  },
  metricIcon: { fontSize: 24, marginBottom: 6 },
  metricLabel: { fontSize: 12, color: c.textSecondary, marginBottom: 6 },
  metricValueRow: { flexDirection: 'row', alignItems: 'baseline' },
  metricValue: { fontSize: 22, fontWeight: '700' },
  metricUnit: { fontSize: 12, color: c.textTertiary, marginLeft: 4 },

  // 卡片通用
  card: {
    backgroundColor: c.card,
    marginHorizontal: 16,
    marginBottom: 12,
    padding: 16,
    borderRadius: 12,
    ...Platform.select({
      web: { boxShadow: boxShadowOf({ y: 1, blur: 4, color: c.textPrimary, opacity: 0.04 }) },
      default: {
        boxShadow: boxShadowOf({ y: 1, blur: 3, color: c.textPrimary, opacity: 0.04 }),
        elevation: 1,
      },
    }),
  },
  cardTitle: { fontSize: 16, fontWeight: '700', color: c.textPrimary },
  cardSubtitle: {
    fontSize: 12,
    color: c.textTertiary,
    marginTop: 2,
    marginBottom: 12,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: 12,
  },

  // 折线图
  chartWrap: { marginLeft: -8 },

  // 情绪
  emotionRow: { flexDirection: 'row', alignItems: 'center' },
  emotionLeft: { flex: 1, alignItems: 'center' },
  emotionRight: { marginLeft: 12 },
  emotionEmoji: { fontSize: 40 },
  emotionDominantLabel: { fontSize: 12, color: c.textTertiary, marginTop: 6 },
  emotionDominantName: { fontSize: 18, fontWeight: '700', color: c.textPrimary, marginTop: 2 },
  emotionDominantCount: { fontSize: 12, color: c.textSecondary, marginTop: 2 },
  emotionNone: { color: c.textTertiary, fontSize: 13 },

  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 12,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '50%',
    paddingVertical: 4,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 6,
  },
  legendLabel: { fontSize: 12, color: c.textPrimary, flex: 1 },
  legendCount: { fontSize: 12, color: c.textTertiary },

  // 勋章
  medalsScroll: { paddingRight: 8 },
  medalCard: {
    width: 120,
    backgroundColor: c.warmSurface,
    borderRadius: 12,
    padding: 12,
    marginRight: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: c.warmBorder,
  },
  medalIcon: { fontSize: 36, marginBottom: 6 },
  medalName: {
    fontSize: 13,
    fontWeight: '700',
    color: c.textPrimary,
    textAlign: 'center',
  },
  medalDesc: {
    fontSize: 11,
    color: c.textSecondary,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 16,
  },
  medalsEmpty: { paddingVertical: 16, alignItems: 'center' },
  medalsEmptyText: { color: c.textTertiary, fontSize: 13 },

  // 其他
  otherRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  otherStat: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
  },
  otherIcon: { fontSize: 22, marginBottom: 4 },
  otherValue: { fontSize: 18, fontWeight: '700', color: c.textPrimary },
  otherUnit: { fontSize: 10, color: c.textTertiary, marginTop: -2 },
  otherLabel: { fontSize: 11, color: c.textSecondary, marginTop: 4 },

  // 无数据兜底
  emptyWrap: { flex: 1, justifyContent: 'center' },
  noDataNote: {
    marginHorizontal: 16,
    marginTop: 8,
    padding: 12,
    backgroundColor: c.warmSoft,
    borderRadius: 8,
    alignItems: 'center',
  },
  noDataText: { color: c.warningText, fontSize: 13 },
});

const useStyles = createThemedStyles(makeStyles);
