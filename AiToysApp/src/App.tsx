/**
 * App.tsx - 根组件示例
 *
 * 演示如何：
 * 1. 使用 ThemeProvider 包裹应用
 * 2. 处理 SplashScreen 防止白闪
 * 3. 在主题加载完成后渲染应用
 *
 * @author AiToys Team
 * @date 2026-08-12
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  ActivityIndicator,
} from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as SplashScreen from 'expo-splash-screen';
import * as SecureStore from 'expo-secure-store';

// ---- 主题系统 ----
import { ThemeProvider, useTheme, themes } from '@/contexts/ThemeContext';

// ---- 页面组件 ----
import ThemeSettingScreen from '@/components/ThemeSettingScreen';

// ============================================================
// 常量
// ============================================================

/** 是否自动隐藏启动画面（根据主题加载时机决定） */
const AUTO_HIDE_SPLASH = false; // 本示例手动控制

// ============================================================
// 导航类型
// ============================================================

export type RootStackParamList = {
  Home: undefined;
  ThemeSettings: undefined;
  // 可扩展其他页面...
};

const Stack = createNativeStackNavigator<RootStackParamList>();

// ============================================================
// 主应用组件（需要使用 useTheme）
// ============================================================

function AppContent() {
  const { theme, isReady, isLoading } = useTheme();

  if (isLoading) {
    // 主题加载中，保持启动画面
    return (
      <View style={[styles.loadingContainer, { backgroundColor: themes.light.background }]}>
        <StatusBar
          barStyle={themes.light.statusBarStyle}
          backgroundColor={themes.light.background}
        />
        <ActivityIndicator size="large" color={themes.light.primary} />
        <Text style={[styles.loadingText, { color: themes.light.textSecondary }]}>
          加载主题配置...
        </Text>
      </View>
    );
  }

  return (
    <NavigationContainer
      theme={{
        dark: theme.isDark,
        colors: {
          primary: theme.colors.primary,
          background: theme.colors.background,
          card: theme.colors.surface,
          text: theme.colors.text,
          border: theme.colors.border,
          notification: theme.colors.primary,
        },
        fonts: {
          regular: { fontFamily: 'System', fontWeight: '400' },
          medium: { fontFamily: 'System', fontWeight: '500' },
          bold: { fontFamily: 'System', fontWeight: '700' },
          heavy: { fontFamily: 'System', fontWeight: '900' },
        },
      }}
    >
      <StatusBar
        barStyle={theme.colors.statusBarStyle}
        backgroundColor={theme.colors.background}
      />
      <Stack.Navigator
        screenOptions={{
          headerShown: true,
          headerStyle: {
            backgroundColor: theme.colors.surface,
          },
          headerTintColor: theme.colors.text,
          headerTitleStyle: {
            fontWeight: '600',
          },
          contentStyle: {
            backgroundColor: theme.colors.background,
          },
        }}
      >
        <Stack.Screen
          name="Home"
          component={HomeScreen}
          options={{ title: '首页' }}
        />
        <Stack.Screen
          name="ThemeSettings"
          component={ThemeSettingScreen}
          options={{ title: '主题设置' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

// ============================================================
// 示例首页
// ============================================================

import { TouchableOpacity, ScrollView } from 'react-native';

function HomeScreen({ navigation }: { navigation: any }) {
  const { theme, mode, autoTimeConfig, setMode } = useTheme();

  return (
    <ScrollView
      style={[styles.screen, { backgroundColor: theme.colors.background }]}
      contentContainerStyle={styles.screenContent}
    >
      {/* 主题信息卡片 */}
      <View
        style={[
          styles.card,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
        ]}
      >
        <Text style={[styles.cardTitle, { color: theme.colors.text }]}>
          当前主题状态
        </Text>

        <View style={styles.infoRow}>
          <Text style={[styles.infoLabel, { color: theme.colors.textSecondary }]}>
            模式：
          </Text>
          <Text style={[styles.infoValue, { color: theme.colors.text }]}>
            {mode === 'system' && '跟随系统'}
            {mode === 'light' && '浅色模式'}
            {mode === 'dark' && '深色模式'}
            {mode === 'auto-time' && '按时间自动'}
          </Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={[styles.infoLabel, { color: theme.colors.textSecondary }]}>
            实际主题：
          </Text>
          <Text style={[styles.infoValue, { color: theme.colors.primary }]}>
            {theme.isDark ? '🌙 深色' : '☀️ 浅色'}
          </Text>
        </View>

        {mode === 'auto-time' && (
          <View style={styles.infoRow}>
            <Text style={[styles.infoLabel, { color: theme.colors.textSecondary }]}>
              切换时间：
            </Text>
            <Text style={[styles.infoValue, { color: theme.colors.text }]}>
              {autoTimeConfig.startHour}:00 浅色 / {autoTimeConfig.endHour}:00 深色
            </Text>
          </View>
        )}
      </View>

      {/* 快速切换演示 */}
      <View
        style={[
          styles.card,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
        ]}
      >
        <Text style={[styles.cardTitle, { color: theme.colors.text }]}>
          快速切换（演示用）
        </Text>
        <Text style={[styles.cardHint, { color: theme.colors.textSecondary }]}>
          点击下方按钮切换模式，实际应用中应通过设置页面操作
        </Text>

        <View style={styles.quickActions}>
          {(['system', 'light', 'dark', 'auto-time'] as const).map((m) => (
            <TouchableOpacity
              key={m}
              style={[
                styles.quickButton,
                {
                  backgroundColor: mode === m ? theme.colors.primary : theme.colors.background,
                  borderColor: theme.colors.border,
                },
              ]}
              onPress={() => setMode(m)}
            >
              <Text
                style={[
                  styles.quickButtonText,
                  { color: mode === m ? '#ffffff' : theme.colors.text },
                ]}
              >
                {m === 'system' && '系统'}
                {m === 'light' && '浅色'}
                {m === 'dark' && '深色'}
                {m === 'auto-time' && '自动'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* 跳转到设置页面 */}
      <TouchableOpacity
        style={[styles.settingButton, { backgroundColor: theme.colors.primary }]}
        onPress={() => navigation.navigate('ThemeSettings')}
      >
        <Text style={styles.settingButtonText}>打开主题设置页面</Text>
      </TouchableOpacity>

      {/* 颜色展示 */}
      <View
        style={[
          styles.card,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
        ]}
      >
        <Text style={[styles.cardTitle, { color: theme.colors.text }]}>
          主题色板
        </Text>

        <View style={styles.colorGrid}>
          {[
            { key: 'primary', label: '主色', color: theme.colors.primary },
            { key: 'primaryLight', label: '主色浅', color: theme.colors.primaryLight },
            { key: 'primaryDark', label: '主色深', color: theme.colors.primaryDark },
            { key: 'error', label: '错误', color: theme.colors.error },
            { key: 'success', label: '成功', color: theme.colors.success },
            { key: 'warning', label: '警告', color: theme.colors.warning },
            { key: 'info', label: '信息', color: theme.colors.info },
          ].map((item) => (
            <View key={item.key} style={styles.colorItem}>
              <View
                style={[styles.colorSwatch, { backgroundColor: item.color }]}
              />
              <Text style={[styles.colorLabel, { color: theme.colors.textSecondary }]}>
                {item.label}
              </Text>
            </View>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

// ============================================================
// 根组件 - 包含 SplashScreen 处理
// ============================================================

export default function App() {
  const [isAppReady, setIsAppReady] = useState(false);
  const [splashHidden, setSplashHidden] = useState(false);

  // ---- SplashScreen 处理 ----
  useEffect(() => {
    // 设置启动画面保持显示
    if (!splashHidden) {
      SplashScreen.preventAutoHideAsync().catch(() => {
        // Web 环境可能不支持，忽略错误
      });
    }
  }, [splashHidden]);

  // ---- 隐藏 SplashScreen ----
  const hideSplash = useCallback(async () => {
    if (splashHidden) return;

    try {
      await SplashScreen.hideAsync();
      setSplashHidden(true);
    } catch (error) {
      console.warn('[App] Failed to hide splash:', error);
      setSplashHidden(true);
    }
  }, [splashHidden]);

  // ---- 监听主题就绪状态 ----
  // 当 ThemeProvider 内部设置为 ready 后，AppContent 会开始渲染
  // 此时我们可以隐藏 SplashScreen
  useEffect(() => {
    if (isAppReady && !splashHidden) {
      // 短暂延迟确保 UI 已渲染，避免白闪
      const timer = setTimeout(() => {
        hideSplash();
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [isAppReady, splashHidden, hideSplash]);

  return (
    <SafeAreaProvider>
      <ThemeProvider manageSplashScreen={false}>
        {/* 等待主题初始化 */}
        <ThemeReadyGate onReady={() => setIsAppReady(true)} />
        {/* 应用内容 */}
        <AppContent />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

// ============================================================
// 辅助组件
// ============================================================

/**
 * 主题就绪门卫
 * 监听 ThemeProvider 初始化完成，然后通知父组件
 */
function ThemeReadyGate({
  onReady,
}: {
  onReady: () => void;
}) {
  const { isReady } = useTheme();

  useEffect(() => {
    if (isReady) {
      onReady();
    }
  }, [isReady, onReady]);

  return null;
}

// ============================================================
// 样式
// ============================================================

const styles = StyleSheet.create({
  // 加载页面
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 14,
  },

  // 页面
  screen: {
    flex: 1,
  },
  screenContent: {
    padding: 16,
    paddingBottom: 40,
  },

  // 卡片
  card: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  cardHint: {
    fontSize: 13,
    marginBottom: 16,
  },

  // 信息行
  infoRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  infoLabel: {
    fontSize: 14,
    width: 80,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '500',
    flex: 1,
  },

  // 快速操作
  quickActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  quickButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
  },
  quickButtonText: {
    fontSize: 14,
    fontWeight: '500',
  },

  // 设置按钮
  settingButton: {
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 16,
  },
  settingButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },

  // 颜色网格
  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  colorItem: {
    alignItems: 'center',
    width: 60,
  },
  colorSwatch: {
    width: 44,
    height: 44,
    borderRadius: 8,
    marginBottom: 4,
  },
  colorLabel: {
    fontSize: 11,
    textAlign: 'center',
  },
});

// ============================================================
// 备选：极简 App.tsx（直接让 ThemeProvider 管理 SplashScreen）
// ============================================================

/**
 * 如果你不需要在根组件处理其他初始化逻辑，可以使用这个简化版本：
 *
 * ```tsx
 * import { ThemeProvider } from '@/contexts/ThemeContext';
 * import { SafeAreaProvider } from 'react-native-safe-area-context';
 * import { NavigationContainer } from '@react-navigation/native';
 *
 * export default function App() {
 *   return (
 *     <SafeAreaProvider>
 *       <ThemeProvider manageSplashScreen={true}>
 *         <NavigationContainer>
 *           {/* 你的导航结构 */}
 *         </NavigationContainer>
 *       </ThemeProvider>
 *     </SafeAreaProvider>
 *   );
 * }
 * ```
 *
 * ThemeProvider 会自动在主题加载完成后隐藏 SplashScreen。
 */
