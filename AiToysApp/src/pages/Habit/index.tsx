/**
 * 习惯主页面（含三个 Tab）
 *
 * 路由：/habit（来自 app/(tabs)/habits.tsx）
 *
 * 结构：
 *  - PageHeader：标题"习惯养成"
 *  - TabBar：今日打卡 / 日历 / 情绪
 *  - Tab 内容：
 *    - 今日打卡：TodayTab
 *    - 日历：CalendarTab
 *    - 情绪：EmotionTab
 *  - 切换 Tab 时保持各自内部状态（由组件自己维护）
 *
 * 设计：
 *  - 主色温暖橙（palette.brand #FF8A65）
 *  - 卡片圆角 16px，柔和阴影
 */

import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  SafeAreaView,
  TouchableOpacity,
  StatusBar,
} from 'react-native';
import { PageHeader } from '@/components/ui';
import { useChildStore } from '@/store';
import { habitStyles } from './styles';
import { HABIT } from '@/copy/messages';
import { TodayTab } from './tabs/TodayTab';
import { CalendarTab } from './tabs/CalendarTab';
import { EmotionTab } from './tabs/EmotionTab';
import { palette } from '@/styles/designTokens';

type TabKey = 'today' | 'calendar' | 'emotion';

const TABS: { key: TabKey; label: string }[] = [
  { key: 'today', label: HABIT.TabToday },
  { key: 'calendar', label: HABIT.TabCalendar },
  { key: 'emotion', label: HABIT.TabEmotion },
];

export default function HabitMainPage() {
  const [tab, setTab] = useState<TabKey>('today');
  const { currentChild } = useChildStore();
  const childId = currentChild?.id ?? null;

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
      <StatusBar barStyle="dark-content" backgroundColor={palette.bg.card} />

      {/* 顶部标题 */}
      <PageHeader title={HABIT.Title} />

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
    </SafeAreaView>
  );
}
