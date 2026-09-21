/**
 * 成长周报页
 * 路由：/reports/weekly
 *
 * 区块：
 *  1. 顶部导航（← + 标题 + 日期选择器 📅）
 *  2. 周报头部：周范围 + 孩子名 + 头像 + 周总结语
 *  3. 核心指标 4 卡（环形进度 / 主导情绪 / 积分 / 勋章）
 *  4. 习惯完成日历（本周 7 天）
 *  5. 情绪分布柱状图（SVG 自绘）
 *  6. 分析建议（情绪趋势 + 习惯建议 + 激励语）
 *  7. 底部：分享 + 查看月报
 *
 * 数据：GET /children/{id}/weekly-stats?week_start=
 *      后端未实现时返回 null，走空态
 *
 * 所有 hook 顺序固定
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
  Modal,
  Pressable,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useChildStore, alert } from '@/store';
import {
  weeklyStatsApi,
  EMOTION_KEY_MAP,
  getWeekStart,
  formatYMD,
  formatWeekRange,
  FALLBACK_ENCOURAGEMENTS,
  type WeeklyStats,
  type DayStats,
  type EmotionKey,
} from '@/api/weeklyStatsApi';
import { pointsApi } from '@/api/pointsApi';
import { generateAISummary } from '@/utils/aiSummaryGeneratorUtils';
import { AISummaryCard } from '@/components/common/aiSummaryCard';
import { ScenarioEmpty, EMPTY_SCENARIOS } from '@/components/common/scenarioEmpty';
import { PageLoading } from '@/components/common/pageLoading';
import { PAGE_TITLE, MSG } from '@/constants/messages';
import { calculateAge } from '@/api/childApi';
import { PageHeader } from '@/components/ui';
import { EmotionTrendChart } from '@/app/habit/components/emotionTrendChart';

export default function WeeklyReportPage() {
  const router = useRouter();
  const { currentChild, children, fetchChildren, selectChild } = useChildStore();

  // ===== 全部 hook =====
  const [weekStart, setWeekStart] = useState<Date>(getWeekStart());
  const [stats, setStats] = useState<WeeklyStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [encouragement, setEncouragement] = useState<string>('');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [switchingWeek, setSwitchingWeek] = useState(false);

  // ===== 加载数据 =====
  const childId = currentChild?.id;

  useEffect(() => {
    fetchChildren();
  }, [fetchChildren]);

  useEffect(() => {
    if (!currentChild && children.length > 0) {
      selectChild(children[0].id);
    }
  }, [currentChild, children, selectChild]);

  const loadStats = useCallback(
    async (week: Date) => {
      if (!childId) return;
      setLoading(true);
      setSwitchingWeek(true);
      try {
        const data = await weeklyStatsApi.getWeeklyStats(
          childId,
          formatYMD(week),
          currentChild?.childName || '小星星',
        );

        // 额外获取本周解锁的勋章数量
        const weeklyAchievements = await weeklyStatsApi.getWeeklyAchievements(
          childId,
          formatYMD(week),
        );

        // 额外获取本周积分（从积分系统按周聚合）
        const weeklyPoints = await pointsApi.getWeeklyPoints(
          childId,
          formatYMD(week),
        );

        // 合并勋章数量和积分到 stats
        if (data) {
          data.achievementUnlocked = weeklyAchievements;
          // 优先使用积分系统的精确数据，否则用周报的估算数据
          data.pointsEarned = weeklyPoints > 0 ? weeklyPoints : data.pointsEarned;
        }

        setStats(data);
        // 激励语（API 内部已有回退）
        const enc = await weeklyStatsApi.getRandomEncouragement();
        if (enc) setEncouragement(enc);
      } catch (e) {
        console.warn('[weekly] loadStats 降级到 Mock', e);
      } finally {
        setLoading(false);
        setSwitchingWeek(false);
      }
    },
    [childId, currentChild?.childName],
  );

  useEffect(() => {
    if (childId) loadStats(weekStart);
  }, [childId, weekStart, loadStats]);

  // ===== 派生数据 =====
  const weekEnd = useMemo(() => {
    const d = new Date(weekStart);
    d.setDate(d.getDate() + 6);
    return d;
  }, [weekStart]);

  const weekRangeText = useMemo(
    () => `${weekStart.getFullYear()}年${formatWeekRange(weekStart, weekEnd)}`,
    [weekStart, weekEnd],
  );

  const aiSummary = useMemo(
    () => stats ? generateAISummary({ stats, childName: currentChild?.childName }) : null,
    [stats, currentChild?.childName],
  );

  // 7 天（周一到周日）
  const weekDays = useMemo(() => {
    const arr: DayStats[] = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(weekStart);
      d.setDate(d.getDate() + i);
      const date = formatYMD(d);
      const found = stats?.dailyStats?.find((s) => s.date === date);
      arr.push(
        found || {
          date,
          habitDone: 0,
          habitTotal: 0,
          emotionType: undefined,
        },
      );
    }
    return arr;
  }, [stats, weekStart]);

  const dominantEmotion = stats?.dominantEmotion ?? null;
  const hasAnyData =
    stats &&
    ((stats.dailyStats?.length ?? 0) > 0 ||
      stats.pointsEarned > 0 ||
      (stats.habitCompletionRate ?? 0) > 0);

  // ===== 操作 =====
  const goPrevWeek = () => {
    const d = new Date(weekStart);
    d.setDate(d.getDate() - 7);
    setWeekStart(d);
  };
  const goNextWeek = () => {
    const d = new Date(weekStart);
    d.setDate(d.getDate() + 7);
    setWeekStart(d);
  };
  const goCurrentWeek = () => setWeekStart(getWeekStart());

  const handleShare = () => {
    if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.share) {
      navigator
        .share({
          title: `${currentChild?.childName || '孩子'}的成长周报`,
          text: `${weekRangeText}\n${encouragement}`,
        })
        .catch(() => {});
    } else {
      alert.alert('提示', MSG.ShareNotSupported);
    }
  };

  // ===== 渲染 =====
  if (loading) {
    return (
      <View style={styles.fullCenter}>
        <ActivityIndicator color="#007AFF" size="large" />
        <Text style={styles.loadingText}>周报生成中...</Text>
      </View>
    );
  }

  if (!stats || !hasAnyData) {
    return (
      <SafeAreaView style={styles.container}>
        <Header
          weekRangeText={weekRangeText}
          onPrev={goPrevWeek}
          onNext={goNextWeek}
          onPick={() => setPickerOpen(true)}
          onBack={() => router.back()}
        />
        <View style={styles.empty}>
          <ScenarioEmpty {...EMPTY_SCENARIOS.weeklyReport} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Header
        weekRangeText={weekRangeText}
        onPrev={goPrevWeek}
        onNext={goNextWeek}
        onPick={() => setPickerOpen(true)}
        onBack={() => router.back()}
      />

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* AI 周报总结 */}
        {aiSummary ? (
          <AISummaryCard paragraphs={aiSummary.paragraphs} />
        ) : null}

        {/* 周报头部 */}
        <View style={styles.heroCard}>
          <View style={styles.heroTop}>
            <View style={styles.childAvatar}>
              <Text style={styles.childAvatarText}>
                {currentChild?.childName?.[0] || '孩'}
              </Text>
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.childName}>
                {currentChild?.childName || '小宝贝'}
              </Text>
              <Text style={styles.childMeta}>
                {currentChild?.birthDate
                  ? `${calculateAge(currentChild.birthDate)}岁`
                  : ''}
              </Text>
            </View>
            <TouchableOpacity onPress={goCurrentWeek} style={styles.todayBtn}>
              <Text style={styles.todayBtnText}>本周</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.summary}>{stats.analysisSummary || generateDefaultSummary(stats)}</Text>
        </View>

        {/* 核心指标 */}
        <View style={styles.metricsRow}>
          <MetricCard
            icon="📋"
            label="习惯完成率"
            value={`${Math.round(stats.habitCompletionRate)}%`}
            color="#007AFF"
            renderRight={
              <RingProgress
                value={stats.habitCompletionRate / 100}
                color="#007AFF"
                size={56}
                stroke={6}
              />
            }
          />
          <MetricCard
            icon="😊"
            label="主导情绪"
            value={
              dominantEmotion
                ? EMOTION_KEY_MAP[dominantEmotion].label
                : '—'
            }
            color={dominantEmotion ? EMOTION_KEY_MAP[dominantEmotion].color : '#9AA3B2'}
            renderRight={
              <Text style={styles.metricEmoji}>
                {dominantEmotion
                  ? EMOTION_KEY_MAP[dominantEmotion].emoji
                  : '😐'}
              </Text>
            }
          />
          <MetricCard
            icon="⭐"
            label="本周积分"
            value={`+${stats.pointsEarned}`}
            color="#FF9500"
            renderRight={<Text style={styles.metricPoints}>分</Text>}
          />
          <MetricCard
            icon="🏅"
            label="解锁勋章"
            value={`${stats.achievementUnlocked} 个`}
            color="#34C759"
            renderRight={<Text style={styles.metricPoints}></Text>}
          />
        </View>

        {/* 习惯日历 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>本周习惯完成</Text>
          <View style={styles.dayGrid}>
            {weekDays.map((d, i) => {
              const day = new Date(d.date);
              const isToday = formatYMD(day) === formatYMD(new Date());
              const hasTask = d.habitTotal > 0;
              const isFull = hasTask && d.habitDone >= d.habitTotal;
              const partial = hasTask && d.habitDone > 0 && d.habitDone < d.habitTotal;
              const dayLabel = ['一', '二', '三', '四', '五', '六', '日'][i];
              return (
                <TouchableOpacity
                  key={d.date}
                  style={[
                    styles.dayCell,
                    isToday && styles.dayCellToday,
                  ]}
                  activeOpacity={0.7}
                  onPress={() => router.push(`/habit/day/${d.date}` as any)}
                >
                  <Text style={[styles.dayLabel, isToday && styles.dayLabelToday]}>
                    周{dayLabel}
                  </Text>
                  <Text style={[styles.dayNum, isToday && styles.dayNumToday]}>
                    {day.getDate()}
                  </Text>
                  <View style={styles.dayStatusWrap}>
                    {!hasTask ? (
                      <Text style={styles.dayDash}>—</Text>
                    ) : isFull ? (
                      <Text style={styles.dayOk}>✅</Text>
                    ) : partial ? (
                      <Text style={styles.dayPartial}>
                        {d.habitDone}/{d.habitTotal}
                      </Text>
                    ) : (
                      <Text style={styles.dayFail}>❌</Text>
                    )}
                  </View>
                  {d.emotionType ? (
                    <Text style={styles.dayEmotion}>
                      {EMOTION_KEY_MAP[d.emotionType].emoji}
                    </Text>
                  ) : null}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* 情绪分布 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>本周情绪分布</Text>
          <EmotionBarChart distribution={stats.emotionDistribution} />
          {dominantEmotion ? (
            <Text style={styles.dominantText}>
              占比最高：{EMOTION_KEY_MAP[dominantEmotion].emoji}{' '}
              {EMOTION_KEY_MAP[dominantEmotion].label}（{stats.emotionDistribution[dominantEmotion]} 次）
            </Text>
          ) : null}
        </View>

        {/* 本周情绪趋势（任务规范：折线图 + 7 天 emoji + 异常预警） */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📈 本周情绪趋势</Text>
          <View style={{ alignItems: 'center', marginTop: 4 }}>
            <EmotionTrendChart
              history={weekDays
                .filter((d) => !!d.emotionType)
                .map((d) => ({
                  emotionType: d.emotionType as unknown as 'happy' | 'calm' | 'sad' | 'angry' | 'scared',
                  recordedAt: d.date + 'T12:00:00Z',
                }))}
              childName={currentChild?.childName ?? '孩子'}
            />
          </View>
          <Text style={styles.dominantText}>
            {summarizeEmotionKeywords(stats.emotionDistribution)}
          </Text>
        </View>

        {/* 建议 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>分析与建议</Text>
          {(stats.suggestions || generateDefaultSuggestions(stats)).map((s, i) => (
            <View key={i} style={styles.suggestionRow}>
              <Text style={styles.suggestionBullet}>💡</Text>
              <Text style={styles.suggestionText}>{s}</Text>
            </View>
          ))}
          {encouragement ? (
            <View style={styles.encourageBox}>
              <Text style={styles.encourageEmoji}>🌟</Text>
              <Text style={styles.encourageText}>{encouragement}</Text>
            </View>
          ) : null}
        </View>

        {/* 底部操作 */}
        <View style={styles.bottomActions}>
          <TouchableOpacity style={styles.shareBtn} onPress={handleShare}>
            <Text style={styles.shareBtnText}>📤 分享周报</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.monthLink}
            onPress={() => router.push('/reports/monthly' as any)}
          >
            <Text style={styles.monthLinkText}>查看完整月报 →</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.monthLink}
            onPress={() => router.push('/habit/report' as any)}
          >
            <Text style={styles.monthLinkText}>📜 查看历史周报（含手动重新生成）</Text>
          </TouchableOpacity>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>

      <WeekPicker
        visible={pickerOpen}
        current={weekStart}
        onClose={() => setPickerOpen(false)}
        onPick={(d) => {
          setWeekStart(getWeekStart(d));
          setPickerOpen(false);
        }}
      />

      <PageLoading visible={switchingWeek} text="加载中..." />
    </SafeAreaView>
  );
}

