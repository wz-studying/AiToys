
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { devLog } from '@/utils/devLog';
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
import { useTheme } from '@/hooks/useTheme';
import { Card } from '@/components/common';
import { useSettingStore } from '@/store/useSettingStore';
import { boxShadowOf } from '@/styles/shadow';
import { radius, spacing } from '@/styles/designTokens';
import { getSemanticColors } from '@/styles/semanticTokens';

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

function formatDuration(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function VoiceImitationScreen() {
  const router = useRouter();
  const { isDark } = useTheme();
  const c = getSemanticColors(isDark);
  const styles = useMemo(() => makeVoiceStyles(isDark), [isDark]);
  const voiceEnabled = useSettingStore(state => state.voiceEnabled);
  const voiceRecorded = useSettingStore(state => state.voiceRecorded);
  const setVoiceEnabled = useSettingStore(state => state.setVoiceEnabled);
  const setVoiceRecorded = useSettingStore(state => state.setVoiceRecorded);

  const handleBack = useCallback(() => {
    if (router.canGoBack?.()) router.back();
    else router.replace('/(tabs)/profile');
  }, [router]);

  const [phase, setPhase] = useState<RecordingPhase>(
    voiceRecorded ? 'uploaded' : 'idle'
  );
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);

  const [liveBars, setLiveBars] = useState<number[]>(
    Array(BAR_COUNT_RECORD).fill(DEFAULT_BAR_HEIGHT)
  );

  const [recordedBars, setRecordedBars] = useState<number[]>([]);

  const pulseAnim = useRef(new Animated.Value(1)).current;
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const waveTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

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

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (waveTimerRef.current) clearInterval(waveTimerRef.current);
    };
  }, []);

  const requestPermission = useCallback(async (): Promise<boolean> => {
    return new Promise(resolve => {
      setTimeout(() => {
        const granted = true;
        setHasPermission(granted);
        resolve(granted);
      }, 300);
    });
  }, []);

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

    timerRef.current = setInterval(() => {
      setRecordingSeconds(s => s + 1);
    }, 1000);

    waveTimerRef.current = setInterval(() => {
      setLiveBars(prev => {
        const next = [...prev.slice(1)];
        const amplitude = 12 + Math.random() * 28;
        next.push(amplitude);
        return next;
      });
    }, 100);
  }, [hasPermission, requestPermission]);

  const handleStopRecording = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (waveTimerRef.current) {
      clearInterval(waveTimerRef.current);
      waveTimerRef.current = null;
    }

    setRecordedBars([...liveBars]);
    setPhase('recorded');
    devLog('录音结束，时长：', recordingSeconds, '秒');
  }, [liveBars, recordingSeconds]);

  const handleReRecord = useCallback(() => {
    Alert.alert('重新录制', '当前录音将被删除，确定吗？', [
      { text: '取消', style: 'cancel' },
      {
        text: '确定',
        onPress: () => {
          setRecordedBars([]);
          setRecordingSeconds(0);
          setPhase('idle');
          devLog('删除录音');
        },
      },
    ]);
  }, []);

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
          devLog('已删除录音');
        },
      },
    ]);
  }, [setVoiceRecorded, setVoiceEnabled]);

  const handlePlayRecording = useCallback(() => {
    devLog('播放录音');
    Alert.alert('试听中', `正在播放录音，时长 ${recordingSeconds} 秒`);
  }, [recordingSeconds]);

  const handleUpload = useCallback(() => {
    setPhase('uploading');
    devLog('开始上传录音');

    setTimeout(() => {
      const success = Math.random() > 0.1;
      if (success) {
        setPhase('uploaded');
        setVoiceRecorded(true);
        devLog('上传成功，小智开始学习');
      } else {
        setPhase('failed');
        devLog('上传失败');
      }
    }, 2000);
  }, [setVoiceRecorded]);

  const handleToggleEnabled = useCallback((value: boolean) => {
    if (value && phase !== 'uploaded') {
      Alert.alert('暂未启用', '请先上传录音，等待小智学习完成。');
      return;
    }
    setVoiceEnabled(value);
    devLog(value ? '已启用语音模仿' : '已关闭语音模仿');
  }, [phase, setVoiceEnabled]);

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
                ? c.brand
                : c.success,
            },
          ]}
        />
      ))}
    </View>
  );

  const showRecordButton = phase === 'idle' || phase === 'recording';

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          activeOpacity={0.7}
          onPress={handleBack}
          hitSlop={{ top: 8, left: 8, right: 8, bottom: 8 }}
        >
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>语音模仿设置</Text>
        <View style={styles.headerRight} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Card style={styles.introCard}>
          <Text style={styles.introIcon}>🎤</Text>
          <Text style={styles.introTitle}>让小智用你的声音说话</Text>
          <Text style={styles.introDesc}>
            录一段语音，小智会用你的声音和孩子聊天
          </Text>
        </Card>

        <View style={styles.statusBar}>
          <Text style={styles.statusIcon}>{statusMessage.icon}</Text>
          <Text style={styles.statusText}>{statusMessage.text}</Text>
        </View>

        <Card style={styles.recordCard}>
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

          <Text style={styles.durationText}>
            {formatDuration(recordingSeconds)}
          </Text>

          {showRecordButton && (
            <View style={styles.recordButtonWrap}>
              {phase === 'recording' && (
                <Animated.View
                  style={[
                    styles.pulseRing,
                    { transform: [{ scale: pulseAnim }] },
                  ]}
                />
              )}
              <TouchableOpacity
                style={[
                  styles.recordButton,
                  phase === 'recording' && (styles.recordButtonActive),
                ]}
                onPress={phase === 'recording' ? handleStopRecording : handleStartRecording}
                activeOpacity={0.8}
              >
                <Text style={styles.recordButtonIcon}>
                  {phase === 'recording' ? '⏹' : '🎤'}
                </Text>
              </TouchableOpacity>
              <Text style={styles.recordHint}>
                {phase === 'recording' ? '点击停止' : '点击开始录音'}
              </Text>
            </View>
          )}

          {phase === 'recorded' && (
            <View style={styles.manageActions}>
              <TouchableOpacity
                style={[styles.manageBtn, styles.manageBtnPrimary]}
                onPress={handlePlayRecording}
                activeOpacity={0.7}
              >
                <Text style={styles.manageBtnIcon}>▶</Text>
                <Text style={styles.manageBtnTextPrimary}>试听</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.manageBtn, styles.manageBtnSecondary]}
                onPress={handleReRecord}
                activeOpacity={0.7}
              >
                <Text style={styles.manageBtnIcon}>🔄</Text>
                <Text style={styles.manageBtnText}>重录</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.manageBtn, styles.manageBtnSecondary]}
                onPress={handleDeleteRecording}
                activeOpacity={0.7}
              >
                <Text style={styles.manageBtnIcon}>🗑️</Text>
                <Text style={styles.manageBtnText}>删除</Text>
              </TouchableOpacity>
            </View>
          )}

          {phase === 'recorded' && (
            <TouchableOpacity
              style={styles.uploadButton}
              onPress={handleUpload}
              activeOpacity={0.8}
            >
              <Text style={styles.uploadButtonIcon}>💾</Text>
              <Text style={styles.uploadButtonText}>上传让小智学习</Text>
            </TouchableOpacity>
          )}

          {phase === 'failed' && (
            <TouchableOpacity
              style={styles.uploadButton}
              onPress={handleUpload}
              activeOpacity={0.8}
            >
              <Text style={styles.uploadButtonIcon}>🔄</Text>
              <Text style={styles.uploadButtonText}>重新上传</Text>
            </TouchableOpacity>
          )}

          {phase === 'uploading' && (
            <View style={styles.uploadingBox}>
              <Text style={styles.uploadingIcon}>⏳</Text>
              <Text style={styles.uploadingText}>上传中...</Text>
            </View>
          )}
        </Card>

        <Card style={styles.switchCard}>
          <View style={styles.switchRow}>
            <View style={styles.switchLeft}>
              <Text style={styles.switchIcon}>🔊</Text>
              <View>
                <Text style={styles.switchTitle}>启用语音模仿</Text>
                <Text style={styles.switchDesc}>
                  开启后小智会用你的声音和孩子聊天
                </Text>
              </View>
            </View>
            <Switch
              value={voiceEnabled}
              onValueChange={handleToggleEnabled}
              trackColor={{ false: c.border, true: c.brandTint }}
              thumbColor={voiceEnabled ? c.brand : c.textInverse}
            />
          </View>
        </Card>

        <Card style={styles.tipCard}>
          <Text style={styles.tipTitle}>💡 录音小贴士</Text>
          <Text style={styles.tipItem}>• 选择安静的环境，录音时长建议 30-60 秒</Text>
          <Text style={styles.tipItem}>• 用平时和孩子说话的语调自然朗读</Text>
          <Text style={styles.tipItem}>• 可以读一段故事或和孩子常说的几句话</Text>
        </Card>

        <View style={styles.bottomSpace} />
      </ScrollView>
    </SafeAreaView>
  );
}

