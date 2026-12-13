import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  SafeAreaView,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';

import { alert } from '@/store';
import { EMOTION_KEY_MAP, type EmotionKey } from '@/api/weeklyStatsApi';
import { calculateAge } from '@/api/childApi';
import { generateAISummary } from '@/utils/aiSummaryGeneratorUtils';
import { AISummaryCard } from '@/components/common/aiSummaryCard';
import { ScenarioEmpty, EMPTY_SCENARIOS } from '@/components/common/scenarioEmpty';
import { PageLoading } from '@/components/common/pageLoading';
import { MSG } from '@/constants/messages';
import { EmotionTrendChart } from '@/features/habit/components/emotionTrendChart';
import { useSemanticColors } from '@/styles/useThemedStyles';
import { useWeeklyReport } from '@/features/weeklyReport/useWeeklyReport';
import { useWeeklyReportStyles } from '@/features/weeklyReport/styles';
import { WeeklyHeader } from '@/features/weeklyReport/components/weeklyHeader';
import { MetricCard, RingProgress } from '@/features/weeklyReport/components/metricCard';
import { EmotionBarChart } from '@/features/weeklyReport/components/emotionBarChart';
import { HabitDayGrid } from '@/features/weeklyReport/components/habitDayGrid';
import { WeekPicker } from '@/features/weeklyReport/components/weekPicker';
import { defaultSuggestions, defaultSummary } from '@/features/weeklyReport/summary';

