import React, { useState, useCallback, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useChildStore } from '@/store';
import { useSessionList } from '@/features/chat/hooks/useSessionList';
import { useFavoriteQuoteStore } from '@/store/useFavoriteQuoteStore';
import { useEmotion } from '@/features/habit/hooks/useEmotion';
import { EMOTION_META, type EmotionType } from '@/features/habit/components/emotionMeta';
import {
   spacing, radius, fontSize, fontWeight,
  shadow,
} from '@/styles/designTokens';
import { getSemanticColors } from '@/styles/semanticTokens';
import { useTheme } from '@/hooks/useTheme';

// ============ 子 Tab 定义 ============

type TabKey = 'chat' | 'emotion' | 'favorites';

const TABS: { key: TabKey; label: string; emoji: string }[] = [
  { key: 'chat',     label: '对话',      emoji: '💬' },
  { key: 'emotion',  label: '情绪',      emoji: '💭' },
  { key: 'favorites',label: '童言收藏',  emoji: '❤️' },
];

// ============ 静态关键词数据（Phase 3 改为 AI 生成）===========

const KEYWORDS = [
  '勇敢', '好奇', '温暖', '开心', '专注',
  '善良', '自信', '耐心', '创意', '乐观',
];

function useChatTabStyles() {
  const { isDark } = useTheme();
  return useMemo(() => makeChatTabStyles(isDark), [isDark]);
}

// ============ 子 Tab：对话列表 ============

function ChatTabContent() {
  const router = useRouter();
  const { currentChild } = useChildStore();
  const childId = currentChild?.id ?? null;
  const { list, refresh } = useSessionList(childId);
  const styles = useChatTabStyles();

  const [refreshingLocal, setRefreshingLocal] = useState(false);
  const onRefresh = useCallback(async () => {
    setRefreshingLocal(true);
    await refresh();
    setRefreshingLocal(false);
  }, [refresh]);

  if (list.length === 0) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyEmoji}>💬</Text>
        <Text style={styles.emptyText}>还没有和小智说过话</Text>
        <Text style={styles.emptySub}>点击上方开始聊天吧 ✨</Text>
      </View>
    );
  }

  return (
    <FlatList
      data={list}
      keyExtractor={(item) => item.id}
      refreshControl={
        <RefreshControl refreshing={refreshingLocal} onRefresh={onRefresh} />
      }
      contentContainerStyle={{ padding: spacing.md }}
      renderItem={({ item }) => (
        <TouchableOpacity
          style={styles.sessionItem}
          activeOpacity={0.8}
          onPress={() => router.push(`/chat/session/${item.id}`)}
        >
          <Text style={styles.sessionEmoji}>💬</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.sessionTitle} numberOfLines={1}>
              {item.title || '与小智的对话'}
            </Text>
            <Text style={styles.sessionMeta} numberOfLines={1}>
              {item.deviceName || '点击开始聊天'}
            </Text>
          </View>
          <Text style={styles.sessionArrow}>›</Text>
        </TouchableOpacity>
      )}
    />
  );
}

// ============ 子 Tab：情绪历史 ============

function EmotionTabContent() {
  const { currentChild } = useChildStore();
  const childId = currentChild?.id ?? null;
  const { history, loading, refresh } = useEmotion(childId);
  const styles = useChatTabStyles();
  const [refreshingLocal, setRefreshingLocal] = useState(false);
  const onRefresh = useCallback(async () => {
    setRefreshingLocal(true);
    await refresh();
    setRefreshingLocal(false);
  }, [refresh]);

  function pad2(n: number) { return `${n}`.padStart(2, '0'); }
  function formatTime(iso: string): string {
    try {
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return '';
      return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
    } catch { return ''; }
  }

  if (loading && history.length === 0) {
    return <View style={styles.empty}><Text style={styles.emptyText}>加载中…</Text></View>;
  }

  if (history.length === 0) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyEmoji}>💭</Text>
        <Text style={styles.emptyText}>还没有记录心情</Text>
        <Text style={styles.emptySub}>点击去习惯 Tab 记录今天的情绪吧 ✨</Text>
      </View>
    );
  }

  return (
    <FlatList
      data={history.slice(0, 20)}
      keyExtractor={(item) => String(item.id ?? item.recordedAt)}
      refreshControl={
        <RefreshControl refreshing={refreshingLocal} onRefresh={onRefresh} />
      }
      contentContainerStyle={{ padding: spacing.md }}
      renderItem={({ item }) => {
        const meta = EMOTION_META[item.emotionType as EmotionType];
        return (
          <View style={styles.emotionItem}>
            <Text style={styles.emotionItemEmoji}>{meta?.emoji ?? '😐'}</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.emotionItemLabel}>{meta?.label ?? '未知情绪'}</Text>
              {item.eventText ? (
                <Text style={styles.emotionItemNote} numberOfLines={1}>
                  {item.eventText}
                </Text>
              ) : null}
            </View>
            <Text style={styles.emotionItemTime}>{formatTime(item.recordedAt)}</Text>
          </View>
        );
      }}
    />
  );
}

