import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { spacing } from '@/styles/designTokens';
import { BatteryBanner } from '@/components/common/batteryBanner';
import { useProactiveGreetingCount } from '../hooks/useHomeData';
import { useHomeStyles } from '../styles';

interface Props {
  greeting: string;
  childName: string;
  lifeDays: number | null;
  childId: number | null;
  onLongPressAvatar: () => void;
}

export function HomeHeader({
  greeting,
  childName,
  lifeDays,
  childId,
  onLongPressAvatar,
}: Props) {
  const styles = useHomeStyles();
  const insets = useSafeAreaInsets();
  const proactiveCount = useProactiveGreetingCount(childId);

  return (
    <View style={[styles.topHeader, { paddingTop: insets.top + spacing.sm }]}>
      <View style={styles.topHeaderLeft}>
        <TouchableOpacity style={styles.avatarWrap} onLongPress={onLongPressAvatar} activeOpacity={0.85}>
          <Text style={styles.avatarEmoji}>👶</Text>
        </TouchableOpacity>
        <View>
          <Text style={styles.greetingText}>{greeting}</Text>
          {lifeDays !== null && (
            <Text style={styles.greetingMeta}>
              陪伴 {childName} 第 {lifeDays} 天
            </Text>
          )}
          {proactiveCount > 0 && (
            <Text style={styles.proactiveHint}>📣 今天小智主动问候了 {proactiveCount} 次</Text>
          )}
        </View>
      </View>

      <BatteryBanner />
    </View>
  );
}
