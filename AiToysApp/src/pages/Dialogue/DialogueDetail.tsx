/**
 * 对话详情页
 *
 * 路由：/dialogue/detail/[id]
 *
 * 展示孩子和小智的完整对话记录，支持音频播放和收藏分享。
 *
 * 数据来源：
 *  - 目前用 MOCK_DIALOGUES（按 id 选取）
 *  - TODO: 接入 dialogueApi.getById(id)
 *
 * 交互：
 *  - 返回按钮 → router.back()
 *  - 分享 → console.log
 *  - 收藏 → 切换 + Alert 进入"珍藏时刻"（console.log）
 *  - 删除 → Alert 二次确认 → console.log
 *  - 音频 → setInterval 模拟播放（待接入 expose-audio）
 *
 * 样式：
 *  - 孩子消息：靠左 + 蓝色气泡（#E8F4FD）
 *  - 小智消息：靠右 + 橙色气泡（#FFEDE0）
 *  - 亮点标记：💡 趣味 / 📚 学习
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  SafeAreaView,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useUserStore } from '@/store/useUserStore';
import { useChildStore } from '@/store/useChildStore';
import { palette, spacing, radius, fontSize, fontWeight, shadow } from '@/styles/designTokens';
import { Card } from '@/components/common';

// ============ 类型 ============
interface Message {
  id: string;
  role: 'child' | 'ai';
  content: string;
  time: string; // HH:mm
  highlight?: 'fun' | 'learning' | null;
}

interface Dialogue {
  id: string;
  date: string; // YYYY-MM-DD
  audio?: { url: string; duration: number };
  messages: Message[];
}

// ============ Mock 数据（3 段对话） ============
// TODO: 接入 dialogueApi.getById(id) 返回 Dialogue
const MOCK_DIALOGUES: Record<string, Dialogue> = {
  d1: {
    id: 'd1',
    date: '2026-07-28',
    audio: { url: 'https://example.com/audio/d1.mp3', duration: 45 },
    messages: [
      { id: '1', role: 'child', content: '小智小智，你知道为什么天空是蓝色的吗？', time: '10:23' },
      { id: '2', role: 'ai', content: '哇，你问了一个好问题！天空是蓝色的是因为大气层会散射阳光。阳光看起来是白色的，但它其实包含了所有颜色的光。当阳光穿过大气层时，蓝色的光最容易向四面八方散开，所以天空看起来就是蓝色的啦！', time: '10:23', highlight: 'learning' },
      { id: '3', role: 'child', content: '那为什么傍晚的时候天空会变成红色呢？', time: '10:25' },
      { id: '4', role: 'ai', content: '傍晚的时候，太阳光要穿过更厚的大气层，蓝光被散射掉了，剩下的红光和橙光就照到了天空上，所以傍晚的天空是红红的，很漂亮对不对？', time: '10:25', highlight: 'learning' },
      { id: '5', role: 'child', content: '小智你讲的知识真有趣！', time: '10:26' },
      { id: '6', role: 'ai', content: '哈哈，谢谢你夸奖！其实世界上有很多有趣的现象，只要你多观察、多提问，就会发现更多惊喜哦！对了，你知道彩虹是怎么形成的吗？', time: '10:26', highlight: 'fun' },
      { id: '7', role: 'child', content: '不知道，快告诉我！', time: '10:27' },
      { id: '8', role: 'ai', content: '彩虹是阳光穿过空气中的小水滴时发生折射和反射形成的。小水滴就像一面面小小的三棱镜，把白色的阳光分解成了红、橙、黄、绿、蓝、靛、紫七种颜色，就形成了美丽的彩虹！', time: '10:28', highlight: 'learning' },
      { id: '9', role: 'child', content: '哇，原来是这样！小智你太厉害了！', time: '10:28', highlight: 'fun' },
    ],
  },
  d2: {
    id: 'd2',
    date: '2026-07-25',
    messages: [
      { id: '1', role: 'child', content: '小智，我今天在学校学了一个新字！', time: '16:10' },
      { id: '2', role: 'ai', content: '太好了！是什么字呀？告诉小智听～', time: '16:10' },
      { id: '3', role: 'child', content: '是"飞"字，老师说就像小鸟张开翅膀！', time: '16:11' },
      { id: '4', role: 'ai', content: '哇，你观察得真仔细！"，上面就像小鸟的翅膀和头，下面是张开的尾巴呢。要不要小智再教你几个跟飞翔有关的字？', time: '16:11', highlight: 'learning' },
      { id: '5', role: 'child', content: '好呀好呀！', time: '16:12' },
      { id: '6', role: 'ai', content: '那我们再学一个"翔"字。"翔"就是飞得又高又远的意思，比如"飞翔"、"翱翔"。你以后想当飞行员，这个字一定要会写哦！✈️', time: '16:12', highlight: 'learning' },
    ],
  },
  d3: {
    id: 'd3',
    date: '2026-07-20',
    audio: { url: 'https://example.com/audio/d3.mp3', duration: 32 },
    messages: [
      { id: '1', role: 'child', content: '小智，我今天摔了一跤，膝盖好疼…', time: '18:05' },
      { id: '2', role: 'ai', content: '哎呀，听着都心疼呀。你有没有哭呀？摔疼的时候哭一下也没关系的。', time: '18:05' },
      { id: '3', role: 'child', content: '我忍住了，妈妈说小男子汉要坚强！', time: '18:06' },
      { id: '4', role: 'ai', content: '你真棒！不过坚强不是说不能哭，而是摔倒了再站起来。下次如果疼得厉害，告诉妈妈，让妈妈帮你吹吹，好不好？', time: '18:06', highlight: 'fun' },
      { id: '5', role: 'child', content: '好～妈妈给我贴了创可贴，疼疼飞走啦！', time: '18:07' },
    ],
  },
};

// ============ 亮点标签配置 ============
const HIGHLIGHT_CONFIG: Record<NonNullable<Message['highlight']>, { icon: string; label: string }> = {
  fun: { icon: '💡', label: '趣味时刻' },
  learning: { icon: '📚', label: '学习时刻' },
};

// ============ 工具 ============
function formatDateCN(iso: string): string {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return iso;
  return `${m[1]}年${parseInt(m[2], 10)}月${parseInt(m[3], 10)}日`;
}

function formatTime(s: number): string {
  const m = Math.floor(s / 60);
  const ss = s % 60;
  return `${m}:${String(ss).padStart(2, '0')}`;
}

// ============ 主组件 ============
export default function DialogueDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const id = params.id ?? 'd1';

  const userStore = useUserStore();
  const childStore = useChildStore();
  const childName =
    childStore.currentChild?.name ||
    userStore.childName ||
    '小明';

  const dialogue = MOCK_DIALOGUES[id];

  // ===== 状态 =====
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [isFavorite, setIsFavorite] = useState(false);
  const playTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  // ===== 副作用：组件卸载清理 =====
  useEffect(() => {
    return () => {
      if (playTimer.current) {
        clearInterval(playTimer.current);
        playTimer.current = null;
      }
    };
  }, []);

  // ===== 播放 =====
  const togglePlay = useCallback(() => {
    if (!dialogue?.audio) return;
    if (playing) {
      if (playTimer.current) clearInterval(playTimer.current);
      playTimer.current = null;
      setPlaying(false);
      setProgress(0);
      return;
    }
    setPlaying(true);
    const duration = dialogue.audio.duration;
    playTimer.current = setInterval(() => {
      setProgress(prev => {
        if (prev + 1 >= duration) {
          if (playTimer.current) clearInterval(playTimer.current);
          playTimer.current = null;
          setPlaying(false);
          return 0;
        }
        return prev + 1;
      });
    }, 1000);
  }, [playing, dialogue]);

  // ===== 顶部操作 =====
  const handleShare = useCallback(() => {
    console.log('生成分享卡片');
    Alert.alert('分享', '正在生成分享卡片…');
  }, []);

  // ===== 底部操作 =====
  const handleFavorite = useCallback(() => {
    setIsFavorite(prev => {
      const next = !prev;
      console.log(next ? '存入珍藏时刻' : '取消收藏');
      Alert.alert('', next ? '已存入珍藏时刻 ❤️' : '已取消收藏');
      return next;
    });
  }, []);

  const handleDelete = useCallback(() => {
    Alert.alert(
      '确定要删除这段对话吗？',
      '删除后将无法恢复。',
      [
        { text: '取消', style: 'cancel' },
        {
          text: '删除',
          style: 'destructive',
          onPress: () => {
            console.log('执行删除', id);
            router.back();
          },
        },
      ],
    );
  }, [id, router]);

  // ===== 渲染单条消息 =====
  const renderMessage = useCallback(({ item }: { item: Message }) => {
    const isChild = item.role === 'child';
    const highlightInfo = item.highlight ? HIGHLIGHT_CONFIG[item.highlight] : null;

    return (
      <View style={[styles.messageRow, isChild ? styles.messageRowChild : styles.messageRowAi]}>
        {/* 头像 */}
        <View style={[styles.avatar, isChild ? styles.avatarChild : styles.avatarAi]}>
          <Text style={styles.avatarText}>{isChild ? '👦' : '🤖'}</Text>
        </View>

        {/* 消息内容 */}
        <View style={[styles.messageContent, isChild ? styles.messageContentChild : styles.messageContentAi]}>
          {/* 亮点标记（右上角） */}
          {isChild && highlightInfo ? (
            <View style={[styles.highlightBadge, styles.highlightBadgeRight]}>
              <Text style={styles.highlightIcon}>{highlightInfo.icon}</Text>
              <Text style={styles.highlightLabel}>{highlightInfo.label}</Text>
            </View>
          ) : !isChild && highlightInfo ? (
            <View style={styles.highlightBadge}>
              <Text style={styles.highlightIcon}>{highlightInfo.icon}</Text>
              <Text style={styles.highlightLabel}>{highlightInfo.label}</Text>
            </View>
          ) : null}

          {/* 气泡 */}
          <View style={[styles.bubble, isChild ? styles.bubbleChild : styles.bubbleAi]}>
            <Text style={[styles.senderName, isChild ? styles.senderNameChild : styles.senderNameAi]}>
              {isChild ? childName : '小智'}
            </Text>
            <Text style={styles.messageText}>{item.content}</Text>
          </View>

          {/* 时间 */}
          <Text style={[styles.timeText, isChild ? styles.timeTextChild : styles.timeTextAi]}>
            {item.time}
          </Text>
        </View>
      </View>
    );
  }, [childName]);

  // ===== 空状态 =====
  if (!dialogue) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.headerIcon} hitSlop={10}>
            <Text style={styles.headerBack}>←</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>对话详情</Text>
          <View style={{ width: 32 }} />
        </View>
        <View style={styles.emptyWrap}>
          <Text style={styles.emptyEmoji}>🤔</Text>
          <Text style={styles.emptyText}>对话不存在</Text>
          <TouchableOpacity
            style={styles.emptyBtn}
            onPress={() => router.back()}
            activeOpacity={0.85}
          >
            <Text style={styles.emptyBtnText}>← 返回</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // ===== 主渲染 =====
  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* 顶部导航 */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.headerIcon} hitSlop={10}>
          <Text style={styles.headerBack}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{formatDateCN(dialogue.date)}</Text>
        <TouchableOpacity onPress={handleShare} style={styles.headerIcon} hitSlop={10}>
          <Text style={styles.headerShare}>📤</Text>
        </TouchableOpacity>
      </View>

      {/* 对话列表 */}
      <FlatList
        data={dialogue.messages}
        renderItem={renderMessage}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      />

      {/* 音频播放器 */}
      {dialogue.audio && (
        <Card style={styles.audioPlayer} padding="medium">
          <TouchableOpacity style={styles.audioPlayerContent} onPress={togglePlay} activeOpacity={0.8}>
            <View style={[styles.playBtn, playing && styles.playBtnPlaying]}>
              <Text style={styles.playIcon}>{playing ? '⏸' : '▶'}</Text>
            </View>
            <View style={styles.progressContainer}>
              <View style={styles.progressBar}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${(progress / dialogue.audio.duration) * 100}%` },
                  ]}
                />
              </View>
              <Text style={styles.timeLabel}>
                {formatTime(progress)} / {formatTime(dialogue.audio.duration)}
              </Text>
            </View>
          </TouchableOpacity>
        </Card>
      )}

      {/* 底部操作栏 */}
      <View style={styles.actionBar}>
        <TouchableOpacity style={styles.actionItem} onPress={handleFavorite} activeOpacity={0.7}>
          <Text style={styles.actionIcon}>{isFavorite ? '❤️' : '🤍'}</Text>
          <Text style={[styles.actionLabel, isFavorite && styles.actionLabelActive]}>
            {isFavorite ? '已收藏' : '收藏此对话'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionItem} onPress={handleShare} activeOpacity={0.7}>
          <Text style={styles.actionIcon}>📤</Text>
          <Text style={styles.actionLabel}>分享对话</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionItem, styles.actionItemBorder]}
          onPress={handleDelete}
          activeOpacity={0.7}
        >
          <Text style={styles.actionIcon}>🗑️</Text>
          <Text style={styles.actionLabelDanger}>删除对话</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

// ============ Styles ============
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: palette.bg.page,
  },

  // 顶部导航
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: palette.bg.card,
    borderBottomWidth: 1,
    borderBottomColor: palette.border.light,
  },
  headerIcon: {
    width: 40,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  headerBack: {
    fontSize: 24,
    color: palette.text.primary,
    fontWeight: fontWeight.medium,
  },
  headerShare: {
    fontSize: 20,
  },
  headerTitle: {
    flex: 1,
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
    textAlign: 'center',
  },

  // 对话列表
  listContent: {
    padding: spacing.md,
    paddingBottom: 220,
  },

  // 消息行
  messageRow: {
    flexDirection: 'row',
    marginBottom: spacing.md,
    alignItems: 'flex-start',
  },
  // 孩子：靠左
  messageRowChild: {
    flexDirection: 'row',
  },
  // 小智：靠右
  messageRowAi: {
    flexDirection: 'row-reverse',
  },

  // 头像
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 6,
  },
  avatarChild: {
    backgroundColor: '#E8F4FD',
  },
  avatarAi: {
    backgroundColor: '#FFEDE0',
  },
  avatarText: {
    fontSize: 22,
  },

  // 消息内容
  messageContent: {
    maxWidth: '75%',
    position: 'relative',
  },
  messageContentChild: {
    alignItems: 'flex-start',
  },
  messageContentAi: {
    alignItems: 'flex-end',
  },

  // 亮点标记
  highlightBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.warningLight,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.pill,
    marginBottom: 4,
    alignSelf: 'flex-start',
  },
  highlightBadgeRight: {
    alignSelf: 'flex-end',
  },
  highlightIcon: {
    fontSize: 12,
    marginRight: 4,
  },
  highlightLabel: {
    fontSize: 11,
    color: palette.brand,
    fontWeight: fontWeight.semibold,
  },

  // 气泡
  bubble: {
    padding: spacing.sm + 2,
    borderRadius: 16,
    ...shadow.light,
  },
  bubbleChild: {
    backgroundColor: '#E8F4FD',
    borderTopLeftRadius: 4,
  },
  bubbleAi: {
    backgroundColor: '#FFEDE0',
    borderTopRightRadius: 4,
  },

  // 说话人名称
  senderName: {
    fontSize: 11,
    fontWeight: fontWeight.semibold,
    marginBottom: 4,
  },
  senderNameChild: {
    color: '#4A90D9',
  },
  senderNameAi: {
    color: '#FF8A65',
  },

  // 消息文字
  messageText: {
    fontSize: 15,
    lineHeight: 22,
    color: palette.text.primary,
  },

  // 时间
  timeText: {
    fontSize: 11,
    color: palette.text.placeholder,
    marginTop: 4,
  },
  timeTextChild: {
    textAlign: 'left',
  },
  timeTextAi: {
    textAlign: 'right',
  },

  // 音频播放器
  audioPlayer: {
    position: 'absolute',
    bottom: 80,
    left: spacing.md,
    right: spacing.md,
  },
  audioPlayerContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  playBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: palette.brand,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  playBtnPlaying: {
    backgroundColor: palette.brandDark,
  },
  playIcon: {
    fontSize: 18,
    color: '#FFFFFF',
  },
  progressContainer: {
    flex: 1,
  },
  progressBar: {
    height: 6,
    backgroundColor: palette.border.light,
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 6,
  },
  progressFill: {
    height: '100%',
    backgroundColor: palette.brand,
    borderRadius: 3,
  },
  timeLabel: {
    fontSize: 12,
    color: palette.text.secondary,
  },

  // 底部操作栏
  actionBar: {
    flexDirection: 'row',
    backgroundColor: palette.bg.card,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderTopWidth: 1,
    borderTopColor: palette.border.light,
  },
  actionItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
  },
  actionItemBorder: {
    borderLeftWidth: 1,
    borderLeftColor: palette.border.light,
  },
  actionIcon: {
    fontSize: 22,
    marginBottom: 2,
  },
  actionLabel: {
    fontSize: 11,
    color: palette.text.primary,
  },
  actionLabelActive: {
    color: '#FF4D6D',
    fontWeight: fontWeight.semibold,
  },
  actionLabelDanger: {
    fontSize: 11,
    color: '#FF4D4F',
  },

  // 空状态
  emptyWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyEmoji: {
    fontSize: 48,
    marginBottom: spacing.md,
  },
  emptyText: {
    fontSize: fontSize.base,
    color: palette.text.secondary,
    marginBottom: spacing.lg,
  },
  emptyBtn: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: palette.brand,
  },
  emptyBtnText: {
    color: '#FFFFFF',
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
  },
});
