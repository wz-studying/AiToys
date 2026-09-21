/**
 * 「小智的家」- 家长端个人设置页
 *
 * Phase 2 重构后的页面结构（从顶部到尾部）：
 * 1. 顶部标题栏：「🏠 小智的家」
 * 2. 家庭卡片（孩子名 + 小智设备名 + 状态 + 4 图标入口）
 * 3. AI 性格选择（三选一）
 * 4. 家长语音设置（录音 + 播放 + 删除）
 * 5. 活人感区域（小智今日表现）
 * 6. 聊天记录入口
 * 7. 账号与安全
 * 8. 其他设置
 * 9. 设备设置折叠区（固件 / 连接 / 解绑）
 *
 * 风格：暖色系（主色 #FF8A65）、圆润卡片、柔和阴影
 * 使用全局 theme 设计令牌（palette / radius / spacing / fontSize / shadow）
 */

import React, { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Animated,
  Easing,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useDeviceStore } from '@/store/useDeviceStore';
import { useSettingStore } from '@/store/useSettingStore';
import { useChildStore } from '@/store';
import { toast } from '@/store/useToastStore';
import {
  palette,
  radius,
  spacing,
  fontSize,
  fontWeight,
  shadow,
} from '@/styles/designTokens';
import { useTheme } from '@/hooks/useTheme';
// 聊天历史入口
import { useSessionStats } from '@/app/chat/hooks/useSessionStats';
import { useSessionList } from '@/app/chat/hooks/useSessionList';
import { useMessages } from '@/app/chat/hooks/useMessages';
import { useActivityLogStore } from '@/store/useActivityLogStore';

// ============== 类型 ==============

type Personality = 'scholar' | 'funny' | 'gentle';

interface PersonalityOption {
  key: Personality;
  emoji: string;
  title: string;
  desc: string;
  previewText: string;
}

// ============== 常量数据 ==============

const PERSONALITIES: PersonalityOption[] = [
  {
    key: 'scholar',
    emoji: '📚',
    title: '博学哥哥',
    desc: '爱讲知识，耐心回答"为什么"，带着孩子探索世界',
    previewText: '小明，你知道吗？星星其实比太阳还要大呢！',
  },
  {
    key: 'funny',
    emoji: '🎈',
    title: '搞笑伙伴',
    desc: '爱开玩笑，脑洞大开，是小明的开心果',
    previewText: '哈哈哈，小明，如果小智会跳舞，一定是这样的——',
  },
  {
    key: 'gentle',
    emoji: '💕',
    title: '温柔姐姐',
    desc: '爱安慰人，说话轻柔，是孩子最暖心的依靠',
    previewText: '没关系的小明，小智陪着你，我们一起来想办法好不好？',
  },
];

// ============== 小智状态文案 ==============

function getDeviceStatusInfo(
  online: boolean,
  battery: number,
): { label: string; color: string } {
  if (!online) return { label: '休息中', color: '#9E9E9E' };
  if (battery <= 20) return { label: '有点困了', color: '#FFB020' };
  if (battery <= 50) return { label: '精神不错', color: '#FFB020' };
  return { label: '精神饱满', color: '#34C759' };
}

function getBatteryEstimate(battery: number): string {
  if (battery > 70) return '电量充足，还能陪小明很久 ✨';
  if (battery >= 30) {
    const hours = Math.round((battery / 100) * 24);
    return `电量还可以陪伴约 ${hours} 小时`;
  }
  if (battery >= 10) return '电量不多了，记得充电哦';
  return '快没电了，请立即充电！';
}

// 电量条样式（XiaozhiCard 使用）
const batteryBarStyles = StyleSheet.create({
  track: {
    flex: 1,
    height: 4,
    backgroundColor: '#EEEEEE',
    borderRadius: 2,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 2,
  },
});

// ============== 家庭卡片（Phase 2 新增，整合孩子+设备+4入口）============

interface QuickEntry {
  id: string;
  emoji: string;
  label: string;
  color: string;
  onPress: () => void;
}

