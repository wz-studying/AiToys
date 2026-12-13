import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useChildStore, useDeviceStore } from '@/store';
import { useSemanticColors } from '@/styles/useThemedStyles';
import type { SemanticColors } from '@/styles/semanticTokens';import { useProfileStyles } from '../styles';
import { deviceToneColor, deviceToneLabel, deviceToneOf } from '@/features/device/status';

interface QuickEntry {
  id: string;
  emoji: string;
  label: string;
  color: string;
  onPress: () => void;
}

/** 快捷入口底色取分类浅底 */
const quickEntryColorsOf = (c: SemanticColors) => ({
  profile: c.tints.sky,
  device: c.tints.violet,
  chat: c.brandTint,
  report: c.tints.green,
});

/** 家庭卡片：孩子 + 设备状态 + 4 个快捷入口 */
export function FamilyCard() {
  const router = useRouter();
  const styles = useProfileStyles();
  const c = useSemanticColors();
  const { currentChild } = useChildStore();
  const devices = useDeviceStore((s) => s.devices);
  const currentDevice = useDeviceStore((s) => s.currentDevice);
  const getBatteryLevel = useDeviceStore((s) => s.getBatteryLevel);

  const device = currentDevice ?? devices[0] ?? null;
  const isOnline = (device as { isOnline?: number } | null)?.isOnline === 1;
  const battery = getBatteryLevel();
  const childName = currentChild?.name ?? currentChild?.childName ?? '小明';

  const tone = deviceToneOf(isOnline, battery);
  const statusColor = deviceToneColor(c, tone);

  const colors = quickEntryColorsOf(c);
  const entries: QuickEntry[] = [
    { id: 'profile', emoji: '👶', label: '儿童档案', color: colors.profile, onPress: () => router.push('/children/profile') },
    { id: 'device', emoji: '⚙️', label: '设备设置', color: colors.device, onPress: () => router.push('/deviceDetail') },
    { id: 'chat', emoji: '💬', label: '消息中心', color: colors.chat, onPress: () => router.push('/chat') },
    { id: 'report', emoji: '📊', label: '成长周报', color: colors.report, onPress: () => router.push('/reports/weekly') },
  ];

  return (
    <View style={styles.familyCard}>
      <View style={styles.familyTop}>
        <View style={styles.familyLeft}>
          <Text style={styles.familyChildName}>{childName} 的家</Text>
          <View style={styles.familyStatusRow}>
            <View style={[styles.familyStatusDot, { backgroundColor: statusColor }]} />
            <Text style={styles.familyStatusText}>
              🤖 小智 · {deviceToneLabel(tone)} {isOnline ? `· 🔋${battery}%` : ''}
            </Text>
          </View>
        </View>
        <View style={[styles.familyAvatar, { backgroundColor: statusColor + '22' }]}>
          <Text style={styles.familyAvatarEmoji}>🤖</Text>
        </View>
      </View>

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
            <Text style={styles.familyEntryLabel}>{entry.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}
