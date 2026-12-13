import React, { useEffect, useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useHomeStyles } from '../styles';

interface Props {
  battery: number;
  isOnline: boolean;
}

/** 低电量预警条：进入首页后自动消失 */
export function BatteryAlertBar({ battery, isOnline }: Props) {
  const styles = useHomeStyles();
  const router = useRouter();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!isOnline || battery <= 0 || battery > 30) {
      setVisible(false);
      return;
    }
    setVisible(true);
    const timer = setTimeout(() => setVisible(false), 10_000);
    return () => clearTimeout(timer);
  }, [isOnline, battery]);

  if (!visible) return null;

  const danger = battery <= 20;
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={() => router.push('/devices')}
      style={[
        styles.batteryAlertBar,
        danger ? styles.batteryAlertBarDanger : styles.batteryAlertBarWarn,
      ]}
    >
      <Text style={styles.batteryAlertEmoji}>🔋</Text>
      <Text style={styles.batteryAlertText}>
        {danger
          ? `小智电量仅剩 ${battery}%，请尽快充电！`
          : `小智电量偏低（${battery}%），记得抽空充电哦`}
      </Text>
      <Text style={styles.batteryAlertArrow}>›</Text>
    </TouchableOpacity>
  );
}
