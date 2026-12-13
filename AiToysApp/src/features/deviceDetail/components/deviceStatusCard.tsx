import React from 'react';
import { Text, View } from 'react-native';

import type { DeviceTone } from '@/features/device/status';
import { deviceToneColor } from '@/features/device/status';
import { Card } from '@/components/common';
import { useSemanticColors } from '@/styles/useThemedStyles';
import type { DeviceView } from '../model';
import { deviceStatusLabel } from '../model';
import { useDeviceDetailStyles } from '../styles';

interface DeviceStatusCardProps {
  view: DeviceView;
  remainingHours: number;
}

export function DeviceStatusCard({ view, remainingHours }: DeviceStatusCardProps) {
  const styles = useDeviceDetailStyles();
  const c = useSemanticColors();

  const status = deviceStatusLabel(view);
  const batteryTone: DeviceTone = view.batteryLevel <= 20 ? 'low' : view.batteryLevel <= 50 ? 'medium' : 'high';

  return (
    <Card style={styles.statusCard}>
      <View style={styles.statusHeader}>
        <View style={styles.statusRow}>
          <View
            style={[styles.statusDot, { backgroundColor: deviceToneColor(c, status.tone) }]}
          />
          <Text style={styles.statusText}>{status.text}</Text>
        </View>
        <Text style={styles.deviceName}>{view.deviceName}</Text>
      </View>

      <View style={styles.batterySection}>
        <Text style={styles.batteryLabel}>电量</Text>
        <View style={styles.batteryBarLarge}>
          <View
            style={[
              styles.batteryFillLarge,
              {
                width: `${view.batteryLevel}%`,
                backgroundColor: deviceToneColor(c, batteryTone),
              },
            ]}
          />
        </View>
        <View style={styles.batteryInfoRow}>
          <Text style={styles.batteryPercent}>{view.batteryLevel}%</Text>
          <Text style={styles.batteryRemaining}>还可使用 {remainingHours} 小时</Text>
        </View>
      </View>

      <View style={styles.metaRow}>
        <View style={styles.metaItem}>
          <Text style={styles.metaIcon}>{view.networkType === 'wifi' ? '📶' : '📡'}</Text>
          <Text style={styles.metaText}>
            {view.networkType === 'wifi' ? 'WiFi' : '蓝牙'} 已连接
          </Text>
        </View>
        <View style={styles.metaItem}>
          <Text style={styles.metaIcon}>🕐</Text>
          <Text style={styles.metaText}>最后在线：{view.lastOnlineTime}</Text>
        </View>
      </View>
    </Card>
  );
}
