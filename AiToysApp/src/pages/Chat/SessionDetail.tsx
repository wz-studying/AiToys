/**
 * AI 对话详情页
 *
 * 路由：/chat/session/:sessionId
 *
 * 区块：
 *  1. 顶部导航（← 返回 / 会话标题 / 🔊 全部语音）
 *  2. 消息流（FlatList；顶部"加载更早"，按日期分隔，气泡按时间正序）
 *  3. 浮动的"回到最新"按钮（仅在离开底部时显示）
 *  4. 底部操作栏（▶/⏸ 全部语音总控 + 📤 导出）
 *  5. 全屏 loading / error / empty
 */

import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  SafeAreaView,
  Alert,
  Clipboard,
  Platform,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useChildStore } from '@/store';
import { detailStyles } from './styles';
import { useMessages } from './hooks/useMessages';
import { MessageList } from './components/MessageList';
import { chatApi } from './api';
import { subscribeAudioStop } from './hooks/useAudioPlayer';

export default function SessionDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ sessionId: string }>();
  const sessionId = params.sessionId ?? '';

  const { currentChild } = useChildStore();

  const {
    session,
    messages,
    loading,
    loadingMore,
    error,
    hasMore,
    loadEarlier,
    refresh,
  } = useMessages(sessionId, currentChild?.id ?? null);

  const [playingAll, setPlayingAll] = useState(false);
  const [awayFromBottom, setAwayFromBottom] = useState(false);
  const [scrollTrigger, setScrollTrigger] = useState(0);

  // ===== 计算总语音时长 =====
  const totalDuration = useMemo(
    () =>
      messages.reduce((sum, m) => sum + (m.audioDuration ?? 0), 0),
    [messages],
  );

  // ===== 同步其他 AudioPlayer 停止时清掉"全部播放"标记 =====
  useEffect(() => subscribeAudioStop(() => setPlayingAll(false)), []);

  const handleBack = useCallback(() => {
    if (router.canGoBack?.()) router.back();
    else router.replace('/chat' as any);
  }, [router]);

  const handlePlayAll = useCallback(() => {
    if (playingAll) {
      setPlayingAll(false);
      return;
    }
    const firstAudio = messages.find((m) => m.audioUrl);
    if (!firstAudio) {
      Alert.alert('提示', '当前对话没有可播放的语音');
      return;
    }
    setPlayingAll(true);
    // 占位定时：到时间后自动复位（实际播放靠用户在气泡内点 ▶）
    setTimeout(
      () => setPlayingAll(false),
      Math.max(3000, totalDuration * 1000 + 500),
    );
  }, [playingAll, messages, totalDuration]);

  const handleExport = useCallback(() => {
    const displayTitle = session?.title || '未命名对话';
    const text = messages
      .slice()
      .sort(
        (a, b) =>
          new Date(a.createdAt).getTime() -
          new Date(b.createdAt).getTime(),
      )
      .map((m) => {
        const time = new Date(m.createdAt).toLocaleString('zh-CN');
        const who = m.role === 'user' ? '小朋友' : '小玩偶';
        const flag = m.audioUrl ? '🔊' : '';
        return `[${time}] ${who}${flag}: ${m.content}`;
      })
      .join('\n');

    const full = `【${displayTitle}】\n\n${text}\n`;

    if (Platform.OS === 'web') {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const nav = (globalThis as any).navigator;
      if (nav?.clipboard?.writeText) {
        nav.clipboard.writeText(full).then(
          () => Alert.alert('已复制', '对话已复制到剪贴板'),
          () => Alert.alert('导出对话', full),
        );
      } else {
        Alert.alert('导出对话', full);
      }
    } else {
      try {
        Clipboard.setString(full);
        Alert.alert('已复制', '对话已复制到剪贴板');
      } catch {
        Alert.alert('导出对话', full);
      }
    }
  }, [messages, session]);

  // ===== 全屏加载 =====
  if (loading && messages.length === 0) {
    return (
      <SafeAreaView style={detailStyles.fullCenter}>
        <Text style={{ fontSize: 40 }}>💬</Text>
        <Text style={detailStyles.loadingText}>加载对话中...</Text>
      </SafeAreaView>
    );
  }

  // ===== 全屏错误 =====
  if (error && messages.length === 0) {
    return (
      <SafeAreaView style={detailStyles.fullCenter}>
        <Text style={detailStyles.errorEmoji}>😢</Text>
        <Text style={detailStyles.errorTitle}>加载失败</Text>
        <Text style={detailStyles.errorDesc}>请检查网络后重试</Text>
        <TouchableOpacity
          style={detailStyles.retryBtn}
          onPress={refresh}
          activeOpacity={0.8}
        >
          <Text style={detailStyles.retryBtnText}>重新加载</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const displayTitle = session?.title || '未命名对话';

  return (
    <SafeAreaView style={detailStyles.container}>
      {/* 顶部 */}
      <View style={detailStyles.header}>
        <TouchableOpacity
          onPress={handleBack}
          hitSlop={{ top: 8, left: 8, right: 8, bottom: 8 }}
          style={detailStyles.backBtn}
        >
          <Text style={detailStyles.backIcon}>←</Text>
        </TouchableOpacity>
        <Text style={detailStyles.title} numberOfLines={1}>
          {displayTitle}
        </Text>
        <TouchableOpacity
          onPress={handlePlayAll}
          style={detailStyles.playAllBtn}
        >
          <Text style={detailStyles.playAllIcon}>
            {playingAll ? '⏸' : '🔊'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* 消息流 */}
      <View style={{ flex: 1, position: 'relative' }}>
        <MessageList
          messages={messages}
          loading={loading}
          loadingMore={loadingMore}
          hasMore={hasMore}
          onLoadEarlier={loadEarlier}
          childAvatar={currentChild?.avatar ?? null}
          aiAvatar={null}
          onScrollAwayFromBottom={setAwayFromBottom}
          scrollToBottomTrigger={scrollTrigger}
        />

        {awayFromBottom ? (
          <TouchableOpacity
            style={detailStyles.fab}
            onPress={() => setScrollTrigger((n) => n + 1)}
            activeOpacity={0.85}
          >
            <Text style={detailStyles.fabIcon}>⬇</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      {/* 底部操作栏 */}
      <View style={detailStyles.footer}>
        <TouchableOpacity
          style={detailStyles.footerPlay}
          onPress={handlePlayAll}
          activeOpacity={0.7}
        >
          <Text style={detailStyles.footerPlayIcon}>
            {playingAll ? '⏸' : '▶'}
          </Text>
          <View style={detailStyles.footerProgressWrap}>
            <View style={detailStyles.footerProgressBar}>
              <View
                style={[
                  detailStyles.footerProgressFill,
                  { width: playingAll ? '100%' : '0%' },
                ]}
              />
            </View>
            <Text style={detailStyles.footerDuration}>
              {totalDuration > 0
                ? `共 ${totalDuration} 秒语音`
                : '点击播放全部语音'}
            </Text>
          </View>
        </TouchableOpacity>
        <TouchableOpacity
          style={detailStyles.exportBtn}
          onPress={handleExport}
        >
          <Text style={detailStyles.exportBtnText}>📤 导出</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}
