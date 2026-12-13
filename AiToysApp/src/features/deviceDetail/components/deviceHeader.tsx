import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

import { useDeviceDetailStyles } from '../styles';

interface DeviceHeaderProps {
  title: string;
  onBack: () => void;
}

export function DeviceHeader({ title, onBack }: DeviceHeaderProps) {
  const styles = useDeviceDetailStyles();

  return (
    <View style={styles.header}>
      <TouchableOpacity
        style={styles.backBtn}
        activeOpacity={0.7}
        onPress={onBack}
        hitSlop={{ top: 8, left: 8, right: 8, bottom: 8 }}
      >
        <Text style={styles.backIcon}>←</Text>
      </TouchableOpacity>
      <Text style={styles.headerTitle}>{title}</Text>
      <View style={styles.headerRight} />
    </View>
  );
}
