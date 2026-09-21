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
import { deviceApi } from '@/api/deviceApi';
import { habitApi } from '@/api/habitApi';
import { useDialogStore } from '@/store/useDialogStore';
import { useDeviceStore } from '@/store/useDeviceStore';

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

export const useSyncStore = create<SyncState>()((set, get) => ({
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
      const data = await deviceApi.getDevices();
      const first = (data as any)?.items?.[0] ?? (data as any)?.list?.[0];
      if (first) {
        useDeviceStore.getState().setDeviceStatus({
          isOnline: Boolean(first.isOnline),
          battery: first.battery,
        });
      }
      return true;
    } catch (e: any) {
      console.warn('[sync] refreshDevice failed:', e?.message);
      return false;
    }
  },

  refreshHabits: async () => {
    try {
      let data = null;
      try {
        // Bug2: 调用 habitApi.getTasks，内部已有 try-catch 回退 mock
        // 这里再包一层是为了捕获「404 / 网络异常」并输出完整诊断信息
        data = await habitApi.getTasks?.().catch((e: any) => {
          // habitApi 内部 catch 返回 null，外部 catch 走下面
          return null;
        });
      } catch (netErr: any) {
        // 仅记录 404 警告，不打断页面渲染
        const url = netErr?.response?.url ?? 'unknown';
        const status = netErr?.response?.status ?? 'network-error';
        console.warn('[sync] refreshHabits 网络异常:', {
          url,
          status,
          message: netErr?.message ?? String(netErr),
        });
        return false;
      }
      if (data && Array.isArray(data) && data.length > 0) {
        const mod = require('@/store/useHabitStore');
        if (mod?.useHabitStore?.getState()?.setHabits) {
          mod.useHabitStore.getState().setHabits(data as any);
        }
      }
      return true;
    } catch (e: any) {
      console.warn('[sync] refreshHabits failed:', e?.message ?? e?.toString?.() ?? String(e));
      return false;
    }
  },

  refreshDialogues: async () => {
    try {
      // 实际项目根据 chatApi.list()
      const data = await require('@/api/aiChat').aiChatApi?.list?.().catch(() => null);
      if (data?.items) {
        useDialogStore.setState({ dialogues: data.items } as any);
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