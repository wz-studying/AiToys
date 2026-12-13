import React, { useCallback } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useChildStore } from '@/store';
import { useSessionList } from '@/features/chat/hooks/useSessionList';
import { useSessionStats } from '@/features/chat/hooks/useSessionStats';
import { useProfileStyles } from '../styles';

/** 聊天故事入口卡片，展示今日对话条数 */
export function ChatHistorySection() {
  const router = useRouter();
  const styles = useProfileStyles();
  const { currentChild } = useChildStore();
  const childId = currentChild?.id ?? null;

  const { stats } = useSessionStats(childId);
  const { list: sessionList, loading: listLoading } = useSessionList(childId);
  const todayCount = stats?.todayCount ?? 0;

  const handleOpenChat = useCallback(() => router.push('/chat'), [router]);

  const isLoading = listLoading && sessionList.length === 0;

  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>📻 聊天故事</Text>
      </View>

      <TouchableOpacity activeOpacity={0.85} style={styles.chatCard} onPress={handleOpenChat}>
        <View style={styles.chatCardTopRow}>
          <Text style={styles.chatCountLabel}>今日</Text>
          <Text style={styles.chatCountNumber}>{isLoading ? '—' : todayCount}</Text>
          <Text style={styles.chatCountLabel}> 条对话</Text>
        </View>

        <View style={styles.chatEnterBtn}>
          <Text style={styles.chatEnterBtnText}>查看所有对话 ›</Text>
        </View>
      </TouchableOpacity>
    </View>
  );
}
