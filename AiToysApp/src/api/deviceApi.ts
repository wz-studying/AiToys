/**
 * 设备相关API接口
 */

import { apiClient } from './clientApi';
import type {
  ApiResponse,
  ApiListResponse,
} from '@/types';

// 设备状态枚举
export type DeviceStatus = 1 | 2 | 3 | 4; // 1-正常 2-临时禁用 3-报废归档 4-升级锁定

// 设备在线状态
export type DeviceOnlineStatus = 0 | 1; // 0-离线 1-在线

// 设备类型
export type DeviceType = 'plush_toy' | 'robot' | 'tablet';

// 注册设备请求
export interface RegisterDeviceRequest {
  deviceSn: string;
  deviceName?: string;
  deviceType?: DeviceType;
}

// 更新设备请求
export interface UpdateDeviceRequest {
  id: number;
  deviceName?: string;
  deviceType?: DeviceType;
  aiPersona?: string;
  visionEnable?: 1 | 2;
  visionRemindHunch?: 1 | 2;
  visionRemindLowHead?: 1 | 2;
  visionRemindLiePhone?: 1 | 2;
  visionDurationThreshold?: number;
}

// 绑定设备请求
export interface BindDeviceRequest {
  userId: number;
  childId: number;
}

/**
 * 规范要求的一步绑定接口
 * POST /devices/bind  body={ deviceSn, childId, deviceName? }
 */
export interface BindBySnRequest {
  deviceSn: string;
  childId: number;
  deviceName?: string;
}

/** 检查 SN 码返回 */
export interface CheckSnResult {
  valid: boolean;
  deviceType?: DeviceType;
  alreadyBound?: boolean;
}

// 设备列表项响应
export interface DeviceListItem {
  id: number;
  deviceSn: string;
  userId?: number;
  childId?: number;
  deviceName: string;
  deviceType: DeviceType;
  firmwareVersion?: string;
  aiPersona?: string;
  isOnline: DeviceOnlineStatus;
  lastOnlineAt?: string;
  battery?: number;
  status: DeviceStatus;
  activatedAt?: string;
  childName?: string;
  createdAt: string;
  updatedAt: string;
}

// 设备详情响应
export interface DeviceDetail {
  id: number;
  deviceSn: string;
  userId?: number;
  childId?: number;
  deviceName: string;
  deviceType: DeviceType;
  firmwareVersion?: string;
  aiPersona?: string;
  configVersion?: string;
  configApplyAt?: string;
  isOnline: DeviceOnlineStatus;
  lastOnlineAt?: string;
  battery?: number;
  status: DeviceStatus;
  visionEnable: 1 | 2;
  visionRemindHunch: 1 | 2;
  visionRemindLowHead: 1 | 2;
  visionRemindLiePhone: 1 | 2;
  visionDurationThreshold: number;
  activatedAt?: string;
  createdAt: string;
  updatedAt: string;
}

// 获取在线状态标签
export function getOnlineStatusLabel(status: DeviceOnlineStatus): string {
  return status === 1 ? '在线' : '离线';
}

// 获取设备状态标签
export function getDeviceStatusLabel(status: DeviceStatus): string {
  switch (status) {
    case 1: return '正常';
    case 2: return '禁用';
    case 3: return '报废';
    case 4: return '升级锁定';
    default: return '未知';
  }
}

// 获取设备类型标签
export function getDeviceTypeLabel(type: DeviceType): string {
  switch (type) {
    case 'plush_toy': return '毛绒玩具';
    case 'robot': return '机器人';
    case 'tablet': return '学习平板';
    default: return '未知';
  }
}

export const deviceApi = {
  /** 注册新设备 */
  registerDevice: (data: RegisterDeviceRequest) =>
    apiClient.post<ApiResponse<DeviceDetail>>('/devices/register', data),

  /** 获取设备列表 */
  getDevices: () =>
    apiClient.get<ApiListResponse<DeviceListItem>>('/devices'),

  /**
   * 获取指定孩子的设备
   * 规范路径：GET /devices?child_id=&status=active
   * 若后端不识别 query 参数则回退 getDevices()，调用方按 childId 客户端过滤
   */
  getChildDevices: (childId: number, status: 'active' | 'all' = 'active') =>
    apiClient
      .get<ApiListResponse<DeviceListItem>>('/devices', {
        child_id: String(childId),
        status,
      } as any)
      .catch(() => deviceApi.getDevices()),

  /** 获取设备详情 */
  getDevice: (deviceId: number) =>
    apiClient.get<ApiResponse<DeviceDetail>>(`/devices/${deviceId}`),

  /** 根据序列号获取设备 */
  getDeviceBySn: (sn: string) =>
    apiClient.get<ApiResponse<DeviceDetail>>(`/devices/sn/${sn}`),

  /** 检查 SN 码 */
  checkSn: (sn: string) =>
    apiClient
      .get<ApiResponse<CheckSnResult>>('/devices/check-sn', { sn })
      .catch(() => null),

  /** 一步绑定（按 SN 直接绑） */
  bindBySn: (data: BindBySnRequest) =>
    apiClient.post<ApiResponse<DeviceDetail>>('/devices/bind', data),

  /** 更新设备信息 */
  updateDevice: (data: UpdateDeviceRequest) =>
    apiClient.put<ApiResponse<void>>(`/devices/${data.id}`, data),

  /** 绑定设备 */
  bindDevice: (deviceId: number, data: BindDeviceRequest) =>
    apiClient.post<ApiResponse<void>>(`/devices/${deviceId}/bind`, data),

  /** 解绑设备 */
  unbindDevice: (deviceId: number) =>
    apiClient.post<ApiResponse<void>>(`/devices/${deviceId}/unbind`),

  /** 删除设备 */
  deleteDevice: (deviceId: number) =>
    apiClient.delete<ApiResponse<void>>(`/devices/${deviceId}`),

  /** 获取用户的设备列表 */
  getUserDevices: (userId: number) =>
    apiClient.get<ApiListResponse<DeviceListItem>>(`/devices/user/${userId}`),
};