function makeVoiceStyles(isDark: boolean) {
  const c = getSemanticColors(isDark);

  return StyleSheet.create({
  container: { flex: 1, backgroundColor: c.page },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: spacing.md, paddingVertical: spacing.sm,
    backgroundColor: c.card, borderBottomWidth: 1, borderBottomColor: c.border,
  },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  backIcon: { fontSize: 24, color: c.textPrimary },
  headerTitle: { fontSize: 17, fontWeight: '600', color: c.textPrimary },
  headerRight: { width: 40 },
  scrollView: { flex: 1 },
  scrollContent: { padding: spacing.md },
  introCard: { alignItems: 'center', paddingVertical: spacing.lg },
  introIcon: { fontSize: 40, marginBottom: spacing.sm },
  introTitle: { fontSize: 17, fontWeight: '600', color: c.textPrimary, marginBottom: 4 },
  introDesc: { fontSize: 13, color: c.textSecondary, textAlign: 'center' },
  statusBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: spacing.sm, marginVertical: spacing.md },
  statusIcon: { fontSize: 16, marginRight: 6 },
  statusText: { fontSize: 13, color: c.textSecondary },
  recordCard: { alignItems: 'center', paddingVertical: spacing.lg },
  waveformContainer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', height: 60, width: '100%', marginBottom: spacing.md },
  waveformPlaceholder: { width: '100%', opacity: 0.3 },
  waveformActive: { width: '100%' },
  waveBar: { width: 4, marginHorizontal: 1.5, borderRadius: 2 },
  durationText: { fontSize: 36, fontWeight: '300', color: c.textPrimary, marginVertical: spacing.lg, fontVariant: ['tabular-nums'] },
  recordButtonWrap: { alignItems: 'center', justifyContent: 'center', width: 120, height: 120 },
  pulseRing: { position: 'absolute', width: 100, height: 100, borderRadius: 50, backgroundColor: c.danger, opacity: 0.3 },
  recordButton: {
    width: 80, height: 80, borderRadius: 40, backgroundColor: c.brand,
    alignItems: 'center', justifyContent: 'center',
    ...Platform.select({
      ios: { boxShadow: boxShadowOf({ y: 4, blur: 8, color: c.brand, opacity: 0.3 }) },
      android: { elevation: 6 },
    }),
  },
  recordButtonActive: { backgroundColor: c.danger },
  recordButtonIcon: { fontSize: 32, color: c.textInverse },
  recordHint: { fontSize: 12, color: c.textSecondary, marginTop: spacing.md },
  manageActions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md, width: '100%' },
  manageBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: spacing.sm, borderRadius: radius.button, gap: 4 },
  manageBtnPrimary: { backgroundColor: c.brand },
  manageBtnSecondary: { backgroundColor: c.page, borderWidth: 1, borderColor: c.border },
  manageBtnIcon: { fontSize: 14 },
  manageBtnText: { fontSize: 13, color: c.textPrimary },
  manageBtnTextPrimary: { fontSize: 13, color: c.textInverse, fontWeight: '600' },
  uploadButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: c.brand, paddingVertical: spacing.md, borderRadius: radius.button, marginTop: spacing.md, width: '100%', gap: spacing.sm },
  uploadButtonIcon: { fontSize: 18, color: c.textInverse },
  uploadButtonText: { fontSize: 15, color: c.textInverse, fontWeight: '600' },
  uploadingBox: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: spacing.md, gap: spacing.sm, marginTop: spacing.md },
  uploadingIcon: { fontSize: 18 },
  uploadingText: { fontSize: 14, color: c.textSecondary },
  switchCard: { marginTop: spacing.md },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  switchLeft: { flexDirection: 'row', alignItems: 'center', flex: 1, gap: spacing.sm },
  switchIcon: { fontSize: 24 },
  switchTitle: { fontSize: 15, fontWeight: '600', color: c.textPrimary },
  switchDesc: { fontSize: 12, color: c.textSecondary, marginTop: 2 },
  tipCard: { marginTop: spacing.md, backgroundColor: c.chipBg },
  tipTitle: { fontSize: 14, fontWeight: '600', color: c.textPrimary, marginBottom: spacing.sm },
  tipItem: { fontSize: 13, color: c.textSecondary, lineHeight: 22 },
  bottomSpace: { height: 40 },
  });
}
