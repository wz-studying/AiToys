/**
 * 设备状态管理
 *
 * 扩展字段：
 *  - lastSyncTime: 最近一次刷新设备状态的时间戳（用于"刚刚更新"/"5 分钟前"展示）
 *  - isRefreshing: 正在刷新（用于状态卡片呼吸动效）
 *  - refreshDeviceStatus(): 拉取设备列表并更新时间戳
 *  - setDeviceStatus(): 由推送或 Host 接收到的实时状态变更（不重新请求接口）
 */

import { create } from 'zustand';
import { deviceApi, type DeviceListItem, type DeviceDetail } from '@/api/deviceApi';
import {
  notifyDeviceLowBattery,
  notifyDeviceOffline,
} from '@/services/notification/notifiers';

interface DeviceState {
  // 状态
  devices: DeviceListItem[];
  currentDevice: DeviceDetail | null;
  isLoading: boolean;
  isSubmitting: boolean;
  isScanning: boolean;
  isRefreshing: boolean;
  error: string | null;
  /** 最近一次设备状态同步时间（ms 时间戳） */
  lastSyncTime: number | null;
  /** 小智此刻的动作文案（由 device:activity 推送更新） */
  activity: string;
  /** 动作最后更新时间 */
  activityUpdatedAt: number | null;

  // 操作
  fetchDevices: () => Promise<void>;
  /** 轻量刷新：复用 fetchDevices，更新 lastSyncTime + isRefreshing */
  refreshDeviceStatus: () => Promise<boolean>;
  /** 推送/Host 实时更新设备状态（不请求接口） */
  setDeviceStatus: (status: { isOnline?: boolean; battery?: number }) => void;
  /** 更新小智当前动作文案 */
  setDeviceActivity: (activity: string) => void;
  fetchDevice: (deviceId: number) => Promise<DeviceDetail | null>;
  registerDevice: (deviceSn: string, deviceName?: string) => Promise<DeviceDetail | null>;
  updateDevice: (data: Parameters<typeof deviceApi.updateDevice>[0]) => Promise<boolean>;
  bindDevice: (deviceId: number, userId: number, childId: number) => Promise<boolean>;
  unbindDevice: (deviceId: number) => Promise<boolean>;
  deleteDevice: (deviceId: number) => Promise<boolean>;
  setCurrentDevice: (device: DeviceDetail | null) => void;
  setScanning: (scanning: boolean) => void;
  clearError: () => void;

  // 派生
  getPrimaryDevice: () => DeviceListItem | null;
  getStatusText: () => string;
  getBatteryLevel: () => number;
  getBatteryColor: () => string;
}

