import React from 'react';
import { ActivityIndicator, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams } from 'expo-router';

import { BottomAction } from '@/components/common/bottomAction';
import { useSemanticColors } from '@/styles/useThemedStyles';
import { useHabitDetail } from '@/features/habit/detail/useHabitDetail';
import { useHabitRecords } from '@/features/habit/detail/useHabitRecords';
import { useHabitDetailStyles } from '@/features/habit/detail/styles';
import { frequencyLabel, formatRemindTime, pickHabitEmoji } from '@/features/habit/detail/model';
import { HabitOverviewCard } from '@/features/habit/detail/components/habitOverviewCard';
import { HabitCalendarCard } from '@/features/habit/detail/components/habitCalendarCard';
import { HabitMonthStatsCard } from '@/features/habit/detail/components/habitMonthStatsCard';
import { HabitRecordList } from '@/features/habit/detail/components/habitRecordList';
import { HabitDetailEmpty } from '@/features/habit/detail/components/habitDetailEmpty';

export default function HabitDetailScreen() {
  const styles = useHabitDetailStyles();
  const c = useSemanticColors();
  const params = useLocalSearchParams<{ id?: string }>();
  const habitId = Number(params.id ?? '');

  const d = useHabitDetail(habitId);
  const records = useHabitRecords(habitId);

  const header = (
    <View style={styles.header}>
      <TouchableOpacity onPress={d.close} hitSlop={10} style={styles.headerIcon}>
        <Text style={styles.headerBack}>←</Text>
      </TouchableOpacity>
      <Text style={styles.headerTitle} numberOfLines={1}>
        {d.habit?.taskName ?? '习惯详情'}
      </Text>
      {d.habit ? (
        <TouchableOpacity onPress={d.edit} hitSlop={10} style={styles.headerIcon}>
          <Text style={styles.headerEdit}>✏️</Text>
        </TouchableOpacity>
      ) : (
        <View style={{ width: 32 }} />
      )}
    </View>
  );

  if (d.loading) {
    return (
      <SafeAreaView style={styles.container}>
        {header}
        <View style={[styles.emptyWrap, { justifyContent: 'center' }]}>
          <ActivityIndicator color={c.brand} />
        </View>
      </SafeAreaView>
    );
  }

  if (!d.habit) {
    return (
      <SafeAreaView style={styles.container}>
        {header}
        <HabitDetailEmpty onBack={d.close} onCreate={d.createHabit} />
      </SafeAreaView>
    );
  }

  const habit = d.habit;

  return (
    <SafeAreaView style={styles.container}>
      {header}

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <HabitOverviewCard
          taskName={habit.taskName}
          emoji={pickHabitEmoji(habit.taskName)}
          frequencyText={frequencyLabel(habit.repeatType)}
          remindText={formatRemindTime(habit.remindTime)}
          status={d.status}
          streak={d.currentStreak}
        />

        <HabitCalendarCard
          year={d.year}
          month={d.month}
          days={d.days}
          onPrev={d.goPrevMonth}
          onNext={d.goNextMonth}
        />

        <HabitMonthStatsCard stats={d.monthStats} />

        <HabitRecordList
          records={records.records}
          total={records.total}
          loading={records.loading}
          error={records.error}
        />

        <View style={{ height: 70 }} />
      </ScrollView>

      <View style={styles.bottomActions}>
        <BottomAction
          text={d.status === 'paused' ? '▶ 恢复习惯' : '⏸ 暂停习惯'}
          onPress={d.togglePause}
          type="default"
          disabled={d.isSubmitting}
        />
        <View style={{ height: 8 }} />
        <BottomAction text="✏️ 编辑习惯" onPress={d.edit} type="primary" />
        <View style={{ height: 8 }} />
        <TouchableOpacity style={styles.deleteBtn} onPress={d.remove} activeOpacity={0.85}>
          <Text style={styles.deleteBtnText}>🗑 删除习惯</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}
