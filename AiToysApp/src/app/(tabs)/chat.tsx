import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useChildStore, useDeviceStore } from '@/store';
import { sessionApi } from '@/api';
import { useSessionList } from '@/features/chat/hooks/useSessionList';
import { useFavoriteQuoteStore } from '@/store/useFavoriteQuoteStore';
import { toast } from '@/store/useToastStore';
import { useEmotion } from '@/features/habit/hooks/useEmotion';
import { EMOTION_META, type EmotionType } from '@/features/habit/components/emotionMeta';
import {
  spacing, radius, fontSize, fontWeight,
  shadow,
} from '@/styles/designTokens';
import { getSemanticColors } from '@/styles/semanticTokens';
import { useTheme } from '@/hooks/useTheme';

type TabKey = 'chat' | 'emotion' | 'favorites';

const TABS: { key: TabKey; label: string; emoji: string }[] = [
  { key: 'chat', label: '对话', emoji: '💬' },
  { key: 'emotion', label: '情绪', emoji: '💭' },
  { key: 'favorites', label: '童言收藏', emoji: '❤️' },
];

function useChatTabStyles() {
  const { isDark } = useTheme();
  return useMemo(() => makeChatTabStyles(isDark), [isDark]);
}

function ChatTabContent() {
  const router = useRouter();
  const { currentChild } = useChildStore();
  const getPrimaryDevice = useDeviceStore((state) => state.getPrimaryDevice);
  const childId = currentChild?.id ?? null;
  const { list, loading, refresh } = useSessionList(childId);
  const styles = useChatTabStyles();

  const [creating, setCreating] = useState(false);
  const [refreshingLocal, setRefreshingLocal] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshingLocal(true);
    await refresh();
    setRefreshingLocal(false);
  }, [refresh]);

  const createSession = useCallback(async () => {
    if (!currentChild) {
      toast.warning('请选择孩子', '先在首页选择孩子后再开始聊天');
      return;
    }
    const device = getPrimaryDevice();
    if (!device || device.id <= 0) {
      toast.error('暂无可用设备', '请先绑定小智设备');
      return;
    }

    setCreating(true);
    try {
      const session = await sessionApi.createSession({
        childId: currentChild.id,
        deviceId: device.id,
      });
      router.push(`/chat/session/${session.id}`);
    } catch (error) {
      toast.error('新建会话失败', error instanceof Error ? error.message : '请稍后再试');
    } finally {
      setCreating(false);
    }
  }, [currentChild, getPrimaryDevice, router]);

  if (loading && list.length === 0) {
    return (
      <View style={styles.stateCenter}>
        <ActivityIndicator />
        <Text style={styles.stateText}>加载中…</Text>
      </View>
    );
  }

  return (
    <View style={styles.sessionWrap}>
      <TouchableOpacity
        style={[styles.newSessionButton, creating && styles.newSessionButtonDisabled]}
        activeOpacity={0.8}
        disabled={creating}
        onPress={createSession}
      >
        <Text style={styles.newSessionButtonText}>
          {creating ? '创建中…' : '＋ 开始新对话'}
        </Text>
      </TouchableOpacity>
      {list.length === 0 ? (
        <View style={styles.stateCenter}>
          <Text style={styles.emptyEmoji}>💬</Text>
          <Text style={styles.emptyText}>还没有和小智说过话</Text>
          <Text style={styles.emptySub}>点击上方开始聊天吧</Text>
        </View>
      ) : (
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
      )}
    </View>
  );
}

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
    return <View style={styles.stateCenter}><Text style={styles.stateText}>加载中…</Text></View>;
  }

  if (history.length === 0) {
    return (
      <View style={styles.stateCenter}>
        <Text style={styles.emptyEmoji}>💭</Text>
        <Text style={styles.emptyText}>还没有记录心情</Text>
        <Text style={styles.emptySub}>点击去习惯 Tab 记录今天的情绪吧</Text>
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
      <View style={styles.stateCenter}>
        <Text style={styles.emptyEmoji}>❤️</Text>
        <Text style={styles.emptyText}>还没有收藏</Text>
        <Text style={styles.emptySub}>在对话中点击 ❤️ 标记有趣的对话</Text>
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

export default function ChatTab() {
  const [activeTab, setActiveTab] = useState<TabKey>('chat');
  const styles = useChatTabStyles();

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>💬 陪伴</Text>
        <Text style={styles.subtitle}>与小智的温暖时光</Text>
      </View>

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
        {activeTab === 'chat' && <ChatTabContent />}
        {activeTab === 'emotion' && <EmotionTabContent />}
        {activeTab === 'favorites' && <FavoritesTabContent />}
      </View>
    </SafeAreaView>
  );
}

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
    tabBar: {
      flexDirection: 'row',
      marginHorizontal: spacing.md,
      marginTop: spacing.sm,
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
    sessionWrap: { flex: 1 },
    newSessionButton: {
      marginHorizontal: spacing.md,
      marginTop: spacing.xs,
      backgroundColor: c.brand,
      borderRadius: radius.chip,
      paddingVertical: 11,
      alignItems: 'center',
    },
    newSessionButtonDisabled: { opacity: 0.6 },
    newSessionButtonText: {
      color: c.textInverse,
      fontSize: fontSize.base,
      fontWeight: fontWeight.semibold,
    },
    stateCenter: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 80,
      gap: 8,
    },
    stateText: { fontSize: fontSize.sm, color: c.textSecondary },
    emptyEmoji: { fontSize: 48 },
    emptyText: {
      fontSize: fontSize.md,
      fontWeight: fontWeight.semibold,
      color: c.textPrimary,
    },
    emptySub: {
      fontSize: fontSize.sm,
      color: c.textSecondary,
    },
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
