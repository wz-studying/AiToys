/**
 * CalendarTab
 *
 * 日历 Tab
 * - 顶部：月份切换器
 * - 中部：MonthCalendarView
 * - 底部：月度统计 + 点击提示
 * - 点击日期 → 跳转打卡详情页 /habit/day/:date
 */

import React from 'react';
import { View, Text, ScrollView, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import { habitStyles } from '../styles';
import { useMonthCalendar } from '../hooks/useMonthCalendar';
import {
  MonthCalendarView,
  CalendarHeader,
} from '../components/monthCalendar';
import { SkeletonList } from '@/components/common/skeleton';
import { ScenarioEmpty } from '@/components/common/scenarioEmpty';
import { HABIT } from '@/constants/messages';

export interface CalendarTabProps {
  childId?: number | null;
}

export function CalendarTab({ childId }: CalendarTabProps) {
  const router = useRouter();
  const { data, loading, refreshing, error, goPrevMonth, goNextMonth, refresh } =
    useMonthCalendar(childId);

  if (loading) {
    return (
      <View style={habitStyles.container}>
        <View style={{ padding: 16 }}>
          <SkeletonList rows={8} />
        </View>
      </View>
    );
  }

  if (error || !data) {
    return (
      <View style={habitStyles.container}>
        <ScenarioEmpty
          icon="📅"
          iconBg="#FF8A65"
          title="日历加载失败"
          description="下拉刷新试试，或稍后再来"
          actionText="重新加载"
          onAction={refresh}
        />
      </View>
    );
  }

  const { year, month, completionRate, completedDays, totalDays } = data;

  /** 点击日期 → 跳转详情 */
  const handlePressDate = (date: string) => {
    router.push(`/habit/day/${date}` as any);
  };

  return (
    <ScrollView
      style={habitStyles.container}
      contentContainerStyle={{ paddingBottom: 24 }}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={refresh} />
      }
    >
      {/* 月度切换 + 日历 + 图例 同卡片 */}
      <View style={{ marginHorizontal: 16, marginTop: 16 }}>
        <View style={habitStyles.calendarCard}>
          <CalendarHeader
            year={year}
            month={month}
            onPrev={goPrevMonth}
            onNext={goNextMonth}
          />
          <MonthCalendarView data={data} onPressDate={handlePressDate} />
        </View>
      </View>

      {/* 月度统计 */}
      <View style={{ marginHorizontal: 16, marginTop: 12 }}>
        <View style={habitStyles.calendarCard}>
          <Text style={habitStyles.sectionTitle}>月度统计</Text>
          <View style={habitStyles.monthStats}>
            <Text style={habitStyles.monthStatsText}>本月完成率</Text>
            <Text style={habitStyles.monthStatsValue}>
              {Math.round(completionRate * 100)}% {`（${completedDays}/${totalDays}天）`}
            </Text>
          </View>
          <Text
            style={[
              habitStyles.monthStatsText,
              { marginTop: 8, textAlign: 'center' },
            ]}
          >
            👉 {HABIT.TapToViewDay}
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}