// ============ 子 Tab：收藏列表 ============

function FavoritesTabContent() {
  const router = useRouter();
  const { hydrate, byChild } = useFavoriteQuoteStore();
  const { currentChild } = useChildStore();
  const childId = currentChild?.id ?? null;
  const styles = useChatTabStyles();

  useEffect(() => { hydrate(); }, [hydrate]);

  const quotes = childId ? (byChild[childId] ?? []).slice().sort((a, b) => b.markedAt.localeCompare(a.markedAt)) : [];

  if (quotes.length === 0) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyEmoji}>❤️</Text>
        <Text style={styles.emptyText}>还没有收藏</Text>
        <Text style={styles.emptySub}>在对话中点击 ❤️ 标记有趣的对话 ✨</Text>
      </View>
    );
  }

  return (
    <FlatList
      data={quotes}
      keyExtractor={(item) => item.id}
      contentContainerStyle={{ padding: spacing.md }}
      renderItem={({ item }) => (
        <TouchableOpacity
          style={styles.favoriteItem}
          activeOpacity={0.8}
          onPress={() => router.push(`/chat/session/${item.sessionId}`)}
        >
          <Text style={styles.favoriteEmoji}>❤️</Text>
          <Text style={styles.favoriteContent} numberOfLines={2}>
            "{item.content}"
          </Text>
          <Text style={styles.favoriteArrow}>›</Text>
        </TouchableOpacity>
      )}
    />
  );
}

// ============ 主组件 ============