export const useDeviceStore = create<DeviceState>()((set, get) => ({
  devices: [],
  currentDevice: null,
  isLoading: false,
  isSubmitting: false,
  isScanning: false,
  isRefreshing: false,
  error: null,
  lastSyncTime: null,
  activity: '',
  activityUpdatedAt: null,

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

  /** 轻量刷新：拉取最新设备列表 + 记录 lastSyncTime + 设置 isRefreshing */
  refreshDeviceStatus: async () => {
    if (get().isRefreshing) return false;
    set({ isRefreshing: true });
    try {
      const res = await deviceApi.getDevices();
      set({
        devices: (res as any)?.list || (res as any) || [],
        lastSyncTime: Date.now(),
        isRefreshing: false,
        error: null,
      });
      return true;
    } catch (error: any) {
      set({
        error: error.message || '刷新设备状态失败',
        isRefreshing: false,
      });
      return false;
    }
  },

  /** 推送/Host 实时更新设备状态（不请求接口）
   *
   * 兜底：当 currentDevice 和 devices 都为空（无后端 / 未绑定）时，
   * 自动生成一个 demo 设备，让长按模拟和预览卡片正常工作。
   */
  setDeviceStatus: ({ isOnline, battery }) => {
    const { currentDevice, devices } = get();
    const now = Date.now();
    // 记录上一次状态用于"从有到无"的边沿检测（避免重复推送）
    const prevBattery = currentDevice?.battery;
    const prevIsOnline = currentDevice?.isOnline === 1;
    if (currentDevice) {
      const updated: any = { ...currentDevice };
      if (typeof isOnline === 'boolean') {
        updated.isOnline = isOnline ? 1 : 0;
      }
      if (typeof battery === 'number') {
        updated.battery = Math.max(0, Math.min(100, battery));
      }
      set({ currentDevice: updated as DeviceDetail, lastSyncTime: now });

      // ===== 触发设备状态通知（任务规范：低电量 + 离线）=====
      // 仅在"边沿变化"时通知：防止来回穿越（21→18→19→18）反复推送
      if (typeof battery === 'number' && prevBattery !== undefined) {
        const wasLow = (prevBattery as number) < 20;
        const isLow = battery < 20;
        if (!wasLow && isLow) {
          void notifyDeviceLowBattery({ battery });
        }
      }
      if (typeof isOnline === 'boolean' && prevIsOnline !== undefined) {
        if (prevIsOnline && !isOnline) {
          void notifyDeviceOffline();
        }
      }
    } else if (devices.length > 0) {
      const list = devices.map((d) => {
        const dd: any = { ...d };
        if (typeof isOnline === 'boolean') dd.isOnline = isOnline ? 1 : 0;
        if (typeof battery === 'number') dd.battery = Math.max(0, Math.min(100, battery));
        return dd;
      });
      set({ devices: list as DeviceListItem[], lastSyncTime: now });
      // 第一次为虚拟设备构建 currentDevice，让通知/预览也走边沿检测
      if ((typeof isOnline === 'boolean' && prevIsOnline !== undefined) ||
          (typeof battery === 'number' && prevBattery !== undefined)) {
        // 只在已有"上一次"的状态下才检测边沿
      }
    } else {
      // 兜底：构造一个 demo currentDevice，让模拟/通知可以工作
      const demo: DeviceDetail = {
        id: 0,
        deviceSn: 'DEMO-SN',
        deviceName: '小智机器人',
        childId: 0,
        isOnline: typeof isOnline === 'boolean' ? (isOnline ? 1 : 0) : 1,
        battery: typeof battery === 'number' ? Math.max(0, Math.min(100, battery)) : 80,
        status: 1,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      } as unknown as DeviceDetail;
      set({ currentDevice: demo, lastSyncTime: now });
      // 首次构造 demo，prev 为 undefined，直接触发通知
      if (typeof battery === 'number' && battery < 20) {
        void notifyDeviceLowBattery({ battery });
      }
      if (typeof isOnline === 'boolean' && !isOnline) {
        void notifyDeviceOffline();
      }
    }
  },

  /** 更新小智当前动作文案（由 device:activity 推送触发） */
  setDeviceActivity: (activity) => {
    set({ activity, activityUpdatedAt: Date.now() });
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

  // ============ 派生方法 ============
  /** 取当前主设备：优先 currentDevice，否则 devices 第一个 */
  getPrimaryDevice: () => {
    const { currentDevice, devices } = get();
    if (currentDevice) return currentDevice as unknown as DeviceListItem;
    return devices[0] ?? null;
  },

  /** 设备状态文案（基于后端字段派生） */
  getStatusText: () => {
    const { currentDevice, devices } = get();
    const dev = currentDevice ?? (devices[0] as unknown as DeviceDetail | undefined);
    if (!dev) return '还未绑定设备哦';
    const name = dev.deviceName || '小智机器人';
    const isOnline = dev.isOnline === 1;
    const status = dev.status;
    if (!isOnline || status === 3) return `${name} 暂时离线，等会儿再来聊吧 💤`;
    if (status === 2) return `${name} 暂时禁用中`;
    if (status === 4) return `${name} 正在升级 🔧`;
    if (typeof dev.battery === 'number' && dev.battery <= 20) {
      return `${name} 有点困了，该充电啦 🔋`;
    }
    return `${name} 正在陪孩子，精神饱满 ✨`;
  },

  /** 当前电量百分比（0-100）；无设备兜底 0 */
  getBatteryLevel: () => {
    const { currentDevice, devices } = get();
    const dev = currentDevice ?? (devices[0] as unknown as DeviceDetail | undefined);
    if (!dev || typeof dev.battery !== 'number') return 0;
    return Math.max(0, Math.min(100, dev.battery));
  },

  /** 电量进度环颜色：>50 绿 / 20-50 黄 / 其它红 */
  getBatteryColor: () => {
    const level = get().getBatteryLevel();
    if (level >= 50) return '#34C759';
    if (level >= 20) return '#FFB020';
    return '#FF4D4F';
  },
}));
