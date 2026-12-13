import React, { useMemo } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useChildStore } from '@/store';
import { useActivityLogStore } from '@/store/useActivityLogStore';
import { useSessionList } from '@/features/chat/hooks/useSessionList';
import { useSessionStats } from '@/features/chat/hooks/useSessionStats';
import { useMessages } from '@/features/chat/hooks/useMessages';
import { useSemanticColors } from '@/styles/useThemedStyles';
import type { SemanticColors } from '@/styles/semanticTokens';
import { useProfileStyles } from '../styles';

/** 三项指标配色，取语义色 */
const livenessColorsOf = (c: SemanticColors) => ({
  greeting: c.success,
  dialogue: c.info,
  understanding: c.accent,
});

/** 小智今日表现：问候数 / 对话数 / 最近一条对话预览 */
export function LivenessSection() {
  const router = useRouter();
  const styles = useProfileStyles();
  const c = useSemanticColors();
  const { currentChild } = useChildStore();
  const childId = currentChild?.id ?? null;

  const byChild = useActivityLogStore((s) => s.byChild);
  const { list: sessionList } = useSessionList(childId);
  const { stats } = useSessionStats(childId);
  const latestSessionId = sessionList[0]?.id ?? null;
  const { messages } = useMessages(latestSessionId, childId);

  const todayGreetingCount = useMemo(() => {
    if (!childId) return 0;
    const todayKey = new Date().toISOString().slice(0, 10);
    return (byChild[childId] ?? []).filter((e) => e.at.startsWith(todayKey)).length;
  }, [byChild, childId]);

  const todayDialogueCount = stats?.todayCount ?? 0;

  const latestDialogue = useMemo(() => {
    const list = messages ?? [];
    const lastUser = list.filter((m) => m.role === 'user').pop();
    const lastAi = list.filter((m) => m.role === 'assistant').pop();
    if (!lastUser && !lastAi) return null;
    return { user: lastUser?.content ?? '', ai: lastAi?.content ?? '' };
  }, [messages]);

  const livenessColors = livenessColorsOf(c);
  const livenessItems = [
    { icon: '👋', label: '今日问候', value: `${todayGreetingCount}次`, color: livenessColors.greeting },
    { icon: '💬', label: '今日对话', value: `${todayDialogueCount}次`, color: livenessColors.dialogue },
    { icon: '🧠', label: '理解力', value: '优秀', color: livenessColors.understanding },
  ];

  return (
    <View style={styles.cardWrap}>
      <Text style={styles.sectionTitle}>🤖 小智今日表现</Text>

      <View style={styles.livenessCard}>
        <View style={styles.livenessStats}>
          {livenessItems.map((item) => (
            <View key={item.label} style={styles.livenessStatItem}>
              <View style={[styles.livenessStatIcon, { backgroundColor: item.color + '20' }]}>
                <Text style={styles.livenessStatEmoji}>{item.icon}</Text>
              </View>
              <Text style={styles.livenessStatValue}>{item.value}</Text>
              <Text style={styles.livenessStatLabel}>{item.label}</Text>
            </View>
          ))}
        </View>
      </View>

      {latestDialogue?.user ? (
        <TouchableOpacity
          style={styles.dialoguePreviewCard}
          onPress={() => router.push('/chat')}
          activeOpacity={0.7}
        >
          <View style={styles.dialoguePreviewHeader}>
            <Text style={styles.dialoguePreviewTitle}>💬 最近对话</Text>
            <Text style={styles.dialoguePreviewLink}>查看全部 ›</Text>
          </View>
          <View style={styles.dialogueBubble}>
            <Text style={styles.dialogueBubbleLabel}>小明：</Text>
            <Text style={styles.dialogueBubbleText} numberOfLines={2}>
              {latestDialogue.user}
            </Text>
          </View>
          {latestDialogue.ai ? (
            <View style={[styles.dialogueBubble, styles.dialogueBubbleAi]}>
              <Text style={styles.dialogueBubbleLabel}>小智：</Text>
              <Text style={styles.dialogueBubbleText} numberOfLines={2}>
                {latestDialogue.ai}
              </Text>
            </View>
          ) : null}
        </TouchableOpacity>
      ) : null}

      <View style={styles.emotionalBanner}>
        <Text style={styles.emotionalText}>
          {todayGreetingCount > 0
            ? '✨ 小智今天很活跃，一直在关注小明哦'
            : '🤔 小智今天还没问候，要打个招呼吗？'}
        </Text>
      </View>
    </View>
  );
}
