/**
 * 全局类型定义 - Phase 1 状态管理
 */

// ===== User Store =====
export interface UserState {
  childName: string;
  childBirthday: string | null;
  setChildInfo: (name: string, birthday: string) => void;
  getGrowthDays: () => number;
}

// ===== Device Store =====
export type DeviceStatus = 'online' | 'offline' | 'lowBattery';

export interface DeviceState {
  deviceName: string;
  deviceStatus: DeviceStatus;
  batteryLevel: number;
  firmwareVersion: string;
  lastSyncTime: number | null;
  /** 小智此刻的动作文案（如"正在讲故事"、"待机中"） */
  activity: string;
  /** 动作最后更新时间 */
  activityUpdatedAt: number | null;
  setDeviceStatus: (status: DeviceStatus, battery: number) => void;
  setDeviceActivity: (activity: string) => void;
  getStatusText: () => string;
  getBatteryColor: () => string;
  getBatteryEstimate: () => string;
  refreshDeviceStatus: () => void;
}

// ===== Habit Store =====
export type HabitFrequency = 'daily' | 'weekly' | 'custom';
export type HabitStatus = 'active' | 'completed' | 'paused' | 'expired';

export interface Habit {
  id: string;
  name: string;
  icon: string;
  frequency: HabitFrequency;
  time: string;
  streak: number;
  progress: number; // 0-1
  status: HabitStatus;
  totalDays: number;
  completedDays: number;
  weekDays?: number[];
  targetDays?: number;
  createdAt: string;
}

export interface HabitState {
  habits: Habit[];
  todayCompleted: number;
  todayTotal: number;
  addHabit: (habit: Omit<Habit, 'id' | 'createdAt'>) => void;
  toggleHabit: (habitId: string) => void;
  getTodayProgress: () => { completed: number; total: number };
  getMonthlyStats: () => { totalDays: number; completedDays: number };
  getHabitById: (id: string) => Habit | undefined;
}

// ===== Setting Store =====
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

// ===== Dialogue Store =====
export type SpeakerType = 'child' | 'ai';

export interface DialogueMessage {
  id: string;
  speaker: SpeakerType;
  text: string;
  time: string;
}

export interface Dialogue {
  id: string;
  childName: string;
  messages: DialogueMessage[];
  date: string;
  hasAudio: boolean;
}

// ===== Check-in Record =====
export interface CheckInRecord {
  id: string;
  habitId: string;
  date: string;
  time: string;
  note?: string;
  audioUrl?: string;
}