// ============== Header ==============
function Header({
  weekRangeText,
  onBack,
  onPrev,
  onNext,
  onPick,
}: {
  weekRangeText: string;
  onBack: () => void;
  onPrev: () => void;
  onNext: () => void;
  onPick: () => void;
}) {
  return (
    <View style={styles.header}>
      <TouchableOpacity onPress={onBack} hitSlop={10}>
        <Text style={styles.backArrow}>←</Text>
      </TouchableOpacity>
      <Text style={styles.headerTitle}>{PAGE_TITLE.WeeklyReport}</Text>
      <TouchableOpacity onPress={onPick} hitSlop={10}>
        <Text style={styles.headerIcon}>📅</Text>
      </TouchableOpacity>
    </View>
  );
}

// ============== 指标卡 ==============
function MetricCard({
  icon,
  label,
  value,
  color,
  renderRight,
}: {
  icon: string;
  label: string;
  value: string;
  color: string;
  renderRight?: React.ReactNode;
}) {
  return (
    <View style={styles.metricCard}>
      <View
        style={[
          styles.metricIconWrap,
          { backgroundColor: color + '22' },
        ]}
      >
        <Text style={styles.metricIcon}>{icon}</Text>
      </View>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={[styles.metricValue, { color }]}>{value}</Text>
      {renderRight ? <View style={{ marginTop: 4 }}>{renderRight}</View> : null}
    </View>
  );
}

