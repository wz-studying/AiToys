/**
 * 设备状态管理
 */

import { create } from 'zustand';
import { deviceApi, type DeviceListItem, type DeviceDetail } from '@/api/device';

interface DeviceState {
  // 状态
  devices: DeviceListItem[];
  currentDevice: DeviceDetail | null;
  isLoading: boolean;
  isSubmitting: boolean;
  isScanning: boolean;
  error: string | null;

  // 操作
  fetchDevices: () => Promise<void>;
  fetchDevice: (deviceId: number) => Promise<DeviceDetail | null>;
  registerDevice: (deviceSn: string, deviceName?: string) => Promise<DeviceDetail | null>;
  updateDevice: (data: Parameters<typeof deviceApi.updateDevice>[0]) => Promise<boolean>;
  bindDevice: (deviceId: number, userId: number, childId: number) => Promise<boolean>;
  unbindDevice: (deviceId: number) => Promise<boolean>;
  deleteDevice: (deviceId: number) => Promise<boolean>;
  setCurrentDevice: (device: DeviceDetail | null) => void;
  setScanning: (scanning: boolean) => void;
  clearError: () => void;
}

export const useDeviceStore = create<DeviceState>((set, get) => ({
  devices: [],
  currentDevice: null,
  isLoading: false,
  isSubmitting: false,
  isScanning: false,
  error: null,

  fetchDevices: async () => {
    set({ isLoading: true, error: null });
    try {
      const res = await deviceApi.getDevices();
      // apiClient 返回 data 字段
      set({
        devices: (res as any)?.list || (res as any) || [],
        isLoading: false
      });
    } catch (error: any) {
      set({
        error: error.message || '获取设备列表失败',
        isLoading: false
      });
    }
  },

  fetchDevice: async (deviceId: number) => {
    set({ isLoading: true, error: null });
    try {
      const res = await deviceApi.getDevice(deviceId);
      set({ isLoading: false });
      return res.data;
    } catch (error: any) {
      set({
        error: error.message || '获取设备详情失败',
        isLoading: false
      });
      return null;
    }
  },

  registerDevice: async (deviceSn, deviceName) => {
    set({ isSubmitting: true, error: null });
    try {
      // 注意：apiClient 已自动拆 data 字段，所以 res 本身就是 DeviceDetail
      const device = await deviceApi.registerDevice({ deviceSn, deviceName });
      if (device && (device as any).id) {
        await get().fetchDevices();
        set({ isSubmitting: false });
        return device as any;
      }
      set({ isSubmitting: false });
      return null;
    } catch (error: any) {
      // 设备已存在时，自动回退为「查询已有设备」返回，保证绑定流程可继续
      const msg = String(error?.message || '');
      if (msg.includes('设备序列号已存在') || msg.includes('50001')) {
        try {
          const existing = await deviceApi.getDeviceBySn(deviceSn);
          if (existing && (existing as any).id) {
            set({ isSubmitting: false });
            return existing as any;
          }
        } catch {
          // 忽略查询失败，继续抛原错误
        }
      }
      set({
        error: error.message || '注册设备失败',
        isSubmitting: false
      });
      return null;
    }
  },

  updateDevice: async (data) => {
    set({ isSubmitting: true, error: null });
    try {
      await deviceApi.updateDevice(data);
      await get().fetchDevices();
      set({ isSubmitting: false });
      return true;
    } catch (error: any) {
      set({
        error: error.message || '更新设备失败',
        isSubmitting: false
      });
      return false;
    }
  },

  bindDevice: async (deviceId, userId, childId) => {
    set({ isSubmitting: true, error: null });
    try {
      await deviceApi.bindDevice(deviceId, { userId, childId });
      await get().fetchDevices();
      set({ isSubmitting: false });
      return true;
    } catch (error: any) {
      set({
        error: error.message || '绑定设备失败',
        isSubmitting: false
      });
      return false;
    }
  },

  unbindDevice: async (deviceId) => {
    set({ isSubmitting: true, error: null });
    try {
      await deviceApi.unbindDevice(deviceId);
      const { currentDevice } = get();
      if (currentDevice?.id === deviceId) {
        set({ currentDevice: null });
      }
      await get().fetchDevices();
      set({ isSubmitting: false });
      return true;
    } catch (error: any) {
      set({
        error: error.message || '解绑设备失败',
        isSubmitting: false
      });
      return false;
    }
  },

  deleteDevice: async (deviceId) => {
    set({ isLoading: true, error: null });
    try {
      await deviceApi.deleteDevice(deviceId);
      const { currentDevice, devices } = get();
      if (currentDevice?.id === deviceId) {
        set({ currentDevice: null });
      }
      set({
        devices: devices.filter(d => d.id !== deviceId),
        isLoading: false
      });
      return true;
    } catch (error: any) {
      set({
        error: error.message || '删除设备失败',
        isLoading: false
      });
      return false;
    }
  },

  setCurrentDevice: (device) => set({ currentDevice: device }),

  setScanning: (scanning) => set({ isScanning: scanning }),

  clearError: () => set({ error: null }),
}));
