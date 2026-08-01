/**
 * 网络状态 Hook
 *
 * 提供：
 *   - isOnline: 当前是否在线
 *   - type: 网络类型 (wifi/cellular/none/unknown)
 *   - dismissOffline: 手动关闭断网提示条（一次会话内有效）
 *   - resetDismiss: 重置关闭标记（恢复网络时调用）
 *
 * 兼容性处理：未安装 @react-native-community/netinfo 时
 * 退化为 navigator.onLine（Web）和简单的 API 检查。
 */

import { useEffect, useState, useCallback } from 'react';
import { Platform } from 'react-native';

// 尝试加载 NetInfo，缺失时使用降级方案
let NetInfo: any = null;
try {
  NetInfo = require('@react-native-community/netinfo').default;
} catch (_e) {
  NetInfo = null;
}

export interface NetworkState {
  isOnline: boolean;
  type: 'wifi' | 'cellular' | 'none' | 'unknown';
  dismissOffline: boolean; // 用户手动关闭本次提示
}

let manualDismiss = false;

export function useNetworkStatus(): NetworkState {
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [type, setType] = useState<NetworkState['type']>('unknown');

  useEffect(() => {
    // ============ 降级方案：纯 Web 端 ============
    // SSR 阶段不挂载（window 不存在）
    if (!NetInfo) {
      if (
        Platform.OS === 'web' &&
        typeof window !== 'undefined' &&
        typeof navigator !== 'undefined'
      ) {
        setIsOnline(navigator.onLine);
        const handleOnline = () => {
          manualDismiss = false;
          setIsOnline(true);
        };
        const handleOffline = () => setIsOnline(false);
        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);
        return () => {
          window.removeEventListener('online', handleOnline);
          window.removeEventListener('offline', handleOffline);
        };
      }
      // 移动端无 NetInfo：假定在线
      setIsOnline(true);
      return;
    }

    // ============ 正常方案：NetInfo ============
    const unsubscribe = NetInfo.addEventListener((state: any) => {
      const online = !!(state.isConnected && state.isInternetReachable !== false);
      setIsOnline(online);
      const t = state.type || 'unknown';
      if (t === 'wifi' || t === 'cellular') {
        setType(t);
      } else if (!online) {
        setType('none');
      } else {
        setType('unknown');
      }

      // 恢复在线 → 重置关闭标记
      if (online) manualDismiss = false;
    });

    return unsubscribe;
  }, []);

  return {
    isOnline,
    type,
    dismissOffline: manualDismiss,
  };
}

export function dismissOfflineBanner() {
  manualDismiss = true;
}

export function resetOfflineBanner() {
  manualDismiss = false;
}