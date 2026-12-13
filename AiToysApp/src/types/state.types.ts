/**
 * 全局类型定义：只保留跨 store 共用的形态。
 */

export interface UserState {
  childName: string;
  childBirthday: string | null;
  setChildInfo: (name: string, birthday: string) => void;
  getGrowthDays: () => number;
}

export type AIPersonality = 'scholar' | 'funny' | 'gentle';

export interface SettingState {
  aiPersonality: AIPersonality;
  voiceEnabled: boolean;
  voiceRecorded: boolean;
  notificationEnabled: boolean;
  notificationPrefs?: import('../store/useSettingStore').NotificationPrefs;
  setPersonality: (type: AIPersonality) => void;
  setVoiceEnabled: (enabled: boolean) => void;
  setVoiceRecorded: (recorded: boolean) => void;
  toggleNotification: () => void;
  setNotificationPrefs: (prefs: Partial<import('../store/useSettingStore').NotificationPrefs>) => void;
}
