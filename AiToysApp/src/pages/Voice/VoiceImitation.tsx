/**
 * 语音模仿设置页
 *
 * 家长录制自己的声音，让小智用家长的音色和孩子聊天。
 *
 * 流程：未录制 → 录音中（带波形） → 已录制（可试听/重录/删除） → 上传中 → 已启用
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Animated,
  Switch,
  Easing,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTheme } from '@/hooks/use-theme';
import { Card } from '@/components/common/Card';
import { useSettingStore } from '@/store/useSettingStore';

// 录音状态
type RecordingPhase =
  | 'idle'        // 未录制
  | 'recording'   // 录音中
  | 'recorded'    // 已录制（未上传）
  | 'uploading'   // 上传中（学习中）
  | 'uploaded'    // 已启用
  | 'failed';     // 上传失败

const MAX_BARS = 32;          // 波形条数
const BAR_COUNT_RECORD = 32;  // 录音时实时波形条数
const DEFAULT_BAR_HEIGHT = 4; // 波形默认高度

// 模块级 theme 兜底（避免 module-level styles 块读取局部变量抛出 ReferenceError，
// 导致 Metro 评估失败、expo-router loadRoute 返回 undefined）
// 字段命名对齐 styles 中实际使用的路径：theme.colors.* / theme.spacing.* / theme.borderRadius.*
const theme = {
  colors: {
    background: '#FFFFFF',
    cardBg: '#FFFFFF',
    text: '#1A1A1A',
    textSecondary: '#666666',
    border: '#E5E7EB',
    primary: '#2563EB',
    danger: '#DC2626',
    highlight: '#FEF3C7',
  },
  spacing: { sm: 8, md: 16, lg: 24 },
  borderRadius: { medium: 10 },
};

function formatDuration(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function VoiceImitationScreen() {
  const router = useRouter();
  const theme = useTheme();
  const isDark = theme.background === '#121212' || theme.background === '#000000';
  const voiceEnabled = useSettingStore(state => state.voiceEnabled);
  const voiceRecorded = useSettingStore(state => state.voiceRecorded);
  const setVoiceEnabled = useSettingStore(state => state.setVoiceEnabled);
  const setVoiceRecorded = useSettingStore(state => state.setVoiceRecorded);

  // 返回上一页
  const handleBack = useCallback(() => {
    if (router.canGoBack?.()) router.back();
    else router.replace('/(tabs)/profile' as any);
  }, [router]);

  const [phase, setPhase] = useState<RecordingPhase>(
    voiceRecorded ? 'uploaded' : 'idle'
  );
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);

  // 录音中的实时波形
  const [liveBars, setLiveBars] = useState<number[]>(
    Array(BAR_COUNT_RECORD).fill(DEFAULT_BAR_HEIGHT)
  );

  // 已录制后的静态波形（录制时采样）
  const [recordedBars, setRecordedBars] = useState<number[]>([]);

  // 录音按钮脉冲动画
  const pulseAnim = useRef(new Animated.Value(1)).current;
  // 录音计时器
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  // 波形采样定时器
  const waveTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // 录音时启动脉冲动画
  useEffect(() => {
    if (phase !== 'recording') {
      pulseAnim.stopAnimation();
      pulseAnim.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.2,
          duration: 600,
          useNativeDriver: Platform.OS !== 'web',
          easing: Easing.inOut(Easing.ease),
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 600,
          useNativeDriver: Platform.OS !== 'web',
          easing: Easing.inOut(Easing.ease),
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [phase, pulseAnim]);

  // 组件卸载时清理定时器
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (waveTimerRef.current) clearInterval(waveTimerRef.current);
    };
  }, []);

  // 请求麦克风权限
  const requestPermission = useCallback(async (): Promise<boolean> => {
    // 模拟权限请求
    return new Promise(resolve => {
      setTimeout(() => {
        // 模拟：90% 概率同意
        const granted = true;
        setHasPermission(granted);
        resolve(granted);
      }, 300);
    });
  }, []);

  // 开始录音
  const handleStartRecording = useCallback(async () => {
    if (hasPermission === false) {
      Alert.alert(
        '麦克风权限被拒绝',
        '请在系统设置中允许应用使用麦克风权限。',
        [{ text: '知道了' }]
      );
      return;
    }

    if (hasPermission === null) {
      const granted = await requestPermission();
      if (!granted) {
        Alert.alert('需要麦克风权限', '请允许使用麦克风以录制声音。');
        return;
      }
    }

    setPhase('recording');
    setRecordingSeconds(0);
    setLiveBars(Array(BAR_COUNT_RECORD).fill(DEFAULT_BAR_HEIGHT));
    setRecordedBars([]);

    // 录音计时
    timerRef.current = setInterval(() => {
      setRecordingSeconds(s => s + 1);
    }, 1000);

    // 波形采样（每 100ms 更新一次）
    waveTimerRef.current = setInterval(() => {
      setLiveBars(prev => {
        const next = [...prev.slice(1)];
        // 模拟随机振幅
        const amplitude = 12 + Math.random() * 28;
        next.push(amplitude);
        return next;
      });
    }, 100);
  }, [hasPermission, requestPermission]);

  // 停止录音
  const handleStopRecording = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (waveTimerRef.current) {
      clearInterval(waveTimerRef.current);
      waveTimerRef.current = null;
    }

    // 采样录音波形（取当前波形的快照）
    setRecordedBars([...liveBars]);
    setPhase('recorded');
    console.log('录音结束，时长：', recordingSeconds, '秒');
  }, [liveBars, recordingSeconds]);

  // 重新录制
  const handleReRecord = useCallback(() => {
    Alert.alert('重新录制', '当前录音将被删除，确定吗？', [
      { text: '取消', style: 'cancel' },
      {
        text: '确定',
        onPress: () => {
          setRecordedBars([]);
          setRecordingSeconds(0);
          setPhase('idle');
          console.log('删除录音');
        },
      },
    ]);
  }, []);

  // 删除录音
  const handleDeleteRecording = useCallback(() => {
    Alert.alert('删除录音', '确定删除已录制的语音吗？', [
      { text: '取消', style: 'cancel' },
      {
        text: '删除',
        style: 'destructive',
        onPress: () => {
          setRecordedBars([]);
          setRecordingSeconds(0);
          setPhase('idle');
          setVoiceRecorded(false);
          setVoiceEnabled(false);
          console.log('已删除录音');
        },
      },
    ]);
  }, [setVoiceRecorded, setVoiceEnabled]);

  // 试听录音
  const handlePlayRecording = useCallback(() => {
    console.log('播放录音');
    Alert.alert('试听中', `正在播放录音，时长 ${recordingSeconds} 秒`);
  }, [recordingSeconds]);

  // 上传录音
  const handleUpload = useCallback(() => {
    setPhase('uploading');
    console.log('开始上传录音');

    // 模拟上传过程
    setTimeout(() => {
      // 90% 成功
      const success = Math.random() > 0.1;
      if (success) {
        setPhase('uploaded');
        setVoiceRecorded(true);
        console.log('上传成功，小智开始学习');
      } else {
        setPhase('failed');
        console.log('上传失败');
      }
    }, 2000);
  }, [setVoiceRecorded]);

  // 切换启用开关
  const handleToggleEnabled = useCallback((value: boolean) => {
    if (value && phase !== 'uploaded') {
      Alert.alert('暂未启用', '请先上传录音，等待小智学习完成。');
      return;
    }
    setVoiceEnabled(value);
    console.log(value ? '已启用语音模仿' : '已关闭语音模仿');
  }, [phase, setVoiceEnabled]);

  // 状态提示文案
  const statusMessage = useMemo(() => {
    switch (phase) {
      case 'idle':
        return { icon: '🎤', text: '还没有录制声音，试试吧！' };
      case 'recording':
        return { icon: '🔴', text: '正在录音中...' };
      case 'recorded':
        return { icon: '✅', text: '录音完成，可以上传让小智学习' };
      case 'uploading':
        return { icon: '🔄', text: '小智正在学习你的声音，需要约5分钟...' };
      case 'uploaded':
        return { icon: '✅', text: '小智已经学会你的声音了！' };
      case 'failed':
        return { icon: '⚠️', text: '上传失败，请重试' };
    }
  }, [phase]);

  // 渲染波形条
  const renderWaveform = (bars: number[]) => (
    <View style={styles.waveformContainer}>
      {bars.map((height, index) => (
        <View
          key={index}
          style={[
            styles.waveBar,
            {
              height: Math.max(4, height),
              backgroundColor: phase === 'recording'
                ? theme?.primary ?? '#2563eb'
                : theme?.success ?? '#22c55e',
            },
          ]}
        />
      ))}
    </View>
  );

  // 是否显示录音按钮
  const showRecordButton = phase === 'idle' || phase === 'recording';

  return (
    <SafeAreaView style={isDark ? darkStyles.container : styles.container} edges={['top']}>
      {/* 顶部导航 */}
      <View style={isDark ? darkStyles.header : styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          activeOpacity={0.7}
          onPress={handleBack}
          hitSlop={{ top: 8, left: 8, right: 8, bottom: 8 }}
        >
          <Text style={isDark ? darkStyles.backIcon : styles.backIcon}>←</Text>
        </TouchableOpacity>
        <Text style={isDark ? darkStyles.headerTitle : styles.headerTitle}>语音模仿设置</Text>
        <View style={styles.headerRight} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* 说明卡片 */}
        <Card style={isDark ? darkStyles.introCard : styles.introCard}>
          <Text style={styles.introIcon}>🎤</Text>
          <Text style={isDark ? darkStyles.introTitle : styles.introTitle}>让小智用你的声音说话</Text>
          <Text style={isDark ? darkStyles.introDesc : styles.introDesc}>
            录一段语音，小智会用你的声音和孩子聊天
          </Text>
        </Card>

        {/* 状态提示 */}
        <View style={isDark ? darkStyles.statusBar : styles.statusBar}>
          <Text style={styles.statusIcon}>{statusMessage.icon}</Text>
          <Text style={isDark ? darkStyles.statusText : styles.statusText}>{statusMessage.text}</Text>
        </View>

        {/* 录音区 */}
        <Card style={isDark ? darkStyles.recordCard : styles.recordCard}>
          {/* 波形可视化 */}
          {phase === 'idle' && (
            <View style={styles.waveformPlaceholder}>
              {renderWaveform(Array(MAX_BARS).fill(DEFAULT_BAR_HEIGHT))}
            </View>
          )}

          {phase === 'recording' && (
            <View style={styles.waveformActive}>
              {renderWaveform(liveBars)}
            </View>
          )}

          {(phase === 'recorded' || phase === 'uploading' ||
            phase === 'uploaded' || phase === 'failed') && recordedBars.length > 0 && (
            <View style={styles.waveformActive}>
              {renderWaveform(recordedBars)}
            </View>
          )}

          {/* 录音时长 */}
          <Text style={isDark ? darkStyles.durationText : styles.durationText}>
            {formatDuration(recordingSeconds)}
          </Text>

          {/* 录音按钮 */}
          {showRecordButton && (
            <View style={styles.recordButtonWrap}>
              {phase === 'recording' && (
                <Animated.View
                  style={[
                    isDark ? darkStyles.pulseRing : styles.pulseRing,
                    { transform: [{ scale: pulseAnim }] },
                  ]}
                />
              )}
              <TouchableOpacity
                style={[
                  isDark ? darkStyles.recordButton : styles.recordButton,
                  phase === 'recording' && (isDark ? darkStyles.recordButtonActive : styles.recordButtonActive),
                ]}
                onPress={phase === 'recording' ? handleStopRecording : handleStartRecording}
                activeOpacity={0.8}
              >
                <Text style={styles.recordButtonIcon}>
                  {phase === 'recording' ? '⏹' : '🎤'}
                </Text>
              </TouchableOpacity>
              <Text style={isDark ? darkStyles.recordHint : styles.recordHint}>
                {phase === 'recording' ? '点击停止' : '点击开始录音'}
              </Text>
            </View>
          )}

          {/* 录音完成后的管理按钮 */}
          {phase === 'recorded' && (
            <View style={styles.manageActions}>
              <TouchableOpacity
                style={[styles.manageBtn, isDark ? darkStyles.manageBtnPrimary : styles.manageBtnPrimary]}
                onPress={handlePlayRecording}
                activeOpacity={0.7}
              >
                <Text style={styles.manageBtnIcon}>▶</Text>
                <Text style={styles.manageBtnTextPrimary}>试听</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.manageBtn, isDark ? darkStyles.manageBtnSecondary : styles.manageBtnSecondary]}
                onPress={handleReRecord}
                activeOpacity={0.7}
              >
                <Text style={styles.manageBtnIcon}>🔄</Text>
                <Text style={isDark ? darkStyles.manageBtnText : styles.manageBtnText}>重录</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.manageBtn, isDark ? darkStyles.manageBtnSecondary : styles.manageBtnSecondary]}
                onPress={handleDeleteRecording}
                activeOpacity={0.7}
              >
                <Text style={styles.manageBtnIcon}>🗑️</Text>
                <Text style={isDark ? darkStyles.manageBtnText : styles.manageBtnText}>删除</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* 上传按钮 */}
          {phase === 'recorded' && (
            <TouchableOpacity
              style={isDark ? darkStyles.uploadButton : styles.uploadButton}
              onPress={handleUpload}
              activeOpacity={0.8}
            >
              <Text style={styles.uploadButtonIcon}>💾</Text>
              <Text style={styles.uploadButtonText}>上传让小智学习</Text>
            </TouchableOpacity>
          )}

          {/* 上传失败重试 */}
          {phase === 'failed' && (
            <TouchableOpacity
              style={isDark ? darkStyles.uploadButton : styles.uploadButton}
              onPress={handleUpload}
              activeOpacity={0.8}
            >
              <Text style={styles.uploadButtonIcon}>🔄</Text>
              <Text style={styles.uploadButtonText}>重新上传</Text>
            </TouchableOpacity>
          )}

          {/* 上传中 */}
          {phase === 'uploading' && (
            <View style={isDark ? darkStyles.uploadingBox : styles.uploadingBox}>
              <Text style={styles.uploadingIcon}>⏳</Text>
              <Text style={isDark ? darkStyles.uploadingText : styles.uploadingText}>上传中...</Text>
            </View>
          )}
        </Card>

        {/* 启用开关 */}
        <Card style={isDark ? darkStyles.switchCard : styles.switchCard}>
          <View style={styles.switchRow}>
            <View style={styles.switchLeft}>
              <Text style={styles.switchIcon}>🔊</Text>
              <View>
                <Text style={isDark ? darkStyles.switchTitle : styles.switchTitle}>启用语音模仿</Text>
                <Text style={isDark ? darkStyles.switchDesc : styles.switchDesc}>
                  开启后小智会用你的声音和孩子聊天
                </Text>
              </View>
            </View>
            <Switch
              value={voiceEnabled}
              onValueChange={handleToggleEnabled}
              trackColor={{ false: '#E0E0E0', true: '#FFE5D0' }}
              thumbColor={voiceEnabled ? '#FF8A65' : '#FFFFFF'}
            />
          </View>
        </Card>

        {/* 录音提示 */}
        <Card style={isDark ? darkStyles.tipCard : styles.tipCard}>
          <Text style={isDark ? darkStyles.tipTitle : styles.tipTitle}>💡 录音小贴士</Text>
          <Text style={isDark ? darkStyles.tipItem : styles.tipItem}>• 选择安静的环境，录音时长建议 30-60 秒</Text>
          <Text style={isDark ? darkStyles.tipItem : styles.tipItem}>• 用平时和孩子说话的语调自然朗读</Text>
          <Text style={isDark ? darkStyles.tipItem : styles.tipItem}>• 可以读一段故事或和孩子常说的几句话</Text>
        </Card>

        {/* 底部安全距离 */}
        <View style={styles.bottomSpace} />
      </ScrollView>
    </SafeAreaView>
  );
}