export default function ChatTab() {
  const [activeTab, setActiveTab] = useState<TabKey>('chat');
  const styles = useChatTabStyles();

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>💬 陪伴</Text>
        <Text style={styles.subtitle}>与小智的温暖时光</Text>
      </View>

      {/* 本周陪伴关键词（静态占位，Phase 3 AI 生成） */}
      <View style={styles.keywordsSection}>
        <Text style={styles.keywordsLabel}>📌 本周陪伴关键词</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.keywordsScroll}
        >
          {KEYWORDS.map((kw) => (
            <View key={kw} style={styles.keywordChip}>
              <Text style={styles.keywordText}>{kw}</Text>
            </View>
          ))}
        </ScrollView>
      </View>

      {/* 子 Tab 切换器 */}
      <View style={styles.tabBar}>
        {TABS.map((tab) => (
          <TouchableOpacity
            key={tab.key}
            style={[styles.tab, activeTab === tab.key && styles.tabActive]}
            activeOpacity={0.7}
            onPress={() => setActiveTab(tab.key)}
          >
            <Text style={styles.tabEmoji}>{tab.emoji}</Text>
            <Text style={[styles.tabLabel, activeTab === tab.key && styles.tabLabelActive]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.tabContent}>
        {activeTab === 'chat'     && <ChatTabContent />}
        {activeTab === 'emotion'  && <EmotionTabContent />}
        {activeTab === 'favorites'&& <FavoritesTabContent />}
      </View>
    </SafeAreaView>
  );
}

// ============ 样式 ============

function makeChatTabStyles(isDark: boolean) {
  const c = getSemanticColors(isDark);

  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: c.page },
    header: {
      paddingHorizontal: spacing.md,
      paddingTop: spacing.sm,
      paddingBottom: spacing.xs,
    },
    title: {
      fontSize: fontSize.xl,
      fontWeight: fontWeight.bold,
      color: c.textPrimary,
    },
    subtitle: {
      fontSize: fontSize.sm,
      color: c.textSecondary,
      marginTop: 2,
    },

    // 关键词
    keywordsSection: {
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
    },
    keywordsLabel: {
      fontSize: fontSize.xs,
      color: c.textTertiary,
      marginBottom: 8,
    },
    keywordsScroll: {
      gap: 8,
      paddingRight: spacing.md,
    },
    keywordChip: {
      backgroundColor: c.chipBg,
      borderRadius: radius.pill,
      paddingHorizontal: 14,
      paddingVertical: 6,
      marginRight: 8,
    },
    keywordText: {
      fontSize: fontSize.sm,
      color: c.brandText,
      fontWeight: fontWeight.medium,
    },

    // Tab 栏
    tabBar: {
      flexDirection: 'row',
      marginHorizontal: spacing.md,
      marginBottom: spacing.sm,
      backgroundColor: c.segmentBg,
      borderRadius: radius.card,
      padding: 4,
    },
    tab: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 8,
      borderRadius: radius.chip,
      gap: 4,
    },
    tabActive: {
      backgroundColor: c.card,
      ...shadow.light,
    },
    tabEmoji: { fontSize: 16 },
    tabLabel: {
      fontSize: fontSize.sm,
      color: c.textSecondary,
      fontWeight: fontWeight.medium,
    },
    tabLabelActive: {
      color: c.textPrimary,
      fontWeight: fontWeight.semibold,
    },

    tabContent: { flex: 1 },

    // 空态
    empty: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 80,
    },
    emptyEmoji: { fontSize: 48, marginBottom: 12 },
    emptyText: {
      fontSize: fontSize.md,
      fontWeight: fontWeight.semibold,
      color: c.textPrimary,
      marginBottom: 4,
    },
    emptySub: {
      fontSize: fontSize.sm,
      color: c.textSecondary,
    },

    // 会话
    sessionItem: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: c.card,
      borderRadius: radius.card,
      padding: spacing.md,
      marginBottom: spacing.sm,
      ...shadow.light,
    },
    sessionEmoji: { fontSize: 24, marginRight: 12 },
    sessionTitle: {
      fontSize: fontSize.base,
      fontWeight: fontWeight.semibold,
      color: c.textPrimary,
      marginBottom: 2,
    },
    sessionMeta: {
      fontSize: fontSize.sm,
      color: c.textSecondary,
    },
    sessionArrow: {
      fontSize: 20,
      color: c.textTertiary,
      marginLeft: 8,
    },

    // 情绪
    emotionItem: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: c.card,
      borderRadius: radius.card,
      padding: spacing.md,
      marginBottom: spacing.sm,
      ...shadow.light,
    },
    emotionItemEmoji: { fontSize: 28, marginRight: 12 },
    emotionItemLabel: {
      fontSize: fontSize.base,
      fontWeight: fontWeight.semibold,
      color: c.textPrimary,
      marginBottom: 2,
    },
    emotionItemNote: {
      fontSize: fontSize.sm,
      color: c.textSecondary,
    },
    emotionItemTime: {
      fontSize: fontSize.xs,
      color: c.textTertiary,
      marginLeft: 8,
    },

    // 收藏
    favoriteItem: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      backgroundColor: c.chipBg,
      borderRadius: radius.card,
      padding: spacing.md,
      marginBottom: spacing.sm,
      borderWidth: 1,
      borderColor: c.brandTint,
    },
    favoriteEmoji: { fontSize: 18, marginRight: 10 },
    favoriteContent: {
      flex: 1,
      fontSize: fontSize.base,
      color: c.brandText,
      lineHeight: 22,
    },
    favoriteArrow: {
      fontSize: 20,
      color: c.textTertiary,
      marginLeft: 8,
      marginTop: 2,
    },
  });
}
