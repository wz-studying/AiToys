import React, { useCallback, useMemo } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSettingStore } from '@/store/useSettingStore';
import { useSemanticColors } from '@/styles/useThemedStyles';
import { useProfileStyles } from '../styles';

/** 家长语音设置跳转卡片，状态取录音/启用标记 */
export function VoiceSection() {
  const router = useRouter();
  const styles = useProfileStyles();
  const c = useSemanticColors();
  const { voiceRecorded, voiceEnabled } = useSettingStore();

  const status = useMemo(() => {
    if (voiceEnabled && voiceRecorded) return { text: '已启用', color: c.success };
    if (voiceRecorded) return { text: '小智学习中...', color: c.warning };
    return { text: '未录制', color: c.textTertiary };
  }, [voiceRecorded, voiceEnabled, c]);

  const handlePress = useCallback(() => router.push('/voice/setup'), [router]);

  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>🎤 让小智用你的声音说话</Text>
      </View>

      <TouchableOpacity activeOpacity={0.85} style={styles.voiceCard} onPress={handlePress}>
        <View style={styles.voiceCardLeft}>
          <Text style={styles.voiceEmoji}>🎙️</Text>
        </View>
        <View style={styles.voiceCardRight}>
          <Text style={styles.voiceCardTitle}>录一段语音</Text>
          <Text style={styles.voiceCardDesc}>小智会用你的声音和孩子聊天</Text>
          <View style={styles.voiceCardStatusRow}>
            <View style={[styles.voiceCardStatusDot, { backgroundColor: status.color }]} />
            <Text style={styles.voiceCardStatusText}>{status.text}</Text>
          </View>
        </View>
        <Text style={styles.voiceCardChevron}>›</Text>
      </TouchableOpacity>
    </View>
  );
}
