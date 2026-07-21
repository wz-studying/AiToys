/**
 * 根布局
 */

import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'react-native';
import { useEffect } from 'react';
import { useAuthStore } from '@/store';
import { AlertModal } from '@/components/AlertModal';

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
    <>
      <StatusBar style={colorScheme === 'dark' ? 'light' : 'auto'} />
      <AuthInitializer>
        <Stack screenOptions={{ headerShown: false }} />
      </AuthInitializer>
      <AlertModal />
    </>
  );
}
