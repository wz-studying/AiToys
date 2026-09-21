/**
 * BatteryBanner
 *
 * 设备电量 Banner — 实时显示小智在线状态 + 电量
 *
 * 三态：
 *  - 🟢 在线 + 电量正常（≥20%）：绿色电量条 + 百分比
 *  - 🟡 在线 + 低电量（<20%）：橙色脉冲 + "该充电啦"
 *  - ⚫ 离线：灰色 + "小智去休息了"
 *
 * 订阅 useDeviceStore，数据自动实时联动。
 * 挂载位置：首页（index.tsx）问候区右侧，浮在设备状态圆点上方。
 */

import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Easing, Platform } from 'react-native';
import { useDeviceStore } from '@/store/useDeviceStore';

export function BatteryBanner() {
  const getPrimaryDevice = useDeviceStore((s) => s.getPrimaryDevice);
  const getBatteryLevel = useDeviceStore((s) => s.getBatteryLevel);
  const getBatteryColor = useDeviceStore((s) => s.getBatteryColor);

  const primaryDevice = getPrimaryDevice();
  const battery = getBatteryLevel();
  const batteryColor = getBatteryColor();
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

  // 背景色：离线灰 / 低电橙 / 正常绿
  // 三档差异化加强：提高不透明度 + 差异化色相饱和度，让状态一眼可辨
  const bgColor = !isOnline
    ? 'rgba(120,120,140,0.40)'   // 离线：灰度更高，质感更"沉"
    : battery < 20
    ? 'rgba(255,140,0,0.32)'     // 低电：橙色更饱和，更"扎眼"
    : 'rgba(52,199,89,0.20)';    // 正常：保持淡绿，不抢戏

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

const styles = StyleSheet.create({
  // 胶囊形容器：borderRadius = height/2，配合 overflow:hidden 让内层渐变不出界
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20, // height ≈ 26，圆角 = 13 即胶囊，本值冗余保兼容
    gap: 4,
    minHeight: 26,
    // iOS 原生阴影：自然浮起感（不影响原生性能）
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    // Android 投影
    elevation: 2,
  },
  icon: {
    fontSize: 12,
  },
  text: {
    fontSize: 12,            // 11 → 12，主信息略大更醒目
    color: '#34C759',
    fontWeight: '700',       // 600 → 700，百分比数字更"有力量"
    maxWidth: 110,           // 100 → 110，配合稍大字号避免截断
    letterSpacing: 0.2,      // 字间距微调，呼吸感更强
  },
  textOffline: {
    color: '#9B9BAD',
  },
  textLow: {
    color: '#FFB020',
  },
});