// 深色模式样式
const darkStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#1E1E1E',
    borderBottomWidth: 1,
    borderBottomColor: '#333333',
  },
  backIcon: {
    fontSize: 24,
    color: '#F1F1F1',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: '#F1F1F1',
  },
  introCard: {
    alignItems: 'center',
    paddingVertical: 20,
    backgroundColor: '#1E1E1E',
  },
  introTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: '#F1F1F1',
    marginBottom: 4,
  },
  introDesc: {
    fontSize: 13,
    color: '#A1A1A1',
    textAlign: 'center',
  },
  statusBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    marginVertical: 16,
  },
  statusText: {
    fontSize: 13,
    color: '#A1A1A1',
  },
  recordCard: {
    alignItems: 'center',
    paddingVertical: 20,
    backgroundColor: '#1E1E1E',
  },
  durationText: {
    fontSize: 36,
    fontWeight: '300',
    color: '#F1F1F1',
    marginVertical: 20,
    fontVariant: ['tabular-nums'],
  },
  pulseRing: {
    position: 'absolute',
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#EF5350',
    opacity: 0.3,
  },
  recordButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  recordButtonActive: {
    backgroundColor: '#EF5350',
  },
  recordHint: {
    fontSize: 12,
    color: '#A1A1A1',
    marginTop: 12,
  },
  manageActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 12,
    width: '100%',
  },
  manageBtnPrimary: {
    backgroundColor: '#2563EB',
  },
  manageBtnSecondary: {
    backgroundColor: '#121212',
    borderWidth: 1,
    borderColor: '#333333',
  },
  manageBtnText: {
    fontSize: 13,
    color: '#F1F1F1',
  },
  uploadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2563EB',
    paddingVertical: 16,
    borderRadius: 12,
    marginTop: 12,
    width: '100%',
    gap: 8,
  },
  uploadingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 8,
    marginTop: 12,
  },
  uploadingText: {
    fontSize: 14,
    color: '#A1A1A1',
  },
  switchCard: {
    marginTop: 16,
    backgroundColor: '#1E1E1E',
  },
  switchTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#F1F1F1',
  },
  switchDesc: {
    fontSize: 12,
    color: '#A1A1A1',
    marginTop: 2,
  },
  tipCard: {
    marginTop: 16,
    backgroundColor: '#1E1E1E',
  },
  tipTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#F1F1F1',
    marginBottom: 8,
  },
  tipItem: {
    fontSize: 13,
    color: '#A1A1A1',
    lineHeight: 22,
  },
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },

  // 顶部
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
  headerRight: {
    width: 40,
  },

  // 滚动
  scrollView: { flex: 1 },
  scrollContent: {
    padding: theme.spacing.md,
  },

  // 介绍卡片
  introCard: {
    alignItems: 'center',
    paddingVertical: theme.spacing.lg,
  },
  introIcon: {
    fontSize: 40,
    marginBottom: theme.spacing.sm,
  },
  introTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: theme.colors.text,
    marginBottom: 4,
  },
  introDesc: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },

  // 状态条
  statusBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: theme.spacing.sm,
    marginVertical: theme.spacing.md,
  },
  statusIcon: {
    fontSize: 16,
    marginRight: 6,
  },
  statusText: {
    fontSize: 13,
    color: theme.colors.textSecondary,
  },

  // 录音卡片
  recordCard: {
    alignItems: 'center',
    paddingVertical: theme.spacing.lg,
  },

  // 波形
  waveformContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 60,
    width: '100%',
    marginBottom: theme.spacing.md,
  },
  waveformPlaceholder: {
    width: '100%',
    opacity: 0.3,
  },
  waveformActive: {
    width: '100%',
  },
  waveBar: {
    width: 4,
    marginHorizontal: 1.5,
    borderRadius: 2,
  },

  // 时长
  durationText: {
    fontSize: 36,
    fontWeight: '300',
    color: theme.colors.text,
    marginVertical: theme.spacing.lg,
    fontVariant: ['tabular-nums'],
  },

  // 录音按钮
  recordButtonWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 120,
    height: 120,
  },
  pulseRing: {
    position: 'absolute',
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: theme.colors.danger,
    opacity: 0.3,
  },
  recordButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: {
        shadowColor: theme.colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
      },
      android: { elevation: 6 },
    }),
  },
  recordButtonActive: {
    backgroundColor: theme.colors.danger,
  },
  recordButtonIcon: {
    fontSize: 32,
    color: '#FFFFFF',
  },
  recordHint: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.md,
  },

  // 管理按钮
  manageActions: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.md,
    width: '100%',
  },
  manageBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.medium,
    gap: 4,
  },
  manageBtnPrimary: {
    backgroundColor: theme.colors.primary,
  },
  manageBtnSecondary: {
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  manageBtnIcon: {
    fontSize: 14,
  },
  manageBtnText: {
    fontSize: 13,
    color: theme.colors.text,
  },
  manageBtnTextPrimary: {
    fontSize: 13,
    color: '#FFFFFF',
    fontWeight: '600',
  },

  // 上传按钮
  uploadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.primary,
    paddingVertical: theme.spacing.md,
    borderRadius: theme.borderRadius.medium,
    marginTop: theme.spacing.md,
    width: '100%',
    gap: theme.spacing.sm,
  },
  uploadButtonIcon: {
    fontSize: 18,
    color: '#FFFFFF',
  },
  uploadButtonText: {
    fontSize: 15,
    color: '#FFFFFF',
    fontWeight: '600',
  },

  uploadingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: theme.spacing.md,
    gap: theme.spacing.sm,
    marginTop: theme.spacing.md,
  },
  uploadingIcon: {
    fontSize: 18,
  },
  uploadingText: {
    fontSize: 14,
    color: theme.colors.textSecondary,
  },

  // 开关卡片
  switchCard: {
    marginTop: theme.spacing.md,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  switchLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: theme.spacing.sm,
  },
  switchIcon: {
    fontSize: 24,
  },
  switchTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: theme.colors.text,
  },
  switchDesc: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginTop: 2,
  },

  // 小贴士
  tipCard: {
    marginTop: theme.spacing.md,
    backgroundColor: theme.colors.highlight,
  },
  tipTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  tipItem: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    lineHeight: 22,
  },

  bottomSpace: {
    height: 40,
  },
});