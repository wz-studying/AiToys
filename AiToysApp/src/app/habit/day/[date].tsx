/**
 * 打卡详情页（按日期查看）
 *
 * 路由：/habit/day/:date（来自 CalendarTab 点击日期）
 * 
 * 结构：
 *  - 顶部导航：← 返回 + 日期标题
 *  - 当日任务列表（含完成状态 + 完成时间）
 *  - 当日情绪（如有）
 *  - 空状态：这一天没有任务
 *  - 加载：骨架屏
 *
 * 数据：
 *  - 任务：habitApi.getDayDetail
 *  - 情绪：useEmotion hook（已缓存的历史中过滤当天）
 */

import React, { useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useChildStore } from '@/store';
import { useDayDetail } from '../hooks/useDayDetail';
import { useEmotion } from '../hooks/useEmotion';
import { SkeletonList } from '@/components/common/skeleton';
import { ScenarioEmpty } from '@/components/common/scenarioEmpty';
import { EmotionCard } from '../components/emotionCard';
import { habitStyles } from '../styles';
import { palette } from '@/styles/designTokens';
import { HABIT, EMPTY } from '@/constants/messages';

function pad2(n: number): string {
  return `${n}`.padStart(2, '0');
}
function formatTitleDate(date: string): string {
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return date;
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
}

function formatTime(iso?: string): string {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  } catch {
    return '';
  }
}

export default function HabitDayDetail() {
  const router = useRouter();
  const { date } = useLocalSearchParams<{ date: string }>();
  const { currentChild } = useChildStore();
  const childId = currentChild?.id ?? null;

  const { data, loading } = useDayDetail(date, childId);
  const { history, loading: emotionLoading } = useEmotion(childId);

  const titleDate = useMemo(() => (date ? formatTitleDate(date) : ''), [date]);
  const thatDayEmotion = useMemo(
    () => history.find((r) => r.recordedAt.slice(0, 10) === date) ?? null,
    [history, date],
  );

  const handleBack = () => {
    if (router.canGoBack?.()) router.back();
    else router.replace('/(tabs)/habits' as any);
  };

  // ===== Loading =====
  if (loading || emotionLoading) {
    return (
      <SafeAreaView style={habitStyles.container}>
        <View style={habitStyles.dayDetailHeader}>
          <TouchableOpacity onPress={handleBack} hitSlop={10}>
            <Text style={habitStyles.dayDetailBack}>←</Text>
          </TouchableOpacity>
          <Text style={habitStyles.dayDetailTitle}>{titleDate}</Text>
        </View>
        <View style={{ padding: 16 }}>
          <SkeletonList rows={5} />
        </View>
      </SafeAreaView>
    );
  }

  const tasks = data?.tasks ?? [];

  return (
    <SafeAreaView style={habitStyles.container}>
      {/* 顶部 */}
      <View style={habitStyles.dayDetailHeader}>
        <TouchableOpacity onPress={handleBack} hitSlop={10}>
          <Text style={habitStyles.dayDetailBack}>←</Text>
        </TouchableOpacity>
        <Text style={habitStyles.dayDetailTitle}>{titleDate}</Text>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        {/* 当日任务列表 */}
        <Text
          style={[
            habitStyles.sectionTitle,
            { marginHorizontal: 16, marginTop: 16, marginBottom: 8 },
          ]}
        >
          {HABIT.DayDetailTasks}
        </Text>

        {tasks.length === 0 ? (
          <ScenarioEmpty
            icon={(EMPTY as any).Habit?.icon ?? '📭'}
            iconBg={palette.success}
            title={HABIT.NoTaskOnDay}
            description="这一天还没有安排任务"
          />
        ) : (
          tasks.map((t) => (
            <View key={t.id} style={habitStyles.dayDetailRow}>
              <Text style={habitStyles.dayDetailName} numberOfLines={1}>
                {t.taskName}
              </Text>
              {t.checkInStatus === 'completed' && (
                <Text
                  style={[habitStyles.dayDetailStatus, habitStyles.dayDetailStatusDone]}
                >
                  ✅已完成
                  {!!t.completedAt && (
                    <Text style={habitStyles.dayDetailStatusTime}>
                      {formatTime(t.completedAt)}
                    </Text>
                  )}
                </Text>
              )}
              {t.checkInStatus === 'missed' && (
                <Text
                  style={[habitStyles.dayDetailStatus, habitStyles.dayDetailStatusMissed]}
                >
                  ❌未完成
                </Text>
              )}
              {t.checkInStatus === 'pending' && (
                <Text
                  style={[habitStyles.dayDetailStatus, habitStyles.dayDetailStatusPending]}
                >
                  ⏳待打卡
                </Text>
              )}
            </View>
          ))
        )}

        {/* 当日情绪 */}
        {thatDayEmotion && (
          <>
            <Text
              style={[
                habitStyles.sectionTitle,
                { marginHorizontal: 16, marginTop: 16, marginBottom: 8 },
              ]}
            >
              {HABIT.DayDetailEmotion}
            </Text>
            <EmotionCard record={thatDayEmotion} />
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