// ============== 环形进度（极简）==============
function RingProgress({
  value,
  color,
  size = 56,
  stroke = 6,
}: {
  value: number;
  color: string;
  size?: number;
  stroke?: number;
}) {
  const radius = (size - stroke) / 2;
  const c = 2 * Math.PI * radius;
  const offset = c * (1 - Math.max(0, Math.min(1, value)));

  if (Platform.OS === 'web') {
    return (
      <View style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="#E5E7EB"
            strokeWidth={stroke}
            fill="none"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={color}
            strokeWidth={stroke}
            strokeLinecap="round"
            fill="none"
            strokeDasharray={c}
            strokeDashoffset={offset}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        </svg>
        <View style={[styles.ringCenter, { width: size, height: size }]}>
          <Text style={[styles.ringText, { color }]}>
            {Math.round(value * 100)}%
          </Text>
        </View>
      </View>
    );
  }
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: stroke,
        borderColor: color,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={[styles.ringText, { color, fontSize: size / 3.5 }]}>
        {Math.round(value * 100)}%
      </Text>
    </View>
  );
}

// ============== 情绪柱状图（SVG / View 兜底）==============
function EmotionBarChart({
  distribution,
}: {
  distribution: Record<EmotionKey, number>;
}) {
  const data = (Object.keys(EMOTION_KEY_MAP) as unknown as EmotionKey[]).map(
    (k) => ({
      key: k,
      label: EMOTION_KEY_MAP[k].label,
      emoji: EMOTION_KEY_MAP[k].emoji,
      color: EMOTION_KEY_MAP[k].color,
      value: distribution[k] || 0,
    }),
  );
  const max = Math.max(...data.map((d) => d.value), 1);
  const total = data.reduce((s, d) => s + d.value, 0);

  return (
    <View style={styles.chartWrap}>
      {data.map((d) => {
        const h = (d.value / max) * 80 + 4;
        return (
          <View key={d.key} style={styles.barCol}>
            <Text style={styles.barValue}>{d.value}</Text>
            <View
              style={[
                styles.bar,
                {
                  height: h,
                  backgroundColor: d.color,
                },
              ]}
            />
            <Text style={styles.barEmoji}>{d.emoji}</Text>
            <Text style={styles.barLabel}>{d.label}</Text>
          </View>
        );
      })}
      {total === 0 ? (
        <View style={styles.chartEmpty}>
          <Text style={styles.chartEmptyText}>本周暂无情绪数据</Text>
        </View>
      ) : null}
    </View>
  );
}

