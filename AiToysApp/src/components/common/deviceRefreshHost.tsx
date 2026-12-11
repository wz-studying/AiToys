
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
