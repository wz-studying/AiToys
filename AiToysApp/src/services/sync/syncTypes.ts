
export type SyncEventType =
  | 'device:status'
  | 'device:battery'
  | 'device:activity'
  | 'device:firmware'
  | 'habit:completed'
  | 'habit:created'
  | 'habit:updated'
  | 'habit:deleted'
  | 'checkin:new'
  | 'checkin:streak'
  | 'medal:unlocked'
  | 'dialogue:new'
  | 'dialogue:audio'
  | 'points:changed';

export interface SyncEvent<T = any> {
  type: SyncEventType;
  payload: T;
  timestamp: number;
  /** 来源：'ws' = WebSocket / 'poll' = 轮询 / 'pull' = 主动拉取 / 'mock' = 本地模拟 */
  source: 'ws' | 'poll' | 'pull' | 'mock';
}

export interface DeviceStatusPayload {
  deviceId?: number;
  deviceName?: string;
  status: 'online' | 'offline' | 'sleeping';
}

export interface DeviceBatteryPayload {
  deviceId?: number;
  battery: number; // 0-100
}

export interface DeviceActivityPayload {
  deviceId?: number;
  activity: 'idle' | 'chatting' | 'playing_story' | 'learning' | 'sleeping';
}

export interface DeviceFirmwarePayload {
  deviceId?: number;
  firmwareVersion: string;
}

export interface HabitCompletedPayload {
  habitId: string;
  habitName: string;
  habitIcon?: string;
  childId?: string | number;
  childName?: string;
  points?: number;
  streak?: number;
  completedAt: string;
}

export interface DialogueNewPayload {
  dialogueId: string;
  childId?: string | number;
  childName?: string;
  preview?: string;
  hasAudio: boolean;
  createdAt: string;
}

export interface MedalUnlockedPayload {
  medalId: string;
  habitId?: string;
  reason: string;
}