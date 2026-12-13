import type { DeviceDetail } from '@/api/deviceApi';
import type { DeviceTone } from '@/features/device/status';

/** 设备详情页展示字段，屏蔽后端可选字段差异 */
export interface DeviceView {
  id: number;
  deviceName: string;
  deviceSn: string;
  firmwareVersion: string;
  deviceType: string;
  bindTime: string;
  isOnline: boolean;
  batteryLevel: number;
  networkType: 'wifi' | 'bluetooth';
  lastOnlineTime: string;
}

export function resolveDeviceView(device: DeviceDetail): DeviceView {
  return {
    id: device.id,
    deviceName: device.deviceName,
    deviceSn: device.deviceSn,
    firmwareVersion: device.firmwareVersion ?? '—',
    deviceType: device.deviceType,
    bindTime: device.activatedAt ?? device.createdAt,
    isOnline: device.isOnline === 1,
    batteryLevel: Math.max(0, Math.min(100, device.battery ?? 0)),
    networkType: 'wifi',
    lastOnlineTime: device.lastOnlineAt ? formatDateTime(device.lastOnlineAt) : '—',
  };
}

/** 剩余可用时长估算：低电按 0.3 折算，其余按 0.5 */
export function estimateRemainingHours(batteryLevel: number): number {
  if (batteryLevel <= 0) return 0;
  if (batteryLevel <= 20) return Math.round(batteryLevel * 0.3);
  return Math.round(batteryLevel * 0.5);
}

/** 详情页状态：离线优先，其次低电 */
export function deviceStatusLabel(view: DeviceView): { tone: DeviceTone; text: string; emoji: string } {
  if (!view.isOnline) return { tone: 'offline', text: '离线', emoji: '⚪' };
  if (view.batteryLevel <= 20) return { tone: 'low', text: '低电量', emoji: '🟡' };
  return { tone: 'high', text: '在线', emoji: '🟢' };
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const pad = (n: number) => `${n}`.padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
