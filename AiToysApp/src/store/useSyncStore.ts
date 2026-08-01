/**
 * 同步状态 Store
 *
 * 提供：
 *   - status: 'idle' | 'syncing' | 'success' | 'failed' | 'offline'
 *   - lastSyncAt: 最近一次成功同步的时间戳
 *   - error: 最近一次失败的错误信息
 *   - progress: 0-1，可选进度
 *
 * 同时提供：
 *   - refreshAll: 全局刷新（设备+习惯+对话+勋章）
 *   - lastRefreshAt: 最近一次主动刷新时间
 *
 * 用法（任何页面）：
 *   const { status, refreshAll } = useSyncStore();
 *   await refreshAll();
 */

import { create } from 'zustand';
import { deviceApi } from '@/api/device';
import { habitApi } from '@/api/habitApi';
import { dialogueStore } from '@/store/useDialogStore';

export type SyncStatus = 'idle' | 'syncing' | 'success' | 'failed' | 'offline';

interface SyncState {
  status: SyncStatus;
  lastSyncAt: number | null;
  lastRefreshAt: number | null;
  error: string | null;
  progress: number; // 0-1
  /** 是否正在主动刷新（区别于 ws 推送） */
  isRefreshing: boolean;

  setStatus: (status: SyncStatus, error?: string | null) => void;
  setProgress: (p: number) => void;
  setRefreshing: (v: boolean) => void;

  /** 全局刷新：拉取所有数据 */
  refreshAll: () => Promise<boolean>;
  /** 单独刷新某个模块 */
  refreshDevice: () => Promise<boolean>;
  refreshHabits: () => Promise<boolean>;
  refreshDialogues: () => Promise<boolean>;
}

const STORAGE_KEY_LAST = '@sync:lastSyncAt';

export const useSyncStore = create<SyncState>((set, get) => ({
  status: 'idle',
  lastSyncAt: null,
  lastRefreshAt: null,
  error: null,
  progress: 0,
  isRefreshing: false,

  setStatus: (status, error = null) => set({ status, error }),
  setProgress: (p) => set({ progress: p }),
  setRefreshing: (v) => set({ isRefreshing: v }),

  refreshDevice: async () => {
    try {
      const mod = require('@/store/useDeviceStoreV2');
      const { useDeviceStore } = mod;
      const data = await deviceApi.getDevices();
      const first = data?.items?.[0];
      if (first) {
        const battery = first.battery ?? useDeviceStore.getState().batteryLevel;
        const status = first.isOnline ? 'online' : 'offline';
        useDeviceStore.getState().setDeviceStatus(status, battery);
      }
      return true;
    } catch (e: any) {
      console.warn('[sync] refreshDevice failed:', e?.message);
      return false;
    }
  },

  refreshHabits: async () => {
    try {
      const data = await habitApi.list?.().catch(() => null);
      if (data?.items) {
        const mod = require('@/store/useHabitStore');
        if (mod?.useHabitStore?.getState()?.setHabits) {
          mod.useHabitStore.getState().setHabits(data.items);
        }
      }
      return true;
    } catch (e: any) {
      console.warn('[sync] refreshHabits failed:', e?.message);
      return false;
    }
  },

  refreshDialogues: async () => {
    try {
      // 实际项目根据 chatApi.list()
      const data = await require('@/api/aiChat').aiChatApi?.list?.().catch(() => null);
      if (data?.items) {
        dialogueStore.setState({ dialogues: data.items });
      }
      return true;
    } catch (e: any) {
      console.warn('[sync] refreshDialogues failed:', e?.message);
      return false;
    }
  },

  refreshAll: async () => {
    if (get().isRefreshing) return false;
    set({ isRefreshing: true, status: 'syncing', error: null, progress: 0 });

    const tasks = [
      { name: 'device', fn: () => get().refreshDevice(), weight: 0.3 },
      { name: 'habit', fn: () => get().refreshHabits(), weight: 0.5 },
      { name: 'dialogue', fn: () => get().refreshDialogues(), weight: 0.2 },
    ];

    let failed = 0;
    let done = 0;
    const totalWeight = tasks.reduce((s, t) => s + t.weight, 0);

    await Promise.all(
      tasks.map(async (t) => {
        try {
          const ok = await t.fn();
          if (!ok) failed += 1;
        } catch {
          failed += 1;
        } finally {
          done += 1;
          set({ progress: Math.min(1, (done * totalWeight) / tasks.length) });
        }
      }),
    );

    const now = Date.now();
    const ok = failed === 0;
    set({
      isRefreshing: false,
      status: ok ? 'success' : 'failed',
      lastSyncAt: now,
      lastRefreshAt: now,
      error: ok ? null : '部分模块刷新失败',
      progress: 1,
    });

    // 3s 后自动回到 idle
    setTimeout(() => {
      if (Date.now() - get().lastSyncAt! >= 2900) {
        set({ status: 'idle', progress: 0 });
      }
    }, 3000);

    return ok;
  },
}));

// 持久化最近同步时间
// 注意：在 Web SSR (expo-router-server) 下访问 window/localStorage 会被绕过，
// 而 AsyncStorage 的 web polyfill 会 lazy-bind window，因此这里只懒加载 + 幂等。
if (typeof window !== 'undefined') {
  try {
    const AsyncStorage = require('@react-native-async-storage/async-storage').default;
    AsyncStorage.getItem(STORAGE_KEY_LAST).then((v: string | null) => {
      if (v) useSyncStore.setState({ lastSyncAt: parseInt(v, 10) });
    });
    useSyncStore.subscribe((state) => {
      if (state.lastSyncAt) {
        AsyncStorage.setItem(STORAGE_KEY_LAST, String(state.lastSyncAt)).catch(() => {});
      }
    });
  } catch (_e) {
    // 静默
  }
}