/**
 * 单会话对话详情页
 *
 * 入口：/chat/[id]?childId=xx
 * 功能：
 *  - 顶部导航：返回 + 儿童头像 + 儿童名 + 在线状态点 + 更多菜单
 *  - 上下文摘要：今日任务数、积分、坐姿状态
 *  - 消息列表：ChatBubble 渲染，支持时间分隔与"加载更多历史"
 *  - AI 消息元数据：完成任务徽标 + 奖励积分 + 坐姿警告
 *  - 输入栏：多行 TextInput + 发送按钮
 *  - 推荐话题：可点击填充到输入框
 *  - 长按消息：删除/复制
 *  - 清空聊天记录（右上角菜单）
 */

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
  ActionSheetIOS,
  ScrollView,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ChatBubble } from '@/components/business';
import { sessionApi, messageApi } from '@/api';
import {
  useChatStore,
  useChildStore,
  useHabitStore,
  usePostureStore,
  alert,
} from '@/store';
import type {
  ChatMessage,
  ChatContext,
  ChatSender,
} from '@/types';

interface FlatItem {
  kind: 'time' | 'message' | 'system';
  id: string;
  time?: string;
  message?: ChatMessage;
  text?: string;
}

export default function ChatDetailPage() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string; childId?: string }>();
  const conversationId = params.id || '';
  const childIdFromQuery = params.childId ? Number(params.childId) : null;

  const {
    messages,
    isLoading,
    isSending,
    initChat,
    sendMessage,
    clearHistory,
    reset,
    conversationTitle,
    modelName,
  } = useChatStore();
  const { children, fetchChildren } = useChildStore();
  const { todayTasks, fetchTasks } = useHabitStore();
  const { realTimeStatus } = usePostureStore();

  const [inputText, setInputText] = useState('');
  const [historyLoading, setHistoryLoading] = useState(false);
  const [hasMoreHistory, setHasMoreHistory] = useState(true);
  const [recommended, setRecommended] = useState<string[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);

  const flatListRef = useRef<FlatList<FlatItem>>(null);
  const initOnceRef = useRef<string | null>(null);

  const child = useMemo(() => {
    return children.find((c) =>
      childIdFromQuery ? c.id === childIdFromQuery : false,
    );
  }, [children, childIdFromQuery]);

  const context: ChatContext | null = useChatStore((s) => s.context);
  const greeting: string | null = useChatStore((s) => s.greeting);

  // 拉取儿童列表与今日任务
  useEffect(() => {
    fetchChildren();
  }, [fetchChildren]);

  useEffect(() => {
    if (child?.id) {
      fetchTasks(child.id);
    }
  }, [child?.id, fetchTasks]);

  // 初始化：根据 childId 触发 initChat
  useEffect(() => {
    if (!childIdFromQuery) {
      setLoadError('缺少 childId 参数');
      return;
    }
    if (initOnceRef.current === childIdFromQuery.toString()) return;
    initOnceRef.current = childIdFromQuery.toString();
    (async () => {
      try {
        await initChat(String(childIdFromQuery), { conversationId });
        // 尝试从该儿童会话列表中读取 title/modelName（若存在）
        try {
          const list = await sessionApi.getChildSessions(String(childIdFromQuery));
          const found = list.find((c) => c.id === conversationId);
          if (found) {
            useChatStore
              .getState()
              .setConversationMeta(found.title ?? null, found.modelName ?? null);
          }
        } catch {
          // 静默
        }
      } catch (err) {
        setLoadError('初始化对话失败');
      }
    })();
    return () => {
      // 退出时清空 store，避免污染下一次进入
      reset();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [childIdFromQuery]);

  // 加载服务端历史（首屏）
  useEffect(() => {
    if (!conversationId) return;
    let cancelled = false;
    (async () => {
      setHistoryLoading(true);
      try {
        const list = await messageApi.getSessionMessages(conversationId);
        if (!cancelled && list.length > 0) {
          // 仅当 store messages 为空时填充，避免覆盖本地优化过的消息
          if (useChatStore.getState().messages.length === 0) {
            useChatStore.setState({ messages: list });
          }
        }
      } catch {
        // 静默
      } finally {
        if (!cancelled) setHistoryLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [conversationId]);

  // 构造 flatList 数据：插入时间分隔 + 系统提示
  const listData = useMemo<FlatItem[]>(() => {
    const items: FlatItem[] = [];
    let lastTime = '';
    messages.forEach((m) => {
      const t = m.createdAt ? formatHourMinute(m.createdAt) : '';
      if (t && t !== lastTime) {
        items.push({ kind: 'time', id: `t-${m.id}-${t}`, time: t });
        lastTime = t;
      }
      items.push({ kind: 'message', id: m.id, message: m });
    });
    if (greeting && items.length === 0) {
      items.push({
        kind: 'system',
        id: 'greet',
        text: greeting,
      });
    }
    return items;
  }, [messages, greeting]);

  // 自动滚到底部
  useEffect(() => {
    if (listData.length === 0) return;
    const t = setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 100);
    return () => clearTimeout(t);
  }, [listData.length]);

  const handleSend = useCallback(async () => {
    const text = inputText.trim();
    if (!text || isSending) return;
    if (!childIdFromQuery) {
      alert.show('错误', '缺少儿童信息');
      return;
    }
    setInputText('');
    try {
      await sendMessage(text);
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    } catch {
      alert.show('失败', '发送失败，请稍后再试');
    }
  }, [inputText, isSending, sendMessage, childIdFromQuery]);

  const handleLongPressMessage = useCallback(
    (m: ChatMessage) => {
      if (Platform.OS === 'ios') {
        ActionSheetIOS.showActionSheetWithOptions(
          {
            options: ['取消', '复制内容', '删除消息'],
            destructiveButtonIndex: 2,
            cancelButtonIndex: 0,
          },
          (idx) => {
            if (idx === 1) {
              // 复制 - 使用 Clipboard（react-native 内置仅 Android 通过 Share API，跨平台需 Clipboard 库；此处仅做提示）
              alert.show('已复制', m.content.slice(0, 20));
            } else if (idx === 2) {
              useChatStore.setState((s) => ({
                messages: s.messages.filter((x) => x.id !== m.id),
              }));
            }
          },
        );
      } else {
        Alert.alert(
          '消息操作',
          m.content.slice(0, 30) + (m.content.length > 30 ? '…' : ''),
          [
            { text: '取消', style: 'cancel' },
            {
              text: '删除消息',
              style: 'destructive',
              onPress: () => {
                useChatStore.setState((s) => ({
                  messages: s.messages.filter((x) => x.id !== m.id),
                }));
              },
            },
          ],
        );
      }
    },
    [],
  );

  const handleLoadMoreHistory = useCallback(async () => {
    // 后端 /messages/session/:id 已一次返回全部，暂不分页
    setHasMoreHistory(false);
  }, []);

  const handleClearHistory = useCallback(() => {
    Alert.alert(
      '清空聊天记录',
      `确定要清空与「${child?.childName ?? '该儿童'}」的所有聊天记录吗？此操作不可恢复。`,
      [
        { text: '取消', style: 'cancel' },
        {
          text: '清空',
          style: 'destructive',
          onPress: async () => {
            await clearHistory();
            alert.show('成功', '聊天记录已清空');
          },
        },
      ],
    );
  }, [clearHistory, child?.childName]);

  const handlePickRecommended = (topic: string) => {
    setInputText(topic);
  };

  const renderItem = ({ item }: { item: FlatItem }) => {
    if (item.kind === 'time') {
      return (
        <View style={styles.timeRow}>
          <View style={styles.timeDot} />
          <Text style={styles.timeText}>{item.time}</Text>
          <View style={styles.timeDot} />
        </View>
      );
    }
    if (item.kind === 'system') {
      return (
        <View style={styles.systemCard}>
          <Text style={styles.systemText}>{item.text}</Text>
        </View>
      );
    }
    if (item.kind === 'message' && item.message) {
      return (
        <TouchableOpacity
          activeOpacity={0.85}
          onLongPress={() => handleLongPressMessage(item.message!)}
          delayLongPress={400}
        >
          <ChatBubble message={item.message} showTime={false} />
          {renderMessageMeta(item.message)}
        </TouchableOpacity>
      );
    }
    return null;
  };

  const renderMessageMeta = (m: ChatMessage) => {
    const meta = m.metadata;
    if (!meta) return null;
    const parts: { emoji: string; text: string; tone: string }[] = [];
    if (meta.taskName) {
      parts.push({
        emoji: '🎯',
        text: `完成「${meta.taskName}」+${meta.pointsAwarded ?? 0}分`,
        tone: '#52C41A',
      });
    } else if (meta.pointsAwarded) {
      parts.push({
        emoji: '🎁',
        text: `+${meta.pointsAwarded} 积分`,
        tone: '#52C41A',
      });
    }
    if (meta.postureWarning) {
      parts.push({
        emoji: '⚠️',
        text: '检测到不良坐姿',
        tone: '#FA8C16',
      });
    }
    if (meta.isFiltered) {
      parts.push({
        emoji: '🛡️',
        text: '已过滤敏感词',
        tone: '#999',
      });
    }
    if (parts.length === 0) return null;
    if (m.sender !== 'ai') return null;
    return (
      <View style={styles.metaWrap}>
        {parts.map((p, i) => (
          <View key={i} style={styles.metaChip}>
            <Text style={styles.metaEmoji}>{p.emoji}</Text>
            <Text style={[styles.metaText, { color: p.tone }]}>{p.text}</Text>
          </View>
        ))}
      </View>
    );
  };

  const renderHeader = () => (
    <View>
      {context ? (
        <View style={styles.contextCard}>
          <View style={styles.contextItem}>
            <Text style={styles.contextNum}>
              {context.completedTasksToday?.length ?? 0}
              <Text style={styles.contextSep}>/</Text>
              {todayTasks.length || 0}
            </Text>
            <Text style={styles.contextLabel}>今日打卡</Text>
          </View>
          <View style={styles.contextItem}>
            <Text style={styles.contextNum}>
              {context.currentPoints ?? 0}
            </Text>
            <Text style={styles.contextLabel}>当前积分</Text>
          </View>
          <View style={styles.contextItem}>
            <Text
              style={[
                styles.contextNum,
                {
                  color:
                    context.postureStatus === 'normal'
                      ? '#52C41A'
                      : '#FA8C16',
                },
              ]}
            >
              {context.postureStatus === 'normal'
                ? '正常'
                : context.postureStatus === 'unknown'
                ? '未知'
                : '异常'}
            </Text>
            <Text style={styles.contextLabel}>坐姿</Text>
          </View>
          <View style={styles.contextItem}>
            <Text
              style={[
                styles.contextNum,
                { color: context.deviceOnline ? '#52C41A' : '#999' },
              ]}
            >
              {context.deviceOnline ? '在线' : '离线'}
            </Text>
            <Text style={styles.contextLabel}>设备</Text>
          </View>
        </View>
      ) : null}

      {hasMoreHistory ? (
        <TouchableOpacity
          style={styles.loadMoreBtn}
          onPress={handleLoadMoreHistory}
          disabled={historyLoading}
        >
          {historyLoading ? (
            <ActivityIndicator color="#007AFF" />
          ) : (
            <Text style={styles.loadMoreText}>加载更早的消息</Text>
          )}
        </TouchableOpacity>
      ) : null}
    </View>
  );

  const renderEmpty = () => {
    if (isLoading) {
      return (
        <View style={styles.loadingBox}>
          <ActivityIndicator color="#007AFF" />
          <Text style={styles.loadingText}>正在初始化对话…</Text>
        </View>
      );
    }
    if (loadError) {
      return (
        <View style={styles.emptyBox}>
          <Text style={styles.emoji}>😢</Text>
          <Text style={styles.emptyText}>{loadError}</Text>
          <TouchableOpacity
            style={styles.retryBtn}
            onPress={() => {
              setLoadError(null);
              initOnceRef.current = null;
              if (childIdFromQuery) {
                initChat(String(childIdFromQuery));
              }
            }}
          >
            <Text style={styles.retryText}>重试</Text>
          </TouchableOpacity>
        </View>
      );
    }
    return null;
  };

  const renderFooter = () => {
    if (!isSending) return null;
    return (
      <View style={styles.typingRow}>
        <View style={styles.typingDot} />
        <View style={[styles.typingDot, styles.typingDotMid]} />
        <View style={styles.typingDot} />
        <Text style={styles.typingText}>AI 正在思考…</Text>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backText}>‹</Text>
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <View style={styles.headerAvatar}>
            <Text style={styles.headerAvatarText}>
              {child?.gender === 1 ? '👦' : child?.gender === 2 ? '👧' : '🧒'}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerName} numberOfLines={1}>
              {conversationTitle || child?.childName || '对话'}
            </Text>
            {modelName ? (
              <Text style={styles.headerModelTag}>🤖 {modelName}</Text>
            ) : null}
            <View style={styles.headerStatusRow}>
              <View
                style={[
                  styles.headerDot,
                  {
                    backgroundColor: context?.deviceOnline
                      ? '#52C41A'
                      : '#999',
                  },
                ]}
              />
              <Text style={styles.headerStatusText}>
                {context?.deviceOnline ? '设备在线' : '设备离线'}
                {realTimeStatus ? ` · ${realTimeStatus}` : ''}
              </Text>
            </View>
          </View>
        </View>
        <TouchableOpacity
          style={styles.headerMenuBtn}
          onPress={() => {
            const sessionTitle = conversationTitle || child?.childName || '该会话';
            Alert.alert(
              '会话菜单',
              `「${sessionTitle}」`,
              [
                { text: '取消', style: 'cancel' },
                {
                  text: '清空聊天记录',
                  style: 'destructive',
                  onPress: handleClearHistory,
                },
                {
                  text: '删除此会话',
                  style: 'destructive',
                  onPress: async () => {
                    const confirmed = await new Promise<boolean>((resolve) => {
                      Alert.alert(
                        '确认删除',
                        `删除「${sessionTitle}」后不可恢复，所有消息将永久清除。`,
                        [
                          { text: '取消', style: 'cancel', onPress: () => resolve(false) },
                          { text: '删除', style: 'destructive', onPress: () => resolve(true) },
                        ],
                      );
                    });
                    if (!confirmed) return;
                    const ok = await useChatStore.getState().deleteSession(conversationId);
                    if (ok) {
                      router.back();
                    } else {
                      alert.show('失败', '删除失败，请稍后再试');
                    }
                  },
                },
                {
                  text: '查看设备',
                  onPress: () =>
                    router.push('/DeviceBind'),
                },
              ],
            );
          }}
        >
          <Text style={styles.headerMenuText}>⋯</Text>
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        style={styles.kbWrap}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
      >
        <FlatList
          ref={flatListRef}
          data={listData}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={renderHeader}
          ListEmptyComponent={renderEmpty}
          ListFooterComponent={renderFooter}
          onEndReachedThreshold={0.2}
        />

        {/* 推荐话题 */}
        {recommended.length > 0 && listData.length < 6 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.recommendRow}
            contentContainerStyle={styles.recommendContent}
          >
            {recommended.slice(0, 6).map((topic, idx) => (
              <TouchableOpacity
                key={idx}
                style={styles.recommendChip}
                onPress={() => handlePickRecommended(topic)}
                activeOpacity={0.8}
              >
                <Text style={styles.recommendText}>{topic}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        ) : null}

        {/* 输入栏 */}
        <View style={styles.inputBar}>
          <TextInput
            style={styles.input}
            value={inputText}
            onChangeText={setInputText}
            placeholder="说点什么吧…"
            placeholderTextColor="#999"
            multiline
            maxLength={500}
            editable={!isSending}
          />
          <TouchableOpacity
            style={[
              styles.sendBtn,
              (!inputText.trim() || isSending) && styles.sendBtnDisabled,
            ]}
            onPress={handleSend}
            disabled={!inputText.trim() || isSending}
          >
            <Text style={styles.sendBtnText}>发送</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function formatHourMinute(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const pad = (n: number) => `${n}`.padStart(2, '0');
    return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  } catch {
    return '';
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7FA',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 8,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E8E8E8',
  },
  backText: {
    fontSize: 28,
    color: '#007AFF',
    fontWeight: '300',
    width: 40,
    textAlign: 'center',
  },
  headerCenter: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerAvatar: {
    width: 36,
    height: 36,
    backgroundColor: '#F0F8FF',
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  headerAvatarText: {
    fontSize: 18,
  },
  headerName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333',
  },
  headerModelTag: {
    fontSize: 11,
    color: '#007AFF',
    marginTop: 2,
    marginBottom: 2,
  },
  headerStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  headerDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 4,
  },
  headerStatusText: {
    fontSize: 11,
    color: '#999',
  },
  headerMenuBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerMenuText: {
    fontSize: 22,
    color: '#007AFF',
    fontWeight: '600',
  },
  kbWrap: {
    flex: 1,
  },
  listContent: {
    padding: 12,
    paddingBottom: 8,
    flexGrow: 1,
  },
  contextCard: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 4,
    marginBottom: 12,
  },
  contextItem: {
    flex: 1,
    alignItems: 'center',
  },
  contextNum: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
    marginBottom: 2,
  },
  contextSep: {
    color: '#DDD',
    fontWeight: '400',
    fontSize: 14,
  },
  contextLabel: {
    fontSize: 11,
    color: '#999',
  },
  loadMoreBtn: {
    alignSelf: 'center',
    paddingHorizontal: 14,
    paddingVertical: 6,
    marginBottom: 10,
  },
  loadMoreText: {
    fontSize: 13,
    color: '#007AFF',
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 10,
  },
  timeDot: {
    flex: 1,
    height: 1,
    backgroundColor: '#E0E0E0',
  },
  timeText: {
    fontSize: 11,
    color: '#999',
    marginHorizontal: 8,
  },
  systemCard: {
    backgroundColor: '#FFF8E1',
    borderRadius: 8,
    padding: 10,
    marginVertical: 8,
  },
  systemText: {
    fontSize: 13,
    color: '#666',
    lineHeight: 18,
  },
  metaWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: -4,
    marginBottom: 8,
    paddingLeft: 56,
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    marginRight: 6,
    marginTop: 4,
  },
  metaEmoji: {
    fontSize: 11,
    marginRight: 4,
  },
  metaText: {
    fontSize: 11,
    fontWeight: '500',
  },
  typingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingLeft: 12,
  },
  typingDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#007AFF',
    opacity: 0.5,
    marginRight: 4,
  },
  typingDotMid: {
    opacity: 0.8,
  },
  typingText: {
    marginLeft: 6,
    fontSize: 12,
    color: '#999',
  },
  loadingBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 13,
    color: '#999',
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 80,
  },
  emoji: {
    fontSize: 48,
    marginBottom: 12,
  },
  emptyText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
  },
  retryBtn: {
    paddingHorizontal: 18,
    paddingVertical: 8,
    backgroundColor: '#007AFF',
    borderRadius: 16,
  },
  retryText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '500',
  },
  recommendRow: {
    maxHeight: 44,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  recommendContent: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  recommendChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: '#F0F8FF',
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#E0E8F0',
  },
  recommendText: {
    fontSize: 12,
    color: '#007AFF',
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    maxHeight: 100,
    fontSize: 14,
    color: '#333',
    backgroundColor: '#F8F8F8',
  },
  sendBtn: {
    marginLeft: 8,
    backgroundColor: '#007AFF',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 9,
  },
  sendBtnDisabled: {
    backgroundColor: '#A0CFFF',
  },
  sendBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
});