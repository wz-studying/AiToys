import React, { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, StatusBar, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDeviceStore } from '@/store';
import { spacing } from '@/styles/designTokens';
import { HomeHeader } from '@/features/home/components/homeHeader';
import { BatteryAlertBar } from '@/features/home/components/batteryAlertBar';
import { OrbitSection } from '@/features/home/components/orbitSection';
import { AiGreetingCard } from '@/features/home/components/aiGreetingCard';
import { ChatPreviewSection } from '@/features/home/components/chatPreviewSection';
import { EmotionSection } from '@/features/home/components/emotionSection';
import { TodoSection } from '@/features/home/components/todoSection';
import { DeviceSimSheet } from '@/features/home/components/deviceSimSheet';
import { useHomeData, useReminderAction } from '@/features/home/hooks/useHomeData';
import { useHomeStyles } from '@/features/home/styles';
import { space } from '@/styles/decorTokens';

export default function HomeScreen() {
  const styles = useHomeStyles();
  const insets = useSafeAreaInsets();
  const home = useHomeData();
  const { remindedId, remind } = useReminderAction(home.childId, home.childName);
  const refreshDeviceStatus = useDeviceStore((s) => s.refreshDeviceStatus);
  const [showSim, setShowSim] = useState(false);

  const onRefresh = useCallback(async () => {
    await Promise.all([home.refresh(), refreshDeviceStatus().catch(() => false)]);
  }, [home, refreshDeviceStatus]);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={space.page} />

      <HomeHeader
        greeting={home.greeting}
        childName={home.childName}
        lifeDays={home.lifeDays}
        childId={home.childId}
        onLongPressAvatar={() => setShowSim(true)}
      />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + spacing.xxxl },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={home.refreshing} onRefresh={onRefresh} />}
      >
        <BatteryAlertBar battery={home.battery} isOnline={home.isOnline} />

        <OrbitSection
          tasks={home.tasks}
          completed={home.completed}
          total={home.total}
          onPress={home.goHabits}
        />

        <AiGreetingCard childName={home.childName} allDone={home.allDone} />

        <ChatPreviewSection
          previewMessages={home.previewMessages}
          favoriteQuotes={home.favoriteQuotes}
          messagesLoading={home.messagesLoading}
          hasSession={home.latestSessionId !== null}
          onPressChat={home.goChat}
          onPressQuote={home.goQuoteSession}
          onPressAllQuotes={home.goQuotes}
        />

        <EmotionSection
          meta={home.todayEmotionMeta}
          today={home.todayEmotion}
          loading={home.emotionLoading}
          onPress={home.goEmotion}
        />

        <TodoSection
          loading={home.loading}
          allDone={home.allDone}
          todoHabits={home.todoHabits}
          total={home.total}
          remindedId={remindedId}
          onRemind={remind}
          onGoHabits={home.goHabits}
        />
      </ScrollView>

      <DeviceSimSheet visible={showSim} onClose={() => setShowSim(false)} />
    </View>
  );
}