// ============== 周选择器 ==============
function WeekPicker({
  visible,
  current,
  onClose,
  onPick,
}: {
  visible: boolean;
  current: Date;
  onClose: () => void;
  onPick: (d: Date) => void;
}) {
  const weeks = useMemo(() => {
    const arr: Date[] = [];
    const base = getWeekStart();
    for (let i = -4; i <= 4; i++) {
      const d = new Date(base);
      d.setDate(d.getDate() + i * 7);
      arr.push(d);
    }
    return arr;
  }, []);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.modalMask} onPress={onClose}>
        <View style={styles.modalSheet}>
          <View style={styles.modalHandle} />
          <Text style={styles.modalTitle}>选择周</Text>
          <ScrollView style={{ maxHeight: 320 }}>
            {weeks.map((w) => {
              const end = new Date(w);
              end.setDate(end.getDate() + 6);
              const active = formatYMD(w) === formatYMD(current);
              return (
                <TouchableOpacity
                  key={formatYMD(w)}
                  style={[styles.weekRow, active && styles.weekRowActive]}
                  onPress={() => onPick(w)}
                >
                  <Text
                    style={[styles.weekText, active && styles.weekTextActive]}
                  >
                    {w.getMonth() + 1}月{w.getDate()}日 - {end.getMonth() + 1}月
                    {end.getDate()}日
                  </Text>
                  {active ? <Text style={styles.weekCheck}>✓</Text> : null}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      </Pressable>
    </Modal>
  );
}

// ============== 工具：把情绪分布汇总成"本周情绪关键词"（任务规范） ==============
function summarizeEmotionKeywords(
  dist: Record<EmotionKey, number>,
): string {
  const parts: string[] = [];
  const order: EmotionKey[] = [1, 2, 3, 4, 5];
  for (const k of order) {
    const n = dist[k] || 0;
    if (n > 0) parts.push(`${EMOTION_KEY_MAP[k].label}${n}次`);
  }
  if (parts.length === 0) return '本周暂无情绪记录';
  return `本周情绪关键词：${parts.join('、')}`;
}

// ============== 工具：根据数据生成默认建议 ==============
function generateDefaultSummary(s: WeeklyStats): string {
  const rate = Math.round(s.habitCompletionRate);
  const emotion = s.dominantEmotion
    ? EMOTION_KEY_MAP[s.dominantEmotion].label
    : '平稳';
  if (rate >= 80) {
    return `这周表现非常棒！习惯完成率高达 ${rate}%，主导情绪为「${emotion}」，继续保持！`;
  }
  if (rate >= 50) {
    return `这周表现不错！完成了 ${rate}% 的习惯，主导情绪为「${emotion}」，继续加油！`;
  }
  return `本周习惯完成率为 ${rate}%，主导情绪为「${emotion}」，多陪伴孩子一起成长~`;
}

function generateDefaultSuggestions(s: WeeklyStats): string[] {
  const tips: string[] = [];
  if (s.habitCompletionRate < 70) {
    tips.push('习惯完成率偏低，可以试着把任务拆小一点、设置更具体的奖励');
  } else if (s.habitCompletionRate < 100) {
    tips.push('继续保持，争取下周 100% 完成');
  } else {
    tips.push('习惯坚持得很好！可以给孩子解锁一个新挑战了');
  }
  if (s.dominantEmotion && [3, 4].includes(s.dominantEmotion)) {
    tips.push('本周出现了较多负面情绪，建议多和孩子聊聊、安排户外活动');
  } else if (s.dominantEmotion === 5) {
    tips.push('本周出现了害怕情绪，关注孩子的具体焦虑来源');
  } else {
    tips.push('情绪整体平稳，多倾听孩子的心声');
  }
  if (s.pointsEarned < 30) {
    tips.push('本周积分较少，可以一起回顾下哪些习惯值得肯定');
  }
  return tips;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F2F4F7' },
  fullCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F2F4F7',
  },
  loadingText: { marginTop: 12, color: '#6B7280', fontSize: 14 },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  backArrow: { fontSize: 28, color: '#0F172A', lineHeight: 28 },
  headerTitle: { fontSize: 17, fontWeight: '600', color: '#0F172A' },
  headerIcon: { fontSize: 22 },

  scroll: { paddingBottom: 24 },

  // ===== Hero =====
  heroCard: {
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 16,
    padding: 16,
    ...Platform.select({
      web: { boxShadow: '0 4px 14px rgba(15, 23, 42, 0.05)' },
      default: {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 2,
      },
    }),
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  childAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFE5D0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  childAvatarText: { fontSize: 20, fontWeight: '700', color: '#FF9500' },
  childName: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
  },
  childMeta: { fontSize: 12, color: '#6B7280', marginTop: 2 },
  todayBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: '#E8F2FF',
  },
  todayBtnText: { color: '#007AFF', fontWeight: '600', fontSize: 12 },
  summary: {
    fontSize: 14,
    color: '#0F172A',
    lineHeight: 22,
    backgroundColor: '#F9FAFB',
    padding: 12,
    borderRadius: 10,
  },

  // ===== 指标卡 =====
  metricsRow: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    marginBottom: 8,
  },
  metricCard: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: '#fff',
    marginHorizontal: 4,
    paddingVertical: 12,
    borderRadius: 12,
    ...Platform.select({
      web: { boxShadow: '0 2px 8px rgba(15, 23, 42, 0.04)' },
      default: {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 3,
        elevation: 1,
      },
    }),
  },
  metricIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  metricIcon: { fontSize: 16 },
  metricLabel: { fontSize: 11, color: '#9AA3B2', marginBottom: 4 },
  metricValue: { fontSize: 16, fontWeight: '700' },
  metricEmoji: { fontSize: 24 },
  metricPoints: { fontSize: 12, color: '#6B7280' },

  ringCenter: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringText: { fontSize: 12, fontWeight: '700' },

  // ===== 区块 =====
  section: {
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 16,
    padding: 16,
    ...Platform.select({
      web: { boxShadow: '0 2px 8px rgba(15, 23, 42, 0.04)' },
      default: {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 3,
        elevation: 1,
      },
    }),
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 12,
  },

  // ===== 日历 =====
  dayGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  dayCell: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    marginHorizontal: 2,
    borderRadius: 8,
    backgroundColor: '#F9FAFB',
  },
  dayCellToday: { backgroundColor: '#E8F2FF' },
  dayLabel: { fontSize: 10, color: '#9AA3B2', marginBottom: 2 },
  dayLabelToday: { color: '#007AFF', fontWeight: '600' },
  dayNum: { fontSize: 16, fontWeight: '700', color: '#0F172A', marginBottom: 4 },
  dayNumToday: { color: '#007AFF' },
  dayStatusWrap: { minHeight: 18 },
  dayDash: { fontSize: 12, color: '#9AA3B2' },
  dayOk: { fontSize: 14 },
  dayPartial: { fontSize: 10, color: '#FF9500', fontWeight: '700' },
  dayFail: { fontSize: 14 },
  dayEmotion: { fontSize: 14, marginTop: 2 },

  // ===== 柱状图 =====
  chartWrap: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
    height: 130,
    paddingVertical: 8,
  },
  barCol: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  barValue: {
    fontSize: 11,
    color: '#0F172A',
    fontWeight: '700',
    marginBottom: 4,
  },
  bar: {
    width: '60%',
    borderRadius: 4,
  },
  barEmoji: { fontSize: 18, marginTop: 4 },
  barLabel: { fontSize: 10, color: '#9AA3B2', marginTop: 2 },
  chartEmpty: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chartEmptyText: { color: '#9AA3B2', fontSize: 12 },

  dominantText: {
    textAlign: 'center',
    fontSize: 13,
    color: '#0F172A',
    marginTop: 8,
    fontWeight: '600',
  },

  // ===== 建议 =====
  suggestionRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginVertical: 4,
  },
  suggestionBullet: { fontSize: 14, marginRight: 8, marginTop: 1 },
  suggestionText: {
    flex: 1,
    fontSize: 13,
    color: '#0F172A',
    lineHeight: 22,
  },
  encourageBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF5E0',
    padding: 12,
    borderRadius: 10,
    marginTop: 12,
  },
  encourageEmoji: { fontSize: 22, marginRight: 8 },
  encourageText: {
    flex: 1,
    fontSize: 13,
    color: '#7A4A00',
    fontWeight: '500',
  },

  // ===== 底部操作 =====
  bottomActions: {
    paddingHorizontal: 16,
    marginTop: 4,
  },
  shareBtn: {
    height: 48,
    borderRadius: 12,
    backgroundColor: '#007AFF',
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      web: { boxShadow: '0 4px 12px rgba(0, 122, 255, 0.3)' },
      default: {
        shadowColor: '#007AFF',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 3,
      },
    }),
  },
  shareBtnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  monthLink: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  monthLinkText: { color: '#007AFF', fontSize: 14, fontWeight: '500' },

  // ===== 空态 =====
  empty: { alignItems: 'center', paddingVertical: 100, paddingHorizontal: 24 },
  emptyEmoji: { fontSize: 72, marginBottom: 16 },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 8,
  },
  emptyDesc: { fontSize: 14, color: '#6B7280', marginBottom: 4 },
  emptyTip: { fontSize: 12, color: '#9AA3B2', marginTop: 8 },

  // ===== Modal =====
  modalMask: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 24,
  },
  modalHandle: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E5E7EB',
    marginVertical: 8,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    paddingVertical: 8,
  },
  weekRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  weekRowActive: { backgroundColor: '#E8F2FF' },
  weekText: { flex: 1, fontSize: 14, color: '#0F172A' },
  weekTextActive: { color: '#007AFF', fontWeight: '600' },
  weekCheck: { color: '#007AFF', fontWeight: '700', fontSize: 16 },
});
