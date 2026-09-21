/**
 * 根布局
 *
 * 【重要】ThemeProvider 必须包裹全部内容
 * StatusBar 由 ThemeProvider 内部动态管理
 */

import { Stack } from 'expo-router';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useAuthStore } from '@/store';
import { AlertModal } from '@/components/alertModal';
import { ToastHost } from '@/components/common/toastHost';
import { CelebrationHost } from '@/components/common/celebrationHost';
import { DeviceRefreshHost } from '@/components/common/deviceRefreshHost';
import { NetworkBanner } from '@/components/common/networkBanner';
import { SyncBanner } from '@/components/common/syncBanner';
import { NotificationHost } from '@/services/notification/notificationHost';
import { DeviceWatcher } from '@/services/notification/deviceWatcher';
import { SyncHost } from '@/services/sync/syncHost';
import { ThemeProvider } from '@/contexts/themeContext';

// 全局 JS 错误兜底：把 unhandled rejection 转为 toast，不让 RN 闪退 App
// ⚠️ 不能从这里让 App 完全屏蔽报错，只在 non-fatal 时吞，fatal 仍交给原生
function installGlobalErrorGuard() {
  try {
    // Hermes 内部可启用 rejection tracker（不影响其他引擎）
    const hermesInternal: any = (globalThis as any).HermesInternal;
    const tracker = hermesInternal?.enablePromiseRejectionTracker;
    if (typeof tracker === 'function') {
      try {
        tracker({
          allRejections: true,
          onUnhandled: (_id: any, err: any) => {
            try {
              console.warn('[UnhandledRejection]', err?.message || err);
            } catch {}
          },
        });
      } catch {}
    }

    // 同步 JS 错误兜底（不影响红屏，只是 console.warn 留下痕迹）
    const originalHandler = (globalThis as any).ErrorUtils?.getGlobalHandler?.();
    if (originalHandler && (globalThis as any).ErrorUtils?.setGlobalHandler) {
      (globalThis as any).ErrorUtils.setGlobalHandler((err: any, isFatal?: boolean) => {
        try {
          if (!isFatal) {
            console.warn('[GlobalErrorGuard-nonfatal]', err?.message || err);
            return;
          }
        } catch {}
        try { originalHandler(err, isFatal); } catch {}
      });
    }
  } catch (e) {
    try { console.warn('[GlobalErrorGuard] install failed', e); } catch {}
  }
}
installGlobalErrorGuard();

function AuthInitializer({ children }: { children: React.ReactNode }) {
  const initialize = useAuthStore((state) => state.initialize);

  useEffect(() => {
    initialize();
  }, [initialize]);

  return <>{children}</>;
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        {/*
          【重要】ThemeProvider 必须包裹全部内容
          - StatusBar 由 ThemeProvider 内部动态管理
          - 所有子组件都可以通过 useTheme() 访问主题
        */}
        <ThemeProvider>
          <AuthInitializer>
            <Stack screenOptions={{ headerShown: false }} />
          </AuthInitializer>
          <AlertModal />
          <ToastHost />
          <NetworkBanner />
          <SyncBanner />
          <CelebrationHost />
          <DeviceWatcher />
          <DeviceRefreshHost />
          <NotificationHost />
          <SyncHost />
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
