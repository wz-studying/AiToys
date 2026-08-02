/**
 * DeviceRefreshHost
 *
 * 监听 AppState 变化，App 从后台切回前台时自动刷新设备状态。
 * 在 app/_layout.tsx 根挂载一次。
 *
 * 行为：
 *  - 'active'（前台）→ 调用 useDeviceStore.refreshDeviceStatus()
 *  - 该方法本身有 isRefreshing 防抖
 *  - 'background'（后台）→ 不做操作
 *
 * 视觉反馈由设备状态卡（成长 Tab）配合 lastSyncTime + isRefreshing 字段实现。
 */

import { useEffect } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { useDeviceStore } from '@/store/useDeviceStore';

export function DeviceRefreshHost() {
  useEffect(() => {
    const handler = (state: AppStateStatus) => {
      if (state !== 'active') return;
      // 切到前台时刷新设备状态（带防抖）
      useDeviceStore.getState().refreshDeviceStatus().catch(() => {});
    };
    const sub = AppState.addEventListener('change', handler);
    // 首次挂载时也刷新一次
    useDeviceStore.getState().refreshDeviceStatus().catch(() => {});
    return () => sub.remove();
  }, []);

  return null;
}

export default DeviceRefreshHost;
