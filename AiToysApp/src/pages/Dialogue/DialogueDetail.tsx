/**
 * 对话详情页
 *
 * 展示孩子和小智的完整对话记录，支持音频播放和收藏分享
 */

import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  SafeAreaView,
  ActivityIndicator,
} from 'react-native';
import { theme } from '../../theme';
import { Card } from '../../components/common';
import { useChildStore } from '../../store/useChildStore';

// 消息类型
interface Message {
  id: string;
  role: 'child' | 'ai';
  content: string;
  time: string;
  highlight?: 'fun' | 'learning' | null;
  audioUrl?: string;
  audioDuration?: number;
}

// Mock 对话数据
const MOCK_DIALOGUE: Message[] = [
  {
    id: '1',
    role: 'child',
    content: '小智小智，你知道为什么天空是蓝色的吗？',
    time: '10:23',
    highlight: null,
  },
  {
    id: '2',
    role: 'ai',
    content: '哇，你问了一个好问题！天空是蓝色的是因为大气层会散射阳光。阳光看起来是白色的，但它其实包含了所有颜色的光。当阳光穿过大气层时，蓝色的光最容易向四面八方散开，所以天空看起来就是蓝色的啦！',
    time: '10:23',
    highlight: 'learning',
  },
  {
    id: '3',
    role: 'child',
    content: '那为什么傍晚的时候天空会变成红色呢？',
    time: '10:25',
    highlight: null,
  },
  {
    id: '4',
    role: 'ai',
    content: '傍晚的时候，太阳光要穿过更厚的大气层，蓝光被散射掉了，剩下的红光和橙光就照到了天空上，所以傍晚的天空是红红的，很漂亮对不对？',
    time: '10:25',
    highlight: 'learning',
  },
  {
    id: '5',
    role: 'child',
    content: '小智你讲的知识真有趣！',
    time: '10:26',
    highlight: null,
  },
  {
    id: '6',
    role: 'ai',
    content: '哈哈，谢谢你夸奖！其实世界上有很多有趣的现象，只要你多观察、多提问，就会发现更多惊喜哦！对了，你知道彩虹是怎么形成的吗？',
    time: '10:26',
    highlight: 'fun',
  },
  {
    id: '7',
    role: 'child',
    content: '不知道，快告诉我！',
    time: '10:27',
    highlight: null,
  },
  {
    id: '8',
    role: 'ai',
    content: '彩虹是阳光穿过空气中的小水滴时发生折射和反射形成的。小水滴就像一面面小小的三棱镜，把白色的阳光分解成了红、橙、黄、绿、蓝、靛、紫七种颜色，就形成了美丽的彩虹！',
    time: '10:28',
    highlight: 'learning',
  },
  {
    id: '9',
    role: 'child',
    content: '哇，原来是这样！小智你太厉害了！',
    time: '10:28',
    highlight: 'fun',
  },
];

// Mock 音频信息
const MOCK_AUDIO = {
  url: 'https://example.com/audio/dialogue123.mp3',
  duration: 45,
  currentTime: 0,
};

// 亮点标签配置
const HIGHLIGHT_CONFIG = {
  fun: { icon: '💡', label: '趣味时刻' },
  learning: { icon: '📚', label: '学习时刻' },
};

