/**
 * 同步事件类型（前后端约定 / 本地模拟）
 *
 * 业务域（type）：
 *   - device:status       设备状态变化
 *   - device:battery      电量变化
 *   - device:activity     活动状态变化
 *   - device:firmware     固件升级
 *   - habit:completed     习惯完成
 *   - habit:created       习惯新建
 *   - habit:updated       习惯修改
 *   - habit:deleted       习惯删除
 *   - checkin:new         新打卡
 *   - checkin:streak      连续天数更新
 *   - medal:unlocked      勋章解锁
 *   - dialogue:new        新对话
 *   - dialogue:audio      对话带音频
 *   - points:changed      积分变动
 */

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