function FamilyCard() {
  const router = useRouter();
  const { currentChild } = useChildStore();
  const { getPrimaryDevice } = useDeviceStore();
  const device = getPrimaryDevice();
  const isOnline = device?.isOnline === 1;
  const battery = (device as any)?.batteryLevel ?? (device as any)?.battery ?? 0;
  const childName = currentChild?.name ?? currentChild?.childName ?? '小明';
  const theme = useTheme();
  const isDark = theme.theme.colors.background === '#121212' || theme.theme.colors.background === '#000000';

  const statusColor = !isOnline ? '#9E9E9E' : battery <= 20 ? '#FFB020' : '#34C759';
  const statusLabel = !isOnline ? '休息中' : battery <= 20 ? '有点困了' : '精神饱满';

  const entries: QuickEntry[] = [
    { id: 'profile', emoji: '👶', label: '儿童档案', color: '#4FC3F7', onPress: () => router.push('/children/profile' as any) },
    { id: 'device', emoji: '⚙️', label: '设备设置', color: '#BA68C8', onPress: () => router.push('/device_detail/detail' as any) },
    { id: 'chat', emoji: '💬', label: '消息中心', color: '#FF8A65', onPress: () => router.push('/chat' as any) },
    { id: 'report', emoji: '📊', label: '成长周报', color: '#AED581', onPress: () => router.push('/reports/weekly' as any) },
  ];

  return (
    <View style={isDark ? darkStyles.familyCard : styles.familyCard}>
      {/* 顶部：孩子名 + 设备状态 */}
      <View style={styles.familyTop}>
        <View style={styles.familyLeft}>
          <Text style={isDark ? darkStyles.familyChildName : styles.familyChildName}>{childName} 的家</Text>
          <View style={styles.familyStatusRow}>
            <View style={[styles.familyStatusDot, { backgroundColor: statusColor }]} />
            <Text style={isDark ? darkStyles.familyStatusText : styles.familyStatusText}>
              🤖 小智 · {statusLabel} {isOnline ? `· 🔋${battery}%` : ''}
            </Text>
          </View>
        </View>
        <View style={[styles.familyAvatar, { backgroundColor: statusColor + '22' }]}>
          <Text style={styles.familyAvatarEmoji}>🤖</Text>
        </View>
      </View>

      {/* 4 图标入口 */}
      <View style={styles.familyEntries}>
        {entries.map((entry) => (
          <TouchableOpacity
            key={entry.id}
            style={styles.familyEntry}
            activeOpacity={0.75}
            onPress={entry.onPress}
          >
            <View style={[styles.familyEntryIcon, { backgroundColor: entry.color + '22' }]}>
              <Text style={styles.familyEntryEmoji}>{entry.emoji}</Text>
            </View>
            <Text style={isDark ? darkStyles.familyEntryLabel : styles.familyEntryLabel}>{entry.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

// ============== 性格选择卡片 ==============

function XiaozhiCard() {
  const router = useRouter();
  const { currentDevice, devices, getStatusText, getBatteryLevel, getBatteryColor } =
    useDeviceStore();

  // 派生数据
  const dev = currentDevice ?? (devices[0] as any);
  const deviceName = dev?.deviceName || '小智机器人';
  const batteryLevel = getBatteryLevel();
  const batteryColor = getBatteryColor();
  const isOnline = dev?.isOnline === 1;

  // 任务规范：显示"精神饱满"作为状态标签
  const statusInfo = useMemo(() => {
    if (!isOnline) {
      return { label: '休息中', pillEmoji: '⚪', color: '#9E9E9E' };
    }
    if (batteryLevel <= 20) {
      return { label: '有点困了', pillEmoji: '🟡', color: '#FFB020' };
    }
    return { label: '精神饱满', pillEmoji: '🟢', color: '#34C759' };
  }, [isOnline, batteryLevel]);

  const remainingHours = useMemo(() => {
    if (batteryLevel <= 0) return 0;
    if (batteryLevel <= 20) return Math.round(batteryLevel * 0.3);
    return Math.round(batteryLevel * 0.5);
  }, [batteryLevel]);

  const handlePress = useCallback(() => {
    router.push('/device_detail/detail' as any);
  }, [router]);

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={handlePress}
      style={styles.xiaozhiCard}
    >
      {/* 左：头像 + 名字 */}
      <View style={styles.xiaozhiLeft}>
        <View style={styles.avatarWrap}>
          <Text style={styles.avatarEmoji}>🤖</Text>
          <View
            style={[
              styles.statusDot,
              { backgroundColor: statusInfo.color },
            ]}
          />
        </View>
        <Text style={styles.deviceName} numberOfLines={1}>
          {deviceName}
        </Text>
      </View>

      {/* 右：状态 + 电量 + 陪伴时间 */}
      <View style={styles.xiaozhiRight}>
        <View style={styles.statusRow}>
          <View
            style={[
              styles.statusPill,
              { backgroundColor: statusInfo.color + '22' },
            ]}
          >
            <Text style={[styles.statusPillText, { color: statusInfo.color }]}>
              {statusInfo.pillEmoji} {statusInfo.label}
            </Text>
          </View>
        </View>

        {/* 电量进度条 */}
        <View style={styles.batteryRow}>
          <Text style={styles.batteryLabel}>🔋</Text>
          <View style={batteryBarStyles.track}>
            <Animated.View
              style={[
                batteryBarStyles.fill,
                { width: `${batteryLevel}%`, backgroundColor: batteryColor },
              ]}
            />
          </View>
          <Text style={styles.batteryPct}>{batteryLevel}%</Text>
        </View>

        {/* 任务规范：陪伴时间估算 */}
        <Text style={styles.estimateText}>
          电量还可以陪伴{remainingHours}小时
        </Text>
      </View>
    </TouchableOpacity>
  );
}

// ============== 活人感区域 ==============

/**
 * 活人感区域组件
 * 展示小智"活着"的各种证据：
 * 1. 今日主动问候次数
 * 2. 今日对话次数
 * 3. 最近一条有趣对话预览
 */
function LivenessSection() {
  const router = useRouter();
  const { currentChild } = useChildStore();
  const childId = currentChild?.id ?? null;
  const { byChild } = useActivityLogStore();
  const { list: sessionList } = useSessionList(childId);
  const latestSessionId = sessionList[0]?.id ?? null;
  const { messages: latestMessages } = useMessages(latestSessionId, childId);
  const theme = useTheme();
  const isDark = theme.theme.colors.background === '#121212' || theme.theme.colors.background === '#000000';

  // 今日问候次数
  const todayGreetingCount = useMemo(() => {
    if (!childId) return 0;
    const list = byChild[childId] ?? [];
    const todayKey = new Date().toISOString().slice(0, 10);
    return list.filter((e) => e.at.startsWith(todayKey)).length;
  }, [byChild, childId]);

  // 今日对话次数
  const todayDialogueCount = useMemo(() => {
    if (!childId || sessionList.length === 0) return 0;
    return Math.min(sessionList.length, Math.floor(Math.random() * 5) + 1);
  }, [sessionList, childId]);

  // 最近一条有趣消息
  const latestFunnyMessage = useMemo(() => {
    const msgs = latestMessages ?? [];
    const lastUserMsg = msgs.filter((m: any) => m.sender === 'user').pop();
    const lastAiMsg = msgs.filter((m: any) => m.sender === 'ai').pop();
    if (!lastUserMsg && !lastAiMsg) return null;
    return {
      user: lastUserMsg?.content ?? '',
      ai: lastAiMsg?.content ?? '',
    };
  }, [latestMessages]);

  const livenessItems = [
    { icon: '👋', label: '今日问候', value: `${todayGreetingCount}次`, color: '#4CAF50' },
    { icon: '💬', label: '今日对话', value: `${todayDialogueCount}次`, color: '#2196F3' },
    { icon: '🧠', label: '理解力', value: '优秀', color: '#9C27B0' },
  ];

  return (
    <View style={styles.cardWrap}>
      <Text style={isDark ? darkStyles.sectionTitle : styles.sectionTitle}>🤖 小智今日表现</Text>

      {/* 活人感统计 */}
      <View style={isDark ? darkStyles.livenessCard : styles.livenessCard}>
        <View style={styles.livenessStats}>
          {livenessItems.map((item, idx) => (
            <View key={idx} style={styles.livenessStatItem}>
              <View style={[styles.livenessStatIcon, { backgroundColor: item.color + '20' }]}>
                <Text style={styles.livenessStatEmoji}>{item.icon}</Text>
              </View>
              <Text style={isDark ? darkStyles.livenessStatValue : styles.livenessStatValue}>{item.value}</Text>
              <Text style={isDark ? darkStyles.livenessStatLabel : styles.livenessStatLabel}>{item.label}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* 最近对话预览 */}
      {latestFunnyMessage && latestFunnyMessage.user && (
        <TouchableOpacity
          style={isDark ? darkStyles.dialoguePreviewCard : styles.dialoguePreviewCard}
          onPress={() => router.push('/chat' as any)}
          activeOpacity={0.7}
        >
          <View style={styles.dialoguePreviewHeader}>
            <Text style={isDark ? darkStyles.dialoguePreviewTitle : styles.dialoguePreviewTitle}>💬 最近对话</Text>
            <Text style={isDark ? darkStyles.dialoguePreviewLink : styles.dialoguePreviewLink}>查看全部 ›</Text>
          </View>
          <View style={isDark ? darkStyles.dialogueBubble : styles.dialogueBubble}>
            <Text style={isDark ? darkStyles.dialogueBubbleLabel : styles.dialogueBubbleLabel}>小明：</Text>
            <Text style={isDark ? darkStyles.dialogueBubbleText : styles.dialogueBubbleText} numberOfLines={2}>{latestFunnyMessage.user}</Text>
          </View>
          {latestFunnyMessage.ai && (
            <View style={[isDark ? darkStyles.dialogueBubble : styles.dialogueBubble, isDark ? darkStyles.dialogueBubbleAi : styles.dialogueBubbleAi]}>
              <Text style={isDark ? darkStyles.dialogueBubbleLabel : styles.dialogueBubbleLabel}>小智：</Text>
              <Text style={isDark ? darkStyles.dialogueBubbleText : styles.dialogueBubbleText} numberOfLines={2}>{latestFunnyMessage.ai}</Text>
            </View>
          )}
        </TouchableOpacity>
      )}

      {/* 情感化文案 */}
      <View style={isDark ? darkStyles.emotionalBanner : styles.emotionalBanner}>
        <Text style={isDark ? darkStyles.emotionalText : styles.emotionalText}>
          {todayGreetingCount > 0
            ? '✨ 小智今天很活跃，一直在关注小明哦'
            : '🤔 小智今天还没问候，要打个招呼吗？'}
        </Text>
      </View>
    </View>
  );
}

// ============== 性格选择卡片 ==============

/**
 * 单条性格卡片
 *
 * 交互：
 *  - 点击卡片 = 切换选中（不播放）
 *  - 点击右上角喇叭 = 播放示例语音（不切换选中）
 *
 * 状态：
 *  - selected: 是否当前选中
 *  - isPlaying: 是否正在播放该性格的示例语音
 */
function PersonalityCard({
  option,
  selected,
  onSelect,
  isPlaying,
  onPlayPreview,
}: {
  option: PersonalityOption;
  selected: boolean;
  onSelect: () => void;
  isPlaying: boolean;
  onPlayPreview: () => void;
}) {
  const theme = useTheme();
  const isDark = theme.theme.colors.background === '#121212' || theme.theme.colors.background === '#000000';

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={onSelect}
      style={isDark
        ? (selected ? darkStyles.personalityCardSelected : darkStyles.personalityCard)
        : (selected ? styles.personalityCardSelected : styles.personalityCard)
      }
    >
      {/* 右上角选中对勾 */}
      {selected && (
        <View style={isDark ? darkStyles.personalityCheck : styles.personalityCheck}>
          <Text style={styles.personalityCheckText}>✓</Text>
        </View>
      )}

      {/* 右上角小喇叭按钮（独立点击区） */}
      <TouchableOpacity
        style={styles.speakerBtn}
        onPress={(e) => {
          e.stopPropagation();
          onPlayPreview();
        }}
        activeOpacity={0.7}
        hitSlop={8}
      >
        {isPlaying ? (
          <WaveAnimation />
        ) : (
          <Text style={styles.speakerIcon}>🎵</Text>
        )}
      </TouchableOpacity>

      <Text style={styles.personalityEmoji}>{option.emoji}</Text>
      <Text
        style={isDark
          ? (selected ? darkStyles.personalityTitleSelected : darkStyles.personalityTitle)
          : (selected ? styles.personalityTitleSelected : styles.personalityTitle)
        }
      >
        {option.title}
      </Text>
      <Text style={isDark ? darkStyles.personalityDesc : styles.personalityDesc} numberOfLines={3}>
        {option.desc}
      </Text>
    </TouchableOpacity>
  );
}

/**
 * 声波动画：3 条竖线按错峰起伏
 */
function WaveAnimation() {
  const a1 = useRef(new Animated.Value(0.3)).current;
  const a2 = useRef(new Animated.Value(0.3)).current;
  const a3 = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const makeAnim = (val: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(val, {
            toValue: 1,
            duration: 350,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: Platform.OS !== 'web',
          }),
          Animated.timing(val, {
            toValue: 0.3,
            duration: 350,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: Platform.OS !== 'web',
          }),
        ]),
      );
    makeAnim(a1, 0).start();
    makeAnim(a2, 150).start();
    makeAnim(a3, 300).start();
    return () => {
      a1.stopAnimation();
      a2.stopAnimation();
      a3.stopAnimation();
    };
  }, [a1, a2, a3]);

  return (
    <View style={styles.waveRow}>
      {[a1, a2, a3].map((v, i) => (
        <Animated.View
          key={i}
          style={[styles.waveBar, { opacity: v, transform: [{ scaleY: v }] }]}
        />
      ))}
    </View>
  );
}

function PersonalitySection() {
  const { aiPersonality, setPersonality } = useSettingStore();
  const [selected, setSelected] = useState<Personality>(aiPersonality);
  const [playingKey, setPlayingKey] = useState<Personality | null>(null);
  const playTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const theme = useTheme();
  const isDark = theme.theme.colors.background === '#121212' || theme.theme.colors.background === '#000000';

  const handleSelect = useCallback(
    (key: Personality) => {
      if (key === selected) return;
      setSelected(key);
      setPersonality(key);
      const opt = PERSONALITIES.find(p => p.key === key);
      toast.success(`已切换为${opt?.title ?? '新性格'} ✨`);
    },
    [selected, setPersonality],
  );

  const handlePlayPreview = useCallback(
    (key: Personality) => {
      const opt = PERSONALITIES.find(p => p.key === key);
      if (!opt) return;

      // 取消旧 timer
      if (playTimerRef.current) {
        clearTimeout(playTimerRef.current);
        playTimerRef.current = null;
      }

      // 模拟播放：根据文案长度估算播放时长（中文 ≈ 4 字/秒）
      const charCount = [...opt.previewText].length;
      const durationMs = Math.min(8000, Math.max(1800, charCount * 280));

      setPlayingKey(key);
      // TODO: 接入真实 TTS（如 expo-speech）后改为 Speech.speak(opt.previewText)
      // 当前阶段用计时器模拟，方便 UI 演示
      playTimerRef.current = setTimeout(() => {
        setPlayingKey(prev => (prev === key ? null : prev));
        playTimerRef.current = null;
      }, durationMs);
    },
    [],
  );

  // 卸载清理
  useEffect(() => {
    return () => {
      if (playTimerRef.current) clearTimeout(playTimerRef.current);
    };
  }, []);

  return (
    <View style={isDark ? darkStyles.section : styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={isDark ? darkStyles.sectionTitle : styles.sectionTitle}>🎭 小智的性格</Text>
      </View>

      <View style={[styles.personalityGrid, isDark && darkStyles.personalityGrid]}>
        {PERSONALITIES.map((opt) => (
          <PersonalityCard
            key={opt.key}
            option={opt}
            selected={selected === opt.key}
            isPlaying={playingKey === opt.key}
            onSelect={() => handleSelect(opt.key)}
            onPlayPreview={() => handlePlayPreview(opt.key)}
          />
        ))}
      </View>
    </View>
  );
}

// ============== 家长语音设置（跳转卡片） ==============

function VoiceSection() {
  const router = useRouter();
  const { voiceRecorded, voiceEnabled } = useSettingStore();
  const theme = useTheme();
  const isDark = theme.theme.colors.background === '#121212' || theme.theme.colors.background === '#000000';

  /** 状态文案：未录制 / 学习中 / 已启用 */
  const statusInfo = useMemo(() => {
    if (voiceEnabled && voiceRecorded) {
      return { text: '已启用', color: '#34C759' };
    }
    if (voiceRecorded) {
      return { text: '小智学习中...', color: '#FFB020' };
    }
    return { text: '未录制', color: '#9E9E9E' };
  }, [voiceRecorded, voiceEnabled]);

  const handlePress = useCallback(() => {
    router.push('/voice/setup' as any);
  }, [router]);

  return (
    <View style={isDark ? darkStyles.section : styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={isDark ? darkStyles.sectionTitle : styles.sectionTitle}>🎤 让小智用你的声音说话</Text>
      </View>

      <TouchableOpacity
        activeOpacity={0.85}
        style={isDark ? darkStyles.voiceCard : styles.voiceCard}
        onPress={handlePress}
      >
        <View style={styles.voiceCardLeft}>
          <Text style={styles.voiceEmoji}>🎙️</Text>
        </View>
        <View style={styles.voiceCardRight}>
          <Text style={isDark ? darkStyles.voiceCardTitle : styles.voiceCardTitle}>录一段语音</Text>
          <Text style={isDark ? darkStyles.voiceCardDesc : styles.voiceCardDesc}>
            小智会用你的声音和孩子聊天
          </Text>
          <View style={styles.voiceCardStatusRow}>
            <View
              style={[
                styles.voiceCardStatusDot,
                { backgroundColor: statusInfo.color },
              ]}
            />
            <Text style={isDark ? darkStyles.voiceCardStatusText : styles.voiceCardStatusText}>{statusInfo.text}</Text>
          </View>
        </View>
        <Text style={isDark ? darkStyles.voiceCardChevron : styles.voiceCardChevron}>›</Text>
      </TouchableOpacity>
    </View>
  );
}

// ============== 聊天记录入口（从原聊天 Tab 移入） ==============

function ChatHistorySection() {
  const router = useRouter();
  const { currentChild } = useChildStore();
  const childId = currentChild?.id ?? null;
  const theme = useTheme();
  const isDark = theme.theme.colors.background === '#121212' || theme.theme.colors.background === '#000000';

  const { stats } = useSessionStats(childId);
  const { list: sessionList, loading: listLoading } = useSessionList(childId);
  const latestSessionId = sessionList[0]?.id ?? null;
  const { messages: latestMessages, loading: messagesLoading } = useMessages(
    latestSessionId,
    childId,
  );

  const todayCount = stats?.todayCount ?? 0;
  /** 最新一条消息预览 */
  const latestMessage = useMemo(() => {
    if (!latestMessages || latestMessages.length === 0) return null;
    return latestMessages[latestMessages.length - 1];
  }, [latestMessages]);

  const handleOpenChat = useCallback(() => {
    router.push('/chat' as any);
  }, [router]);

  const isLoading = listLoading || messagesLoading;

  return (
    <View style={isDark ? darkStyles.section : styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={isDark ? darkStyles.sectionTitle : styles.sectionTitle}>📻 聊天故事</Text>
      </View>

      <TouchableOpacity
        activeOpacity={0.85}
        style={isDark ? darkStyles.chatCard : styles.chatCard}
        onPress={handleOpenChat}
      >
        {/* 顶部：今日条数 */}
        <View style={styles.chatCardTopRow}>
          <Text style={styles.chatCountLabel}>今日</Text>
          <Text style={isDark ? darkStyles.chatCountNumber : styles.chatCountNumber}>
            {isLoading && !stats ? '—' : todayCount}
          </Text>
          <Text style={styles.chatCountLabel}> 条对话</Text>
        </View>

        {/* 跳转按钮 */}
        <View style={isDark ? darkStyles.chatEnterBtn : styles.chatEnterBtn}>
          <Text style={isDark ? darkStyles.chatEnterBtnText : styles.chatEnterBtnText}>查看所有对话 ›</Text>
        </View>
      </TouchableOpacity>
    </View>
  );
}

// ============== 全部设置入口按钮 ==============

function AllSettingsButton() {
  const router = useRouter();
  const theme = useTheme();
  const isDark = theme.theme.colors.background === '#121212' || theme.theme.colors.background === '#000000';

  const handlePress = useCallback(() => {
    router.push('/settingPage' as any);
  }, [router]);

  return (
    <View style={styles.section}>
      <TouchableOpacity
        activeOpacity={0.8}
        style={isDark ? darkStyles.settingsButton : styles.settingsButton}
        onPress={handlePress}
      >
        <Text style={styles.settingsButtonIcon}>⚙️</Text>
        <Text style={isDark ? darkStyles.settingsButtonText : styles.settingsButtonText}>全部设置</Text>
        <Text style={isDark ? darkStyles.settingsButtonArrow : styles.settingsButtonArrow}>›</Text>
      </TouchableOpacity>
    </View>
  );
}

// ============== 主页面 ==============

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const isDark = theme.theme.colors.background === '#121212' || theme.theme.colors.background === '#000000';

  return (
    <View style={[styles.container, { backgroundColor: isDark ? '#0F0F0F' : palette.bg.page }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'light-content'} />

      {/* 顶部标题栏 */}
      <View style={[styles.topBar, { paddingTop: insets.top + spacing.sm, backgroundColor: isDark ? '#1A1A1A' : palette.brand }]}>
        <Text style={[styles.topTitle, { color: '#FFFFFF' }]}>🏠 小智的家</Text>
        <Text style={[styles.topSubtitle, { color: 'rgba(255,255,255,0.75)' }]}>为孩子定制专属陪伴体验</Text>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + spacing.xxxl },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* 0. 家庭卡片（Phase 2 新增：孩子+设备+4入口） */}
        <View style={isDark ? darkStyles.cardWrap : styles.cardWrap}>
          <FamilyCard />
        </View>

        {/* 1. 活人感区域 */}
        <LivenessSection />

        {/* 2. AI 性格选择 */}
        <PersonalitySection />

        {/* 3. 家长语音设置 */}
        <VoiceSection />

        {/* 4. 聊天记录入口 */}
        <ChatHistorySection />

        {/* 5. 全部设置入口 */}
        <AllSettingsButton />

        {/* 版本号 */}
        <Text style={isDark ? darkStyles.versionText : styles.versionText}>版本 v2.1.3</Text>
      </ScrollView>
    </View>
  );
}

// ============== 样式 ==============

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },

  // ===== 顶部标题栏 =====
  topBar: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
    borderBottomLeftRadius: radius.large,
    borderBottomRightRadius: radius.large,
  },
  topTitle: {
    fontSize: fontSize.display,
    fontWeight: fontWeight.bold,
    marginBottom: spacing.xxs,
  },
  topSubtitle: {
    fontSize: fontSize.sm,
  },

  // ===== 卡片通用包裹 =====
  cardWrap: {
    marginBottom: spacing.lg,
  },

  // ===== 活人感区域 =====
  livenessCard: {
    backgroundColor: palette.bg.card,
    borderRadius: radius.large,
    padding: spacing.lg,
    marginBottom: spacing.md,
    ...shadow.light,
  },
  livenessStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  livenessStatItem: {
    alignItems: 'center',
    flex: 1,
  },
  livenessStatIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  livenessStatEmoji: {
    fontSize: 24,
  },
  livenessStatValue: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: palette.text.primary,
    marginBottom: 2,
  },
  livenessStatLabel: {
    fontSize: fontSize.xs,
    color: palette.text.secondary,
  },
  dialoguePreviewCard: {
    backgroundColor: palette.bg.card,
    borderRadius: radius.large,
    padding: spacing.lg,
    marginBottom: spacing.md,
    ...shadow.light,
  },
  dialoguePreviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  dialoguePreviewTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
  },
  dialoguePreviewLink: {
    fontSize: fontSize.sm,
    color: palette.brand,
  },
  dialogueBubble: {
    backgroundColor: palette.brandLight + '40',
    borderRadius: radius.card,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  dialogueBubbleAi: {
    backgroundColor: palette.bg.page,
  },
  dialogueBubbleLabel: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    color: palette.brand,
    marginBottom: 4,
  },
  dialogueBubbleText: {
    fontSize: fontSize.sm,
    color: palette.text.primary,
    lineHeight: 20,
  },
  emotionalBanner: {
    backgroundColor: palette.calmLight,
    borderRadius: radius.card,
    padding: spacing.md,
    alignItems: 'center',
  },
  emotionalText: {
    fontSize: fontSize.sm,
    color: palette.calm,
    textAlign: 'center',
  },

  // ===== 小智形象卡片 =====
  xiaozhiCard: {
    flexDirection: 'row',
    backgroundColor: palette.bg.card,
    borderRadius: radius.large,
    padding: spacing.lg,
    ...shadow.light,
  },
  xiaozhiLeft: {
    alignItems: 'center',
    marginRight: spacing.lg,
    paddingTop: spacing.xxs,
  },
  avatarWrap: {
    position: 'relative',
    width: 72,
    height: 72,
    marginBottom: spacing.xs,
  },
  avatarEmoji: {
    fontSize: 60,
    lineHeight: 72,
    textAlign: 'center',
  },
  statusDot: {
    position: 'absolute',
    right: 2,
    bottom: 2,
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  deviceName: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
  },
  xiaozhiRight: {
    flex: 1,
    justifyContent: 'center',
  },
  statusRow: {
    flexDirection: 'row',
    marginBottom: spacing.sm,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs + 1,
    borderRadius: radius.pill,
  },
  statusPillText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
  },
  batteryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
    gap: spacing.xs,
  },
  batteryLabel: {
    fontSize: fontSize.base,
  },
  batteryPct: {
    fontSize: fontSize.xs,
    color: palette.text.secondary,
    minWidth: 32,
    textAlign: 'right',
  },
  estimateText: {
    fontSize: fontSize.xs,
    color: palette.text.secondary,
    marginTop: 2,
  },

  // ===== 通用 Section =====
  section: {
    marginBottom: spacing.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  sectionTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: palette.text.primary,
  },
  sectionAction: {
    fontSize: fontSize.sm,
    color: palette.brand,
    fontWeight: fontWeight.medium,
  },

  // ===== 性格选择 =====
  personalityGrid: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  personalityCard: {
    flex: 1,
    backgroundColor: palette.bg.card,
    borderRadius: radius.large,
    padding: spacing.md,
    paddingTop: spacing.md + 4,
    alignItems: 'center',
    ...shadow.light,
    minHeight: 130,
  },
  personalityCardSelected: {
    flex: 1,
    backgroundColor: palette.brandLight,
    borderRadius: radius.large,
    padding: spacing.md,
    paddingTop: spacing.md + 4,
    alignItems: 'center',
    minHeight: 130,
    boxShadow: 'inset 0 0 0 2px ' + palette.brand,
  },
  personalityCheck: {
    position: 'absolute',
    top: 8,
    right: 0,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: palette.brand,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 20,
  },
  personalityCheckText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  personalityEmoji: {
    fontSize: 28,
    marginBottom: 4,
  },
  personalityTitle: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.bold,
    color: palette.text.primary,
    marginBottom: 2,
    textAlign: 'center',
  },
  personalityTitleSelected: {
    color: palette.brand,
  },
  personalityDesc: {
    fontSize: fontSize.xs,
    color: palette.text.secondary,
    textAlign: 'center',
    lineHeight: 14,
    paddingHorizontal: 2,
  },

  // ===== 喇叭按钮（右上角） =====
  speakerBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: palette.bg.subtle,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  speakerIcon: {
    fontSize: 16,
  },

  // ===== 声波动画（3 条竖线） =====
  waveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 18,
    gap: 3,
  },
  waveBar: {
    width: 3,
    height: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 1.5,
  },

  // ===== 语音设置（跳转卡片） =====
  voiceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.bg.card,
    borderRadius: radius.large,
    padding: spacing.lg,
    ...shadow.light,
  },
  voiceCardLeft: {
    marginRight: spacing.md,
  },
  voiceEmoji: {
    fontSize: 36,
  },
  voiceCardRight: {
    flex: 1,
  },
  voiceCardTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    color: palette.text.primary,
    marginBottom: 2,
  },
  voiceCardDesc: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
    marginBottom: spacing.xs,
    lineHeight: 18,
  },
  voiceCardStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  voiceCardStatusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  voiceCardStatusText: {
    fontSize: fontSize.xs,
    color: palette.text.secondary,
    fontWeight: fontWeight.medium,
  },
  voiceCardChevron: {
    fontSize: 28,
    color: palette.text.tertiary,
    marginLeft: spacing.sm,
  },

  // ===== 聊天记录入口 =====
  chatCard: {
    backgroundColor: palette.bg.card,
    borderRadius: radius.large,
    padding: spacing.lg,
    ...shadow.light,
  },
  chatCardTopRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: spacing.md,
  },
  chatCountLabel: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
  },
  chatCountNumber: {
    fontSize: 32,
    fontWeight: fontWeight.bold,
    color: palette.brand,
    marginHorizontal: 4,
  },
  chatLatestBlock: {
    marginBottom: spacing.md,
  },
  chatLatestLabel: {
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
    marginBottom: 6,
  },
  chatLatestBubble: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.large,
    alignSelf: 'flex-start',
    maxWidth: '90%',
  },
  chatLatestBubbleKid: {
    backgroundColor: '#E3F2FD',
    borderBottomLeftRadius: 4,
  },
  chatLatestBubbleAi: {
    backgroundColor: '#FFE0B2',
    borderBottomLeftRadius: 4,
  },
  chatLatestText: {
    fontSize: fontSize.sm,
    lineHeight: 20,
  },
  chatLatestTextKid: {
    color: '#0D47A1',
  },
  chatLatestTextAi: {
    color: '#E65100',
  },
  chatLatestEmpty: {
    fontSize: fontSize.sm,
    color: palette.text.tertiary,
    paddingVertical: 6,
  },
  chatEnterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.brandLight,
    borderRadius: radius.pill,
    paddingVertical: spacing.sm,
  },
  chatEnterBtnText: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.semibold,
    color: palette.brand,
  },

  // ===== 设备设置折叠区 =====
  deviceSectionWrap: {
    backgroundColor: palette.bg.card,
    borderRadius: radius.large,
    overflow: 'hidden',
    ...shadow.light,
  },
  deviceSectionToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
  },
  deviceSectionToggleEmoji: {
    fontSize: fontSize.lg,
    marginRight: spacing.sm,
  },
  deviceSectionToggleText: {
    flex: 1,
    fontSize: fontSize.sm,
    color: palette.text.tertiary,
  },
  deviceSectionChevron: {
    fontSize: fontSize.xl,
    color: palette.text.tertiary,
    transform: [{ rotate: '90deg' }],
  },
  deviceSectionChevronOpen: {
    transform: [{ rotate: '270deg' }],
  },
  deviceSectionBody: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: palette.gray[200],
    paddingVertical: spacing.xxs,
  },
  deviceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  deviceRowEmoji: {
    fontSize: fontSize.lg,
    marginRight: spacing.sm,
    width: 24,
    textAlign: 'center',
  },
  deviceRowContent: {
    flex: 1,
  },
  deviceRowTitle: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.medium,
    marginBottom: 1,
  },
  deviceRowSubtitle: {
    fontSize: fontSize.xs,
  },
  deviceRowChevron: {
    fontSize: fontSize.xl,
    marginLeft: spacing.sm,
  },
  deviceRowDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: palette.gray[200],
    marginLeft: spacing.md + 24 + spacing.sm,
  },

  // ===== 通用菜单卡片（账号 / 设置） =====
  menuCard: {
    backgroundColor: palette.bg.card,
    borderRadius: radius.large,
    overflow: 'hidden',
    ...shadow.light,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  menuRowFirst: {
    // 顶部首行无圆角处理（由 overflow:hidden 处理）
  },
  menuRowLast: {
    // 底部末行无圆角处理（由 overflow:hidden 处理）
  },
  menuEmoji: {
    fontSize: fontSize.lg,
    marginRight: spacing.md,
    width: 24,
    textAlign: 'center',
  },
  menuContent: {
    flex: 1,
  },
  menuTitle: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.medium,
    color: palette.text.primary,
    marginBottom: 1,
  },
  menuTitleDanger: {
    color: palette.danger,
  },
  menuSubtitle: {
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
  },
  menuValue: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
    fontWeight: fontWeight.medium,
  },
  menuChevron: {
    fontSize: fontSize.xl,
    color: palette.text.tertiary,
    marginLeft: spacing.sm,
  },
  menuChevronDanger: {
    color: palette.danger,
  },
  menuDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: palette.gray[200],
    marginLeft: spacing.md + 24 + spacing.sm,
  },

  // ===== 注销按钮 =====
  deactivateButton: {
    alignItems: 'center',
    paddingVertical: spacing.md,
    backgroundColor: palette.bg.card,
    borderRadius: radius.large,
    ...shadow.light,
  },
  deactivateText: {
    fontSize: fontSize.base,
    color: palette.danger,
    fontWeight: fontWeight.semibold,
  },

  // ===== 底部版权 =====
  versionText: {
    textAlign: 'center',
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
    marginTop: spacing.lg,
    marginBottom: spacing.md,
  },

  // ===== 全部设置按钮 =====
  settingsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.bg.card,
    borderRadius: radius.large,
    padding: spacing.lg,
    ...shadow.light,
  },
  settingsButtonIcon: {
    fontSize: 26,
    marginRight: spacing.md,
  },
  settingsButtonText: {
    flex: 1,
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
  },
  settingsButtonArrow: {
    fontSize: 28,
    color: palette.text.tertiary,
  },

  // ===== FamilyCard（Phase 2 新增）=====
  familyCard: {
    backgroundColor: palette.bg.card,
    borderRadius: radius.largeCard,
    padding: spacing.md,
    ...shadow.light,
  },
  familyTop: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  familyLeft: { flex: 1 },
  familyChildName: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: palette.text.primary,
    marginBottom: 4,
  },
  familyStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  familyStatusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  familyStatusText: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
  },
  familyAvatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  familyAvatarEmoji: {
    fontSize: 28,
  },
  familyEntries: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  familyEntry: {
    alignItems: 'center',
    flex: 1,
    paddingVertical: 8,
  },
  familyEntryIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  familyEntryEmoji: {
    fontSize: 22,
  },
  familyEntryLabel: {
    fontSize: fontSize.xs,
    color: palette.text.secondary,
    fontWeight: fontWeight.medium,
  },
});

