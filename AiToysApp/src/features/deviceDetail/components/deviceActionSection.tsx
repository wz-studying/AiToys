import React from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';

import { Card } from '@/components/common';
import { useSemanticColors } from '@/styles/useThemedStyles';
import { useDeviceDetailStyles } from '../styles';

interface DeviceActionSectionProps {
  isSubmitting: boolean;
  onReconnect: () => void;
  onUnbind: () => void;
}

export function DeviceActionSection({
  isSubmitting,
  onReconnect,
  onUnbind,
}: DeviceActionSectionProps) {
  const styles = useDeviceDetailStyles();
  const c = useSemanticColors();

  return (
    <>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>设备操作</Text>
        <Card style={styles.actionCard} padding="sm">
          <TouchableOpacity style={styles.actionItem} onPress={onReconnect} activeOpacity={0.7}>
            <View style={styles.actionItemLeft}>
              <Text style={styles.actionItemIcon}>📡</Text>
              <Text style={styles.actionItemText}>重新配网</Text>
            </View>
            <Text style={styles.actionItemArrow}>›</Text>
          </TouchableOpacity>
        </Card>
      </View>

      <View style={styles.section}>
        <TouchableOpacity
          style={styles.unbindButton}
          onPress={onUnbind}
          activeOpacity={0.7}
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <ActivityIndicator size="small" color={c.danger} />
          ) : (
            <Text style={styles.unbindText}>🔴 解绑设备</Text>
          )}
        </TouchableOpacity>
      </View>

      <View style={styles.bottomSpace} />
    </>
  );
}
