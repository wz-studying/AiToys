/**
 * 根布局
 */

import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'react-native';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useAuthStore } from '@/store';
import { AlertModal } from '@/components/AlertModal';
import { ToastHost } from '@/components/common/ToastHost';

function AuthInitializer({ children }: { children: React.ReactNode }) {
  const initialize = useAuthStore((state) => state.initialize);

  useEffect(() => {
    initialize();
  }, [initialize]);

  return <>{children}</>;
}

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StatusBar style={colorScheme === 'dark' ? 'light' : 'auto'} />
      <AuthInitializer>
        <Stack screenOptions={{ headerShown: false }} />
      </AuthInitializer>
      <AlertModal />
      <ToastHost />
    </GestureHandlerRootView>
  );
}