export default function DialogueDetailScreen() {
  const currentChild = useChildStore(state => state.currentChild);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [isFavorite, setIsFavorite] = useState(false);

  const childName = currentChild?.name || '小明';

  // 对话日期
  const dialogueDate = useMemo(() => {
    const now = new Date();
    return `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日`;
  }, []);

  // 切换播放状态
  const togglePlay = useCallback(() => {
    if (playing) {
      setPlaying(false);
      setProgress(0);
    } else {
      setPlaying(true);
      // 模拟播放进度
      const interval = setInterval(() => {
        setProgress(prev => {
          if (prev >= MOCK_AUDIO.duration) {
            clearInterval(interval);
            setPlaying(false);
            return 0;
          }
          return prev + 1;
        });
      }, 1000);
    }
  }, [playing]);

  // 收藏对话
  const handleFavorite = useCallback(() => {
    setIsFavorite(prev => !prev);
    console.log(isFavorite ? '取消收藏' : '存入珍藏时刻');
    Alert.alert(
      '',
      isFavorite ? '已取消收藏' : '已存入珍藏时刻'
    );
  }, [isFavorite]);

  // 分享对话
  const handleShare = useCallback(() => {
    console.log('生成分享卡片');
    Alert.alert('分享', '正在生成分享卡片...');
  }, []);

  // 删除对话
  const handleDelete = useCallback(() => {
    Alert.alert(
      '确定要删除这段对话吗？',
      '删除后无法恢复。',
      [
        { text: '取消', style: 'cancel' },
        {
          text: '删除',
          style: 'destructive',
          onPress: () => {
            console.log('执行删除');
            Alert.alert('已删除');
          },
        },
      ]
    );
  }, []);

  // 渲染消息气泡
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
        <View style={styles.messageContent}>
          {/* 亮点标记 */}
          {highlightInfo && (
            <View style={styles.highlightBadge}>
              <Text style={styles.highlightIcon}>{highlightInfo.icon}</Text>
              <Text style={styles.highlightLabel}>{highlightInfo.label}</Text>
            </View>
          )}

          {/* 气泡 */}
          <View style={[styles.bubble, isChild ? styles.bubbleChild : styles.bubbleAi]}>
            {/* 说话人名称 */}
            <Text style={[styles.senderName, isChild && styles.senderNameChild]}>
              {isChild ? childName : '小智'}
            </Text>
            <Text style={[styles.messageText, isChild ? styles.messageTextChild : styles.messageTextAi]}>
              {item.content}
            </Text>
          </View>

          {/* 时间 */}
          <Text style={[styles.timeText, !isChild && styles.timeTextAi]}>
            {item.time}
          </Text>
        </View>
      </View>
    );
  }, [childName]);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* 顶部导航 */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} activeOpacity={0.7}>
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{dialogueDate}</Text>
        <TouchableOpacity style={styles.shareBtn} activeOpacity={0.7}>
          <Text style={styles.shareIcon}>📤</Text>
        </TouchableOpacity>
      </View>

      {/* 对话列表 */}
      <FlatList
        data={MOCK_DIALOGUE}
        renderItem={renderMessage}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      />

      {/* 音频播放器 */}
      <Card style={styles.audioPlayer}>
        <TouchableOpacity style={styles.audioPlayerContent} onPress={togglePlay} activeOpacity={0.8}>
          <View style={styles.playBtn}>
            <Text style={styles.playIcon}>{playing ? '⏸' : '▶'}</Text>
          </View>
          <View style={styles.progressContainer}>
            <View style={styles.progressBar}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${(progress / MOCK_AUDIO.duration) * 100}%` },
                ]}
              />
            </View>
            <Text style={styles.timeLabel}>
              {Math.floor(progress / 60)}:{String(progress % 60).padStart(2, '0')} / {Math.floor(MOCK_AUDIO.duration / 60)}:{String(MOCK_AUDIO.duration % 60).padStart(2, '0')}
            </Text>
          </View>
        </TouchableOpacity>
      </Card>

      {/* 底部操作栏 */}
      <View style={styles.actionBar}>
        <TouchableOpacity
          style={styles.actionItem}
          onPress={handleFavorite}
          activeOpacity={0.7}
        >
          <Text style={styles.actionIcon}>{isFavorite ? '❤️' : '🤍'}</Text>
          <Text style={styles.actionLabel}>{isFavorite ? '已收藏' : '收藏此对话'}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionItem}
          onPress={handleShare}
          activeOpacity={0.7}
        >
          <Text style={styles.actionIcon}>📤</Text>
          <Text style={styles.actionLabel}>分享对话</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionItem, styles.actionItemDanger]}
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

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },

  // 顶部导航
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    backgroundColor: theme.colors.cardBg,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  backBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backIcon: {
    fontSize: 24,
    color: theme.colors.text,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: theme.colors.text,
  },
  shareBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shareIcon: {
    fontSize: 20,
  },

  // 对话列表
  listContent: {
    padding: theme.spacing.md,
    paddingBottom: 180,
  },

  // 消息行
  messageRow: {
    flexDirection: 'row',
    marginBottom: theme.spacing.lg,
  },
  messageRowChild: {
    flexDirection: 'row-reverse',
  },
  messageRowAi: {
    flexDirection: 'row',
  },

  // 头像
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarChild: {
    backgroundColor: '#E8F4FD',
  },
  avatarAi: {
    backgroundColor: theme.colors.highlight,
  },
  avatarText: {
    fontSize: 22,
  },

  // 消息内容
  messageContent: {
    flex: 1,
    marginHorizontal: theme.spacing.sm,
    maxWidth: '75%',
  },

  // 亮点标记
  highlightBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: theme.colors.highlight,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 2,
    borderRadius: 10,
    marginBottom: 4,
  },
  highlightIcon: {
    fontSize: 12,
    marginRight: 4,
  },
  highlightLabel: {
    fontSize: 11,
    color: theme.colors.primary,
    fontWeight: '500',
  },

  // 气泡
  bubble: {
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.medium,
  },
  bubbleChild: {
    backgroundColor: '#E8F4FD',
    borderBottomRightRadius: 4,
  },
  bubbleAi: {
    backgroundColor: theme.colors.aiBubble,
    borderBottomLeftRadius: 4,
  },

  // 说话人名称
  senderName: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.textSecondary,
    marginBottom: 4,
  },
  senderNameChild: {
    textAlign: 'right',
    color: '#4A90D9',
  },

  // 消息文字
  messageText: {
    fontSize: 15,
    lineHeight: 22,
  },
  messageTextChild: {
    color: theme.colors.text,
  },
  messageTextAi: {
    color: theme.colors.text,
  },

  // 时间
  timeText: {
    fontSize: 11,
    color: theme.colors.textSecondary,
    marginTop: 4,
    textAlign: 'right',
  },
  timeTextAi: {
    textAlign: 'left',
  },

  // 音频播放器
  audioPlayer: {
    position: 'absolute',
    bottom: 80,
    left: theme.spacing.md,
    right: theme.spacing.md,
    padding: theme.spacing.md,
  },
  audioPlayerContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  playBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.md,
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
    backgroundColor: theme.colors.border,
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 6,
  },
  progressFill: {
    height: '100%',
    backgroundColor: theme.colors.primary,
    borderRadius: 3,
  },
  timeLabel: {
    fontSize: 12,
    color: theme.colors.textSecondary,
  },

  // 底部操作栏
  actionBar: {
    flexDirection: 'row',
    backgroundColor: theme.colors.cardBg,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  actionItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionItemDanger: {
    borderLeftWidth: 1,
    borderLeftColor: theme.colors.border,
  },
  actionIcon: {
    fontSize: 24,
    marginBottom: 4,
  },
  actionLabel: {
    fontSize: 12,
    color: theme.colors.text,
  },
  actionLabelDanger: {
    fontSize: 12,
    color: theme.colors.danger,
  },
});
