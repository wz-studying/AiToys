/**
 * 设备状态管理 - 简化版
 */

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { colors } from '@/theme';
import type { DeviceStatus, DeviceState } from '@/types/state.types';

export const useDeviceStore = create<DeviceState>()(
  persist(
    (set, get) => ({
      deviceName: '小智机器人',
      deviceStatus: 'online',
      batteryLevel: 78,
      firmwareVersion: 'v2.1.3',
      lastSyncTime: null,
      activity: '',
      activityUpdatedAt: null,

      setDeviceStatus: (status: DeviceStatus, battery: number) => {
        set({ deviceStatus: status, batteryLevel: battery, lastSyncTime: Date.now() });
      },

      setDeviceActivity: (activity: string) => {
        set({ activity, activityUpdatedAt: Date.now() });
      },

      refreshDeviceStatus: () => {
        // Mock：每次刷新更新最后同步时间，实际应调 API
        set({ lastSyncTime: Date.now() });
      },

      getStatusText: () => {
        const { deviceStatus, batteryLevel } = get();

        if (deviceStatus === 'offline') {
          return '小智去休息了，等会儿再来吧 💤';
        }

        if (batteryLevel <= 20) {
          return '小智有点困了，该充电啦 🔋';
        }

        return '小智正在陪小明，精神饱满 ✨';
      },

      getBatteryColor: () => {
        const { batteryLevel } = get();

        if (batteryLevel >= 50) {
          return colors.success;
        }
        if (batteryLevel >= 20) {
          return colors.warning;
        }
        return colors.danger;
      },

      getBatteryEstimate: () => {
        const { batteryLevel } = get();
        if (batteryLevel > 70) {
          return '电量充足，还能陪小明很久 ✨';
        }
        if (batteryLevel >= 30) {
          const hours = Math.round((batteryLevel / 100) * 24);
          return `电量还可以陪伴约 ${hours} 小时`;
        }
        if (batteryLevel >= 10) {
          return '电量不多了，记得充电哦';
        }
        return '快没电了，请立即充电！';
      },
    }),
    {
      name: 'device-storage',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        deviceName: state.deviceName,
        deviceStatus: state.deviceStatus,
        batteryLevel: state.batteryLevel,
        firmwareVersion: state.firmwareVersion,
      }),
    }
  )
);
