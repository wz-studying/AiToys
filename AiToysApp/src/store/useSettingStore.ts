/**
 * 设置状态管理 - App偏好设置
 */

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { AIPersonality, SettingState } from '@/types/state.types';

/**
 * 通知偏好（按类型细分开关）
 */
export interface NotificationPrefs {
  enabled: boolean;          // 总开关
  habitReminder: boolean;    // 习惯提醒
  habitCompleted: boolean;   // 习惯完成
  funnyQuote: boolean;       // 童言无忌
  medal: boolean;            // 勋章解锁
  device: boolean;           // 设备状态（低电+离线）
  weeklyReport: boolean;     // 周报
}

const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  enabled: true,
  habitReminder: true,
  habitCompleted: true,
  funnyQuote: true,
  medal: true,
  device: true,
  weeklyReport: true,
};

export const useSettingStore = create<SettingState>()(
  persist(
    (set, get) => ({
      aiPersonality: 'gentle',
      voiceEnabled: false,
      voiceRecorded: false,
      notificationEnabled: true,
      notificationPrefs: DEFAULT_NOTIFICATION_PREFS,

      setPersonality: (type: AIPersonality) => {
        set({ aiPersonality: type });
      },

      setVoiceEnabled: (enabled: boolean) => {
        set({ voiceEnabled: enabled });
      },

      setVoiceRecorded: (recorded: boolean) => {
        set({ voiceRecorded: recorded });
      },

      toggleNotification: () => {
        set({ notificationEnabled: !get().notificationEnabled });
      },

      setNotificationPrefs: (prefs: Partial<NotificationPrefs>) => {
        const current = get().notificationPrefs || DEFAULT_NOTIFICATION_PREFS;
        set({ notificationPrefs: { ...current, ...prefs } });
        // 总开关与 prefs.enabled 同步
        if (typeof prefs.enabled === 'boolean') {
          set({ notificationEnabled: prefs.enabled });
        }
      },
    }),
    {
      name: 'setting-storage',
      storage: createJSONStorage(() => AsyncStorage),
      // 兼容旧数据：缺少 notificationPrefs 时填默认值
      merge: (persistedState: any, currentState) => ({
        ...currentState,
        ...persistedState,
        notificationPrefs:
          persistedState?.notificationPrefs || DEFAULT_NOTIFICATION_PREFS,
      }),
    }
  )
);
