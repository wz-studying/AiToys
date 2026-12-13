
import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  SafeAreaView,
  TouchableOpacity,
  StatusBar,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { PageHeader } from '@/components/common';
import { useChildStore } from '@/store';
import { useHabitStyles } from '../../features/habit/styles';
import { HABIT } from '@/constants/messages';
import { TodayTab } from '../../features/habit/tabs/todayTab';
import { CalendarTab } from '../../features/habit/tabs/calendarTab';
import { EmotionTab } from '../../features/habit/tabs/emotionTab';
import { useSemanticColors } from '@/styles/useThemedStyles';
import { useTheme } from '@/hooks/useTheme';

type TabKey = 'today' | 'calendar' | 'emotion';

const TABS: { key: TabKey; label: string }[] = [
  { key: 'today', label: HABIT.TabToday },
  { key: 'calendar', label: HABIT.TabCalendar },
  { key: 'emotion', label: HABIT.TabEmotion },
];

export default function HabitMainPage() {
  const habitStyles = useHabitStyles();
  const c = useSemanticColors();
  const { isDark } = useTheme();
  const router = useRouter();
  const { fromAlertId, tab: tabParam } = useLocalSearchParams<{
    fromAlertId?: string;
    tab?: string;
  }>();

  // 初始 Tab：URL ?tab=today|calendar|emotion 优先，否则默认 today
  const initialTab: TabKey =
    tabParam === 'emotion' || tabParam === 'calendar' || tabParam === 'today'
      ? (tabParam as TabKey)
      : 'today';
  const [tab, setTab] = useState<TabKey>(initialTab);
  const { currentChild } = useChildStore();
  const childId = currentChild?.id ?? null;

  const fromAlert = !!fromAlertId;
  const handleBack = useCallback(() => {
    if (fromAlertId) {
      router.replace(`/alerts/${fromAlertId}`);
      return;
    }
    if (router.canGoBack?.()) {
      router.back();
    } else {
      router.replace('/habit');
    }
  }, [fromAlertId, router]);

  const renderTab = useCallback(() => {
    switch (tab) {
      case 'today':
        return <TodayTab childId={childId} />;
      case 'calendar':
        return <CalendarTab childId={childId} />;
      case 'emotion':
        return <EmotionTab childId={childId} />;
      default:
        return null;
    }
  }, [tab, childId]);

  return (
    <SafeAreaView style={habitStyles.container}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={c.card}
      />

      {/* 顶部标题：从预警页跳转时显示返回按钮 */}
      <PageHeader
        title={HABIT.Title}
        onBack={handleBack}
        rightSlot={
          <View style={habitStyles.headerActions}>
            <TouchableOpacity
              onPress={() => router.push('/reports/weekly')}
              style={habitStyles.headerIconBtn}
              hitSlop={10}
              accessibilityLabel="查看本周周报"
            >
              <Text style={habitStyles.headerIconBtnText}>📊</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => router.push('/habit/calendar')}
              style={habitStyles.headerIconBtn}
              hitSlop={10}
              accessibilityLabel="日历全屏"
            >
              <Text style={habitStyles.headerIconBtnText}>📅</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => router.push('/habit/task/create')}
              style={habitStyles.headerIconBtn}
              hitSlop={10}
              accessibilityLabel="添加自定义任务"
            >
              <Text style={habitStyles.headerIconBtnText}>＋</Text>
            </TouchableOpacity>
          </View>
        }
      />

      {/* Tab 切换 */}
      <View style={habitStyles.tabBar}>
        {TABS.map((t) => {
          const active = t.key === tab;
          return (
            <TouchableOpacity
              key={t.key}
              style={habitStyles.tabItem}
              activeOpacity={0.8}
              onPress={() => setTab(t.key)}
            >
              <Text
                style={[
                  habitStyles.tabLabel,
                  active && habitStyles.tabLabelActive,
                ]}
              >
                {t.label}
              </Text>
              {active && <View style={habitStyles.tabUnderline} />}
            </TouchableOpacity>
          );
        })}
      </View>

      {/* 当前 Tab 内容 */}
      <View style={{ flex: 1 }}>{renderTab()}</View>

      {/* 来自预警页的小提示（仅在 fromAlert 时显示） */}
      {fromAlert ? (
        <View style={habitStyles.fromAlertHint}>
          <Text style={habitStyles.fromAlertHintText}>
            ⚠️ 您从预警消息跳转而来，完成任务后即可消除这条预警
          </Text>
        </View>
      ) : null}
    </SafeAreaView>
  );
}