export default function WeeklyReportPage() {
  const c = useSemanticColors();
  const styles = useWeeklyReportStyles();
  const router = useRouter();

  const r = useWeeklyReport();
  const [pickerOpen, setPickerOpen] = useState(false);

  const aiSummary = useMemo(
    () => (r.stats ? generateAISummary({ stats: r.stats, childName: r.currentChild?.childName }) : null),
    [r.stats, r.currentChild?.childName],
  );

  const handleShare = () => {
    if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.share) {
      navigator
        .share({
          title: `${r.currentChild?.childName || '孩子'}的成长周报`,
          text: `${r.weekRangeText}\n${r.encouragement}`,
        })
        .catch(() => {});
    } else {
      alert.alert('提示', MSG.ShareNotSupported);
    }
  };

  if (r.loading) {
    return (
      <View style={styles.fullCenter}>
        <ActivityIndicator color={c.info} size="large" />
        <Text style={styles.loadingText}>周报生成中...</Text>
      </View>
    );
  }

  const header = (
    <WeeklyHeader
      onBack={() => router.back()}
      onPick={() => setPickerOpen(true)}
    />
  );

  if (!r.stats || !r.hasAnyData) {
    return (
      <SafeAreaView style={styles.container}>
        {header}
        <View style={styles.empty}>
          <ScenarioEmpty {...EMPTY_SCENARIOS.weeklyReport} />
        </View>
      </SafeAreaView>
    );
  }

  const stats = r.stats;
  const dominantEmotion = stats.dominantEmotion ?? null;

  return (
    <SafeAreaView style={styles.container}>
      {header}

      <ScrollView contentContainerStyle={styles.scroll}>
        {aiSummary ? <AISummaryCard paragraphs={aiSummary.paragraphs} /> : null}

        <View style={styles.heroCard}>
          <View style={styles.heroTop}>
            <View style={styles.childAvatar}>
              <Text style={styles.childAvatarText}>{r.currentChild?.childName?.[0] || '孩'}</Text>
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.childName}>{r.currentChild?.childName || '小宝贝'}</Text>
              <Text style={styles.childMeta}>
                {r.currentChild?.birthDate ? `${calculateAge(r.currentChild.birthDate)}岁` : ''}
              </Text>
            </View>
            <TouchableOpacity onPress={r.goCurrentWeek} style={styles.todayBtn}>
              <Text style={styles.todayBtnText}>本周</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.summary}>
            {stats.analysisSummary || defaultSummary(stats)}
          </Text>
        </View>

        <View style={styles.metricsRow}>
          <MetricCard
            icon="📋"
            label="习惯完成率"
            value={`${Math.round(stats.habitCompletionRate)}%`}
            color={c.info}
            renderRight={
              <RingProgress value={stats.habitCompletionRate / 100} color={c.info} size={56} stroke={6} />
            }
          />
          <MetricCard
            icon="😊"
            label="主导情绪"
            value={dominantEmotion ? EMOTION_KEY_MAP[dominantEmotion].label : '—'}
            color={dominantEmotion ? EMOTION_KEY_MAP[dominantEmotion].color : c.textTertiary}
            renderRight={
              <Text style={styles.metricEmoji}>
                {dominantEmotion ? EMOTION_KEY_MAP[dominantEmotion].emoji : '😐'}
              </Text>
            }
          />
          <MetricCard
            icon="⭐"
            label="本周积分"
            value={`+${stats.pointsEarned}`}
            color={c.warning}
            renderRight={<Text style={styles.metricPoints}>分</Text>}
          />
          <MetricCard
            icon="🏅"
            label="解锁勋章"
            value={`${stats.achievementUnlocked} 个`}
            color={c.success}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>本周习惯完成</Text>
          <HabitDayGrid
            days={r.weekDays}
            onPickDay={(date) => router.push(`/habit/day/${date}`)}
          />
        </View>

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

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📈 本周情绪趋势</Text>
          <View style={{ alignItems: 'center', marginTop: 4 }}>
            <EmotionTrendChart
              history={r.weekDays
                .filter((d) => !!d.emotionType)
                .map((d) => ({
                  emotionType: d.emotionType as unknown as 'happy' | 'calm' | 'sad' | 'angry' | 'scared',
                  recordedAt: d.date + 'T12:00:00Z',
                }))}
              childName={r.currentChild?.childName ?? '孩子'}
            />
          </View>
          <Text style={styles.dominantText}>
            {summarizeEmotionKeywords(stats.emotionDistribution)}
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>分析与建议</Text>
          {(stats.suggestions || defaultSuggestions(stats)).map((s, i) => (
            <View key={i} style={styles.suggestionRow}>
              <Text style={styles.suggestionBullet}>💡</Text>
              <Text style={styles.suggestionText}>{s}</Text>
            </View>
          ))}
          {r.encouragement ? (
            <View style={styles.encourageBox}>
              <Text style={styles.encourageEmoji}>🌟</Text>
              <Text style={styles.encourageText}>{r.encouragement}</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.bottomActions}>
          <TouchableOpacity style={styles.shareBtn} onPress={handleShare}>
            <Text style={styles.shareBtnText}>📤 分享周报</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.monthLink} onPress={() => router.push('/reports/monthly')}>
            <Text style={styles.monthLinkText}>查看完整月报 →</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.monthLink} onPress={() => router.push('/habit/report')}>
            <Text style={styles.monthLinkText}>📜 查看历史周报（含手动重新生成）</Text>
          </TouchableOpacity>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>

      <WeekPicker
        visible={pickerOpen}
        current={r.weekStart}
        onClose={() => setPickerOpen(false)}
        onPick={(d) => {
          r.setWeekStart(d);
          setPickerOpen(false);
        }}
      />

      <PageLoading visible={r.switchingWeek} text="加载中..." />
    </SafeAreaView>
  );
}

function summarizeEmotionKeywords(dist: Record<EmotionKey, number>): string {
  const parts: string[] = [];
  for (const k of [1, 2, 3, 4, 5] as EmotionKey[]) {
    const n = dist[k] || 0;
    if (n > 0) parts.push(`${EMOTION_KEY_MAP[k].label}${n}次`);
  }
  if (parts.length === 0) return '本周暂无情绪记录';
  return `本周情绪关键词：${parts.join('、')}`;
}
