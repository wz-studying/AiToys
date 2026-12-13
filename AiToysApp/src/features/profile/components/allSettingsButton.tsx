import React, { useCallback } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useProfileStyles } from '../styles';

/** 全部设置入口 */
export function AllSettingsButton() {
  const router = useRouter();
  const styles = useProfileStyles();
  const handlePress = useCallback(() => router.push('/settingPage'), [router]);

  return (
    <View style={styles.section}>
      <TouchableOpacity activeOpacity={0.8} style={styles.settingsButton} onPress={handlePress}>
        <Text style={styles.settingsButtonIcon}>⚙️</Text>
        <Text style={styles.settingsButtonText}>全部设置</Text>
        <Text style={styles.settingsButtonArrow}>›</Text>
      </TouchableOpacity>
    </View>
  );
}
