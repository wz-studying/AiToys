import React, { useEffect, useRef } from 'react';
import { Text, StyleSheet, Animated, Easing, Platform } from 'react-native';
import { useDeviceStore } from '@/store/useDeviceStore';
import { boxShadowOf } from '@/styles/shadow';
import { type SemanticColors } from '@/styles/semanticTokens';
import { createThemedStyles, useSemanticColors } from '@/styles/useThemedStyles';

export function BatteryBanner() {
  const styles = useStyles();
  const c = useSemanticColors();

  const getPrimaryDevice = useDeviceStore((s) => s.getPrimaryDevice);
  const getBatteryLevel = useDeviceStore((s) => s.getBatteryLevel);

  const primaryDevice = getPrimaryDevice();
  const battery = getBatteryLevel();
  const isOnline = primaryDevice?.isOnline === 1;

  // 低电脉冲动画
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!isOnline || battery >= 20) {
      pulseAnim.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 0.7,
          duration: 800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: Platform.OS !== 'web',
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [isOnline, battery, pulseAnim]);

  // 文案
  const statusText = !isOnline
    ? '小智去休息了'
    : battery < 20
    ? `只剩 ${battery}%，该充电啦`
    : `${battery}% 电量`;

  // 背景色：离线灰 / 低电橙 / 正常绿，后缀为透明度
  const bgColor = !isOnline
    ? c.textSecondary + '66'
    : battery < 20
    ? c.warning + '52'
    : c.success + '33';

  const icon = !isOnline ? '⚫' : battery < 20 ? '🔋' : '🟢';

  return (
    <Animated.View
      style={[
        styles.container,
        { backgroundColor: bgColor, opacity: isOnline && battery < 20 ? pulseAnim : 1 },
      ]}
    >
      <Text style={styles.icon}>{icon}</Text>
      <Text
        style={[
          styles.text,
          !isOnline && styles.textOffline,
          battery < 20 && isOnline && styles.textLow,
        ]}
        numberOfLines={1}
      >
        {statusText}
      </Text>
    </Animated.View>
  );
}

const makeStyles = (c: SemanticColors) => StyleSheet.create({
  // 胶囊形容器：borderRadius = height/2，配合 overflow:hidden 让内层渐变不出界
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20, // height ≈ 26，圆角 = 13 即胶囊，本值冗余保兼容
    gap: 4,
    minHeight: 26,
    boxShadow: boxShadowOf({ y: 1, blur: 3, color: c.textPrimary, opacity: 0.08 }),
    elevation: 2,
  },
  icon: {
    fontSize: 12,
  },
  text: {
    fontSize: 12,
    color: c.success,
    fontWeight: '700',
    maxWidth: 110,
    letterSpacing: 0.2,
  },
  textOffline: {
    color: c.textTertiary,
  },
  textLow: {
    color: c.warning,
  },
});

const useStyles = createThemedStyles(makeStyles);
