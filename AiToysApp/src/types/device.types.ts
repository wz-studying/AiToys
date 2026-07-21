/**
 * 蓝牙设备类型定义
 */

/** 设备在线状态 */
export type DeviceOnlineStatus = 'online' | 'offline' | 'connecting';

/** 设备绑定状态 */
export type DeviceBindStatus = 'bound' | 'unbound' | 'binding';

/** 设备类型 */
export type DeviceType = 'toy' | 'watch' | 'pad';

/** 设备基本信息 */
export interface DeviceInfo {
  id: string;
  deviceId: string;
  name: string;
  type: DeviceType;
  bindStatus: DeviceBindStatus;
  onlineStatus: DeviceOnlineStatus;
  boundChildId?: string;
  boundChildName?: string;
  batteryLevel: number;
  lastConnectedAt?: string;
  createdAt: string;
}

/** 设备绑定请求 */
export interface BindDeviceRequest {
  deviceId: string;
  childId: string;
  deviceName?: string;
}

/** 解绑设备请求 */
export interface UnbindDeviceRequest {
  deviceId: string;
}

/** 设备连接状态 */
export interface DeviceConnectionState {
  deviceId: string;
  status: DeviceOnlineStatus;
  connectedAt?: string;
  error?: string;
}

/** 设备电量信息 */
export interface DeviceBatteryInfo {
  deviceId: string;
  level: number;
  isCharging: boolean;
  updatedAt: string;
}

/** 设备固件信息 */
export interface DeviceFirmwareInfo {
  deviceId: string;
  version: string;
  hasUpdate: boolean;
  updateUrl?: string;
}

/** BLE设备扫描结果 */
export interface BLEDevice {
  deviceId: string;
  name: string;
  rssi: number;
  isConnected: boolean;
}

/** 设备列表项 */
export interface DeviceListItem {
  id: string;
  deviceId: string;
  name: string;
  type: DeviceType;
  onlineStatus: DeviceOnlineStatus;
  batteryLevel: number;
  childName?: string;
  lastConnectedAt?: string;
}

/** 获取设备在线状态标签 */
export function getOnlineStatusLabel(status: DeviceOnlineStatus): string {
  const labels: Record<DeviceOnlineStatus, string> = {
    online: '在线',
    offline: '离线',
    connecting: '连接中',
  };
  return labels[status];
}

/** 获取设备类型标签 */
export function getDeviceTypeLabel(type: DeviceType): string {
  const labels: Record<DeviceType, string> = {
    toy: '智能玩具',
    watch: '智能手表',
    pad: '学习平板',
  };
  return labels[type];
}

/** 根据电量获取状态标签 */
export function getBatteryStatusLabel(level: number): string {
  if (level >= 80) return '电量充足';
  if (level >= 50) return '电量正常';
  if (level >= 20) return '电量较低';
  return '电量不足';
}