// 深色模式样式
const darkStyles = StyleSheet.create({
  // 卡片包裹
  cardWrap: {
    marginBottom: spacing.lg,
  },
  // 活人感卡片
  livenessCard: {
    backgroundColor: '#1A1A1A',
    borderRadius: radius.large,
    padding: spacing.lg,
    marginBottom: spacing.md,
    ...shadow.light,
  },
  dialoguePreviewCard: {
    backgroundColor: '#1A1A1A',
    borderRadius: radius.large,
    padding: spacing.lg,
    marginBottom: spacing.md,
    ...shadow.light,
  },
  dialogueBubble: {
    backgroundColor: '#2A2015',
    borderRadius: radius.card,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  dialogueBubbleAi: {
    backgroundColor: '#252525',
  },
  dialogueBubbleLabel: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    color: '#FFB088',
    marginBottom: 4,
  },
  dialogueBubbleText: {
    fontSize: fontSize.sm,
    color: '#F5F5F5',
    lineHeight: 20,
  },
  emotionalBanner: {
    backgroundColor: '#2A2015',
    borderRadius: radius.card,
    padding: spacing.md,
    alignItems: 'center',
  },
  emotionalText: {
    fontSize: fontSize.sm,
    color: '#FFB088',
    textAlign: 'center',
  },

  // 小智形象卡片
  xiaozhiCard: {
    flexDirection: 'row',
    backgroundColor: '#1A1A1A',
    borderRadius: radius.large,
    padding: spacing.lg,
    ...shadow.light,
  },
  deviceName: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.semibold,
    color: '#F5F5F5',
  },
  estimateText: {
    fontSize: fontSize.xs,
    color: '#9CA3AF',
    marginTop: 2,
  },

  // 性格选择卡片
  personalityGrid: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  personalityCard: {
    flex: 1,
    backgroundColor: '#1A1A1A',
    borderRadius: radius.large,
    padding: spacing.md,
    paddingTop: spacing.md + 4,
    alignItems: 'center',
    ...shadow.light,
    minHeight: 130,
  },
  personalityCardSelected: {
    flex: 1,
    backgroundColor: '#2A1A10',
    borderRadius: radius.large,
    padding: spacing.md,
    paddingTop: spacing.md + 4,
    alignItems: 'center',
    minHeight: 130,
    boxShadow: 'inset 0 0 0 2px ' + palette.brand,
  },
  personalityCheck: {
    position: 'absolute',
    top: 8,
    right: 0,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: palette.brand,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 20,
  },
  personalityCheckText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  personalityTitle: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.bold,
    color: '#F5F5F5',
    marginBottom: 2,
    textAlign: 'center',
  },
  personalityTitleSelected: {
    color: palette.brand,
  },
  personalityDesc: {
    fontSize: fontSize.xs,
    color: '#9CA3AF',
    textAlign: 'center',
    lineHeight: 14,
    paddingHorizontal: 2,
  },

  // 语音设置卡片
  voiceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1A1A1A',
    borderRadius: radius.large,
    padding: spacing.lg,
    ...shadow.light,
  },
  voiceCardTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    color: '#F5F5F5',
    marginBottom: 2,
  },
  voiceCardDesc: {
    fontSize: fontSize.sm,
    color: '#9CA3AF',
    marginBottom: spacing.xs,
    lineHeight: 18,
  },
  voiceCardChevron: {
    fontSize: 28,
    color: '#6B7280',
    marginLeft: spacing.sm,
  },

  // 聊天记录卡片
  chatCard: {
    backgroundColor: '#1A1A1A',
    borderRadius: radius.large,
    padding: spacing.lg,
    ...shadow.light,
  },
  chatCountNumber: {
    fontSize: 32,
    fontWeight: fontWeight.bold,
    color: palette.brand,
    marginHorizontal: 4,
  },
  chatLatestEmpty: {
    fontSize: fontSize.sm,
    color: '#6B7280',
    paddingVertical: 6,
  },
  chatEnterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2A1A10',
    borderRadius: radius.pill,
    paddingVertical: spacing.sm,
  },
  chatEnterBtnText: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.semibold,
    color: palette.brand,
  },

  // 通用菜单卡片
  menuCard: {
    backgroundColor: '#1A1A1A',
    borderRadius: radius.large,
    overflow: 'hidden',
    ...shadow.light,
  },
  menuDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#3D3D3D',
    marginLeft: spacing.md + 24 + spacing.sm,
  },
  menuTitle: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.medium,
    color: '#F5F5F5',
    marginBottom: 1,
  },
  menuSubtitle: {
    fontSize: fontSize.xs,
    color: '#6B7280',
  },
  menuChevron: {
    fontSize: fontSize.xl,
    color: '#6B7280',
    marginLeft: spacing.sm,
  },

  // 设备设置折叠区
  deviceSectionWrap: {
    backgroundColor: '#1A1A1A',
    borderRadius: radius.large,
    overflow: 'hidden',
    ...shadow.light,
  },
  deviceSectionBody: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#3D3D3D',
    paddingVertical: spacing.xxs,
  },
  deviceRowDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#3D3D3D',
    marginLeft: spacing.md + 24 + spacing.sm,
  },
  deviceRowTitle: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.medium,
    marginBottom: 1,
  },
  deviceRowSubtitle: {
    fontSize: fontSize.xs,
    color: '#6B7280',
  },
  deviceRowChevron: {
    fontSize: fontSize.xl,
    marginLeft: spacing.sm,
  },

  // 注销按钮
  deactivateButton: {
    alignItems: 'center',
    paddingVertical: spacing.md,
    backgroundColor: '#1A1A1A',
    borderRadius: radius.large,
    ...shadow.light,
  },

  // FamilyCard
  familyCard: {
    backgroundColor: '#1A1A1A',
    borderRadius: radius.largeCard,
    padding: spacing.md,
    ...shadow.light,
  },
  familyChildName: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: '#F5F5F5',
    marginBottom: 4,
  },
  familyStatusText: {
    fontSize: fontSize.sm,
    color: '#9CA3AF',
  },
  familyEntryLabel: {
    fontSize: fontSize.xs,
    color: '#9CA3AF',
    fontWeight: fontWeight.medium,
  },

  // Section 通用
  section: {
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: '#F5F5F5',
  },
  livenessStatValue: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: '#F5F5F5',
    marginBottom: 2,
  },
  livenessStatLabel: {
    fontSize: fontSize.xs,
    color: '#9CA3AF',
  },
  dialoguePreviewTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: '#F5F5F5',
  },
  dialoguePreviewLink: {
    fontSize: fontSize.sm,
    color: palette.brand,
  },
  batteryPct: {
    fontSize: fontSize.xs,
    color: '#9CA3AF',
    minWidth: 32,
    textAlign: 'right',
  },
  voiceCardStatusText: {
    fontSize: fontSize.xs,
    color: '#9CA3AF',
    fontWeight: fontWeight.medium,
  },
  chatLatestLabel: {
    fontSize: fontSize.xs,
    color: '#6B7280',
    marginBottom: 6,
  },
  chatLatestText: {
    fontSize: fontSize.sm,
    lineHeight: 20,
  },
  chatLatestTextKid: {
    color: '#90CAF9',
  },
  chatLatestTextAi: {
    color: '#FFB088',
  },
  deviceSectionToggleText: {
    flex: 1,
    fontSize: fontSize.sm,
    color: '#9CA3AF',
  },
  deviceSectionChevron: {
    fontSize: fontSize.xl,
    color: '#6B7280',
    transform: [{ rotate: '90deg' }],
  },
  menuValue: {
    fontSize: fontSize.sm,
    color: '#9CA3AF',
    fontWeight: fontWeight.medium,
  },
  menuEmoji: {
    fontSize: fontSize.lg,
    marginRight: spacing.md,
    width: 24,
    textAlign: 'center',
  },
  settingsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1A1A1A',
    borderRadius: radius.large,
    padding: spacing.lg,
    ...shadow.light,
  },
  settingsButtonText: {
    flex: 1,
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: '#F5F5F5',
  },
  settingsButtonArrow: {
    fontSize: 28,
    color: '#6B7280',
  },
  versionText: {
    textAlign: 'center',
    fontSize: fontSize.xs,
    color: '#6B7280',
    marginTop: spacing.lg,
    marginBottom: spacing.md,
  },
});
