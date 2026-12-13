import React, { useState } from 'react';
import { Modal, Pressable, Text, TouchableOpacity, View } from 'react-native';
import { useChildStore, useDeviceStore } from '@/store';
import { useActivityLogStore } from '@/store/useActivityLogStore';
import { toast } from '@/store/useToastStore';
import { useDevSheetStyles } from './devSheetStyles';

interface SimOption {
  label: string;
  emoji: string;
  title: string;
  desc: string;
  isOnline?: boolean;
  battery?: number;
  activity?: string;
  danger?: boolean;
  muted?: boolean;
}

const SIM_OPTIONS: SimOption[] = [
  {
    label: '在线 · 15% 低电量',
    emoji: '🔋',
    title: '低电 20%',
    desc: '触发低电量预警条 + 真实通知',
    isOnline: true,
    battery: 15,
    danger: true,
  },
  { label: '离线', emoji: '💤', title: '离线', desc: '触发离线通知 + 设备卡变灰', isOnline: false, muted: true },
  { label: '在线 · 80% 电量', emoji: '✨', title: '在线 · 80% 电量', desc: '恢复正常状态', isOnline: true, battery: 80 },
  { label: '在线 · 讲故事', emoji: '📖', title: '在线 · 讲故事', desc: '记录一次主动问候 +1', isOnline: true, battery: 80, activity: '正在讲故事' },
  { label: '在线 · 问候小明', emoji: '👋', title: '在线 · 问候小明', desc: '记录一次主动问候 +1', isOnline: true, battery: 70, activity: '问候小明今天在学校怎么样' },
  { label: '在线 · 等小明回家', emoji: '🏠', title: '在线 · 等小明回家', desc: '不计入主动问候', isOnline: true, battery: 60, activity: '等小明回家' },
  { label: '在线 · 待机中', emoji: '😴', title: '在线 · 待机中', desc: '不计入主动问候', isOnline: true, battery: 90, activity: '待机中', muted: true },
];

interface Props {
  visible: boolean;
  onClose: () => void;
}

/** 长按设备卡打开的状态模拟面板，仅开发调试用 */
export function DeviceSimSheet({ visible, onClose }: Props) {
  const styles = useDevSheetStyles();
  const [applying, setApplying] = useState(false);

  const apply = (opt: SimOption) => {
    if (applying) return;
    setApplying(true);
    useDeviceStore.getState().setDeviceStatus({
      isOnline: opt.isOnline,
      battery: opt.battery,
    });
    if (opt.activity) {
      useDeviceStore.getState().setDeviceActivity(opt.activity);
      const childId = useChildStore.getState().currentChild?.id ?? null;
      if (childId != null) useActivityLogStore.getState().record(childId, opt.activity);
    }
    toast.success(`已模拟：${opt.label}`);
    setApplying(false);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={styles.mask} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation?.()}>
          <Text style={styles.title}>🧪 设备状态模拟</Text>
          <Text style={styles.sub}>选择一个状态进行测试（仅开发模式）</Text>

          {SIM_OPTIONS.map((opt) => (
            <TouchableOpacity
              key={opt.label}
              style={[
                styles.item,
                opt.danger && styles.itemDanger,
                opt.muted && styles.itemMuted,
              ]}
              onPress={() => apply(opt)}
            >
              <Text style={styles.itemEmoji}>{opt.emoji}</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.itemTitle}>{opt.title}</Text>
                <Text style={styles.itemDesc}>{opt.desc}</Text>
              </View>
            </TouchableOpacity>
          ))}

          <TouchableOpacity style={styles.cancel} onPress={onClose}>
            <Text style={styles.cancelText}>取消</Text>
          </TouchableOpacity>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
