/**
 * ThemeContext - 完整的主题上下文系统
 *
 * 功能特性：
 * 1. 四态主题模式：light | dark | system | auto-time
 * 2. expo-secure-store 持久化存储
 * 3. 自动时间切换逻辑（startHour ~ endHour 浅色，其余深色）
 * 4. system 模式跟随系统，实时响应 Appearance 变化
 * 5. 防止 SplashScreen 白闪
 * 6. 内存安全（卸载清理定时器和监听器）
 *
 * @author AiToys Team
 * @date 2026-08-12
 */

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
  ReactNode,
} from 'react';
import {
  Appearance,
  ColorSchemeName,
  AppState,
  AppStateStatus,
  Platform,
  StatusBar,
  StyleSheet,
  View,
  Text,
  ActivityIndicator,
} from 'react-native';
import * as SecureStore from 'expo-secure-store';
import * as SplashScreen from 'expo-splash-screen';

// ============================================================
// TypeScript 类型定义
// ============================================================

/** 主题模式枚举 */
export type ThemeMode = 'light' | 'dark' | 'system' | 'auto-time';

/** 实际生效的主题 */
export type RealTheme = 'light' | 'dark';

/** 主题配置结构 */
export interface ThemeConfig {
  mode: ThemeMode;
  /** 深色开始小时 (0-23)，例：20 表示晚上 20:00 开始深色 */
  darkStartHour: number;
  /** 浅色开始小时 (0-23)，例：6 表示早上 06:00 开始浅色 */
  lightStartHour: number;
}

/** Material Design 标准配色 */
export interface ThemeColors {
  /** 页面背景 */
  background: string;
  /** 页面背景变体（用于某些页面的特殊背景色） */
  page: string;
  /** 卡片/容器背景 */
  surface: string;
  /** 主色调 */
  primary: string;
  /** 主色浅变体 */
  primaryLight: string;
  /** 主色深变体 */
  primaryDark: string;
  /** 正文文字 */
  text: string;
  /** 次要文字 */
  textSecondary: string;
  /** 占位符/禁用文字 */
  textTertiary: string;
  /** 边框/分割线 */
  border: string;
  /** 错误色 */
  error: string;
  /** 成功色 */
  success: string;
  /** 警告色 */
  warning: string;
  /** 信息色 */
  info: string;
  /** StatusBar 文字色 */
  statusBarStyle: 'light-content' | 'dark-content';
}

/** 完整主题对象 */
export interface Theme {
  colors: ThemeColors;
  realTheme: RealTheme;
  mode: ThemeMode;
  isDark: boolean;
}

/** ThemeContext 提供的值类型（与 contextValue 运行时完全一致） */
export interface ThemeContextValue {
  /** 当前主题对象 + 颜色 */
  theme: Theme;
  /** 实际生效的主题（light | dark） */
  realTheme: RealTheme;
  /** 当前模式 */
  mode: ThemeMode;
  /** 是否加载中 */
  isLoading: boolean;
  /** 是否初始化完成 */
  isReady: boolean;
  /** 是否深色模式 */
  isDark: boolean;
  /** 自动时间配置 */
  autoTimeConfig: {
    startHour: number;
    endHour: number;
  };
  /** 修改模式 */
  setMode: (mode: ThemeMode) => Promise<void>;
  /** 更新自动时间配置 */
  setAutoTimeConfig: (darkStartHour: number, lightStartHour: number) => Promise<void>;
  /** 手动刷新主题（用于外部触发） */
  refreshTheme: () => void;
}

// ============================================================
// 存储适配器（平台兼容层）
// ============================================================

/** 是否为 Web 环境 */
const isWeb = Platform.OS === 'web';

/**
 * Web 环境 localStorage 适配器
 * 提供与 SecureStore.getItemAsync/setItemAsync 相同的 Promise API
 */
const webStorage = {
  async getItemAsync(key: string): Promise<string | null> {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  async setItemAsync(key: string, value: string): Promise<void> {
    try {
      localStorage.setItem(key, value);
    } catch (error) {
      console.warn('[ThemeContext] localStorage.setItem failed:', error);
    }
  },
};

/**
 * 统一存储 API
 * - iOS/Android: 使用 expo-secure-store
 * - Web: 使用 localStorage（无法加密但 API 一致）
 */
const storage = {
  async getItemAsync(key: string): Promise<string | null> {
    if (isWeb) {
      return webStorage.getItemAsync(key);
    }
    return SecureStore.getItemAsync(key);
  },
  async setItemAsync(key: string, value: string): Promise<void> {
    if (isWeb) {
      return webStorage.setItemAsync(key, value);
    }
    return SecureStore.setItemAsync(key, value);
  },
};

// ============================================================
// 常量定义
// ============================================================

/** SecureStore 存储键 */
const STORAGE_KEYS = {
  THEME_MODE: 'app_theme_mode',
  AUTO_TIME_START: 'app_auto_time_start_hour',
  AUTO_TIME_END: 'app_auto_time_end_hour',
} as const;

/** 默认配置 */
const DEFAULT_CONFIG: ThemeConfig = {
  mode: 'system',
  darkStartHour: 20,
  lightStartHour: 6,
};

/** 浅色模式时间间隔检测频率（毫秒） */
const AUTO_TIME_CHECK_INTERVAL = 60 * 1000; // 60秒

// ============================================================
// Material Design 标准配色
// ============================================================

export const themes: Record<RealTheme, ThemeColors> = {
  light: {
    background: '#ffffff',
    page: '#FAF8F5',
    surface: '#f5f5f5',
    primary: '#2563eb',
    primaryLight: '#dbeafe',
    primaryDark: '#1d4ed8',
    text: '#1a1a1a',
    textSecondary: '#666666',
    textTertiary: '#999999',
    border: '#e5e5e5',
    error: '#dc2626',
    success: '#16a34a',
    warning: '#f59e0b',
    info: '#0ea5e9',
    statusBarStyle: 'dark-content',
  },
  dark: {
    background: '#121212',
    page: '#0F0F0F',
    surface: '#1e1e1e',
    primary: '#3b82f6',
    primaryLight: '#1e3a5f',
    primaryDark: '#60a5fa',
    text: '#f1f1f1',
    textSecondary: '#a1a1a1',
    textTertiary: '#666666',
    border: '#333333',
    error: '#f87171',
    success: '#4ade80',
    warning: '#fbbf24',
    info: '#38bdf8',
    statusBarStyle: 'light-content',
  },
};

// ============================================================
// Context 创建
// ============================================================

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

// ============================================================
// 核心逻辑函数
// ============================================================

/**
 * 根据系统主题和配置计算实际生效主题
 */
function calculateRealTheme(
  mode: ThemeMode,
  systemColorScheme: ColorSchemeName,
  currentHour: number,
  startHour: number,
  endHour: number
): RealTheme {
  switch (mode) {
    case 'light':
      return 'light';

    case 'dark':
      return 'dark';

    case 'system': {
      // 跟随系统，系统为空时降级为 light
      const systemTheme = (systemColorScheme ?? 'light') as RealTheme;
      return systemTheme;
    }

    case 'auto-time': {
      // auto-time 模式：[startHour, endHour) 为浅色，其余为深色
      // 例如 startHour=7, endHour=19 表示 7:00-18:59 为浅色，19:00-次日6:59 为深色
      if (currentHour >= startHour && currentHour < endHour) {
        return 'light';
      }
      return 'dark';
    }

    default:
      return 'light';
  }
}

/**
 * 获取当前小时（0-23）
 */
function getCurrentHour(): number {
  return new Date().getHours();
}

/**
 * 验证小时值是否有效
 */
function isValidHour(hour: number): boolean {
  return Number.isInteger(hour) && hour >= 0 && hour <= 23;
}

/**
 * 安全解析数字，非法时返回默认值
 */
function safeParseHour(value: unknown, defaultValue: number): number {
  const parsed = typeof value === 'string' ? parseInt(value, 10) : Number(value);
  return isValidHour(parsed) ? parsed : defaultValue;
}

// ============================================================
// ThemeProvider 组件
// ============================================================

interface ThemeProviderProps {
  children: ReactNode;
  /** 启动画面是否手动控制，默认为 true */
  manageSplashScreen?: boolean;
}

/**
 * 主题上下文提供者
 *
 * 功能：
 * 1. 初始化主题配置（从 SecureStore 读取）
 * 2. 监听系统主题变化（system 模式）
 * 3. 管理自动时间切换定时器（auto-time 模式）
 * 4. 提供全局主题上下文
 * 5. 处理 SplashScreen 防止白闪
 */
export function ThemeProvider({
  children,
  manageSplashScreen = true,
}: ThemeProviderProps) {
  // ---- 状态 ----
  const [config, setConfig] = useState<ThemeConfig>(DEFAULT_CONFIG);
  const [isLoading, setIsLoading] = useState(true);
  const [isReady, setIsReady] = useState(false);
  const [systemColorScheme, setSystemColorScheme] = useState<ColorSchemeName>(
    Appearance.getColorScheme()
  );
  const [realTheme, setRealTheme] = useState<RealTheme>('light');

  // ---- Refs ----
  /** 自动时间检测定时器 */
  const autoTimeTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  /** App 状态监听 */
  const appStateRef = useRef<AppStateStatus>(AppState.currentState);
  /** 当前配置快照（用于定时器回调） */
  const configSnapshotRef = useRef(config);
  /** 是否已安装 Appearance 监听 */
  const hasAppearanceListenerRef = useRef(false);

  // 保持 configSnapshotRef 同步
  useEffect(() => {
    configSnapshotRef.current = config;
  }, [config]);

  // ---- 计算当前小时 ----
  const currentHour = useMemo(() => getCurrentHour(), [realTheme]);

  // ============================================================
  // 主题计算逻辑
  // ============================================================

  const computeRealTheme = useCallback(() => {
    const { mode, darkStartHour, lightStartHour } = configSnapshotRef.current;
    const hour = getCurrentHour();
    return calculateRealTheme(
      mode,
      systemColorScheme,
      hour,
      darkStartHour,
      lightStartHour
    );
  }, [systemColorScheme]);

  // ============================================================
  // 持久化存储操作
  // ============================================================

  /**
   * 从存储加载主题配置
   */
  const loadConfig = useCallback(async (): Promise<ThemeConfig> => {
    try {
      const [modeStr, startStr, endStr] = await Promise.all([
        storage.getItemAsync(STORAGE_KEYS.THEME_MODE),
        storage.getItemAsync(STORAGE_KEYS.AUTO_TIME_START),
        storage.getItemAsync(STORAGE_KEYS.AUTO_TIME_END),
      ]);

      return {
        mode: (modeStr as ThemeMode) || DEFAULT_CONFIG.mode,
        darkStartHour: safeParseHour(startStr, DEFAULT_CONFIG.darkStartHour),
        lightStartHour: safeParseHour(endStr, DEFAULT_CONFIG.lightStartHour),
      };
    } catch (error) {
      console.error('[ThemeContext] Failed to load config:', error);
      return DEFAULT_CONFIG;
    }
  }, []);

  /**
   * 保存主题模式到存储
   */
  const saveMode = useCallback(async (mode: ThemeMode): Promise<void> => {
    try {
      await storage.setItemAsync(STORAGE_KEYS.THEME_MODE, mode);
    } catch (error) {
      console.error('[ThemeContext] Failed to save mode:', error);
    }
  }, []);

  /**
   * 保存自动时间配置到存储
   */
  const saveAutoTimeConfig = useCallback(
    async (startHour: number, endHour: number): Promise<void> => {
      try {
        await Promise.all([
          storage.setItemAsync(
            STORAGE_KEYS.AUTO_TIME_START,
            String(startHour)
          ),
          storage.setItemAsync(STORAGE_KEYS.AUTO_TIME_END, String(endHour)),
        ]);
      } catch (error) {
        console.error('[ThemeContext] Failed to save auto-time config:', error);
      }
    },
    []
  );

  // ============================================================
  // 初始化
  // ============================================================

  useEffect(() => {
    let isMounted = true;

    async function initialize() {
      try {
        // 1. 读取持久化配置
        const loadedConfig = await loadConfig();

        if (!isMounted) return;

        // 2. 设置状态
        setConfig(loadedConfig);
        configSnapshotRef.current = loadedConfig;

        // 3. 计算初始主题
        const initialTheme = calculateRealTheme(
          loadedConfig.mode,
          Appearance.getColorScheme(),
          getCurrentHour(),
          loadedConfig.darkStartHour,
          loadedConfig.lightStartHour
        );
        setRealTheme(initialTheme);

        // 4. 标记加载完成
        setIsLoading(false);
        setIsReady(true);

        // 5. 隐藏启动画面（如果在管理）
        if (manageSplashScreen) {
          await SplashScreen.hideAsync();
        }
      } catch (error) {
        console.error('[ThemeContext] Initialization failed:', error);
        if (isMounted) {
          setIsLoading(false);
          setIsReady(true);
          if (manageSplashScreen) {
            await SplashScreen.hideAsync();
          }
        }
      }
    }

    initialize();

    return () => {
      isMounted = false;
    };
  }, [loadConfig, manageSplashScreen]);

  // ============================================================
  // 系统主题监听（system 模式）
  // ============================================================

  useEffect(() => {
    // 避免重复安装监听
    if (hasAppearanceListenerRef.current) return;

    const subscription = Appearance.addChangeListener(({ colorScheme }) => {
      setSystemColorScheme(colorScheme);
    });

    hasAppearanceListenerRef.current = true;

    return () => {
      subscription.remove();
      hasAppearanceListenerRef.current = false;
    };
  }, []);

  // ============================================================
  // 主题重算（响应配置/系统主题变化）
  // ============================================================

  useEffect(() => {
    // 仅在初始化完成后处理
    if (!isReady) return;

    const newTheme = computeRealTheme();
    setRealTheme((prev) => (prev !== newTheme ? newTheme : prev));
  }, [config.mode, config.darkStartHour, config.lightStartHour, systemColorScheme, isReady, computeRealTheme]);

  // ============================================================
  // auto-time 模式定时器（App 前台活跃时每60秒检测）
  // ============================================================

  useEffect(() => {
    // 仅在初始化完成且为 auto-time 模式时启用
    if (!isReady || config.mode !== 'auto-time') {
      // 清除定时器
      if (autoTimeTimerRef.current) {
        clearInterval(autoTimeTimerRef.current);
        autoTimeTimerRef.current = null;
      }
      return;
    }

    // 初始检测
    const initialTheme = computeRealTheme();
    setRealTheme(initialTheme);

    // 设置定时器
    autoTimeTimerRef.current = setInterval(() => {
      const newTheme = calculateRealTheme(
        configSnapshotRef.current.mode,
        Appearance.getColorScheme(),
        getCurrentHour(),
        configSnapshotRef.current.darkStartHour,
        configSnapshotRef.current.lightStartHour
      );
      setRealTheme((prev) => (prev !== newTheme ? newTheme : prev));
    }, AUTO_TIME_CHECK_INTERVAL);

    // App 状态监听（切后台清除定时器）
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      if (
        appStateRef.current.match(/active/) &&
        nextAppState.match(/inactive|background/)
      ) {
        // 切到后台，清除定时器
        if (autoTimeTimerRef.current) {
          clearInterval(autoTimeTimerRef.current);
          autoTimeTimerRef.current = null;
        }
      } else if (
        appStateRef.current.match(/inactive|background/) &&
        nextAppState === 'active'
      ) {
        // 切回前台，重新计算主题并启动定时器
        if (configSnapshotRef.current.mode === 'auto-time') {
          const currentTheme = computeRealTheme();
          setRealTheme(currentTheme);

          autoTimeTimerRef.current = setInterval(() => {
            const newTheme = calculateRealTheme(
              configSnapshotRef.current.mode,
              Appearance.getColorScheme(),
              getCurrentHour(),
              configSnapshotRef.current.darkStartHour,
              configSnapshotRef.current.lightStartHour
            );
            setRealTheme((prev) => (prev !== newTheme ? newTheme : prev));
          }, AUTO_TIME_CHECK_INTERVAL);
        }
      }
      appStateRef.current = nextAppState;
    };

    const appStateSubscription = AppState.addEventListener(
      'change',
      handleAppStateChange
    );

    return () => {
      // 组件卸载清理
      if (autoTimeTimerRef.current) {
        clearInterval(autoTimeTimerRef.current);
        autoTimeTimerRef.current = null;
      }
      appStateSubscription.remove();
    };
  }, [isReady, config.mode]);

  // ============================================================
  // Context 值
  // ============================================================

  const contextValue = useMemo<ThemeContextValue>(() => {
    const theme: Theme = {
      colors: themes[realTheme],
      realTheme,
      mode: config.mode,
      isDark: realTheme === 'dark',
    };

    return {
      theme,
      realTheme,
      mode: config.mode,
      isLoading,
      isReady,
      isDark: realTheme === 'dark',
      autoTimeConfig: {
        startHour: config.darkStartHour,
        endHour: config.lightStartHour,
      },
      setMode: async (mode: ThemeMode) => {
        await saveMode(mode);
        setConfig((prev) => ({ ...prev, mode }));
      },
      setAutoTimeConfig: async (darkStartHour: number, lightStartHour: number) => {
        // 验证并回退非法值
        const validDark = isValidHour(darkStartHour) ? darkStartHour : DEFAULT_CONFIG.darkStartHour;
        const validLight = isValidHour(lightStartHour) ? lightStartHour : DEFAULT_CONFIG.lightStartHour;

        await saveAutoTimeConfig(validDark, validLight);
        setConfig((prev) => ({
          ...prev,
          darkStartHour: validDark,
          lightStartHour: validLight,
        }));
      },
      refreshTheme: () => {
        const newTheme = computeRealTheme();
        setRealTheme(newTheme);
      },
    };
  }, [
    realTheme,
    config.mode,
    config.darkStartHour,
    config.lightStartHour,
    isLoading,
    isReady,
    saveMode,
    saveAutoTimeConfig,
    computeRealTheme,
  ]);

  // ============================================================
  // 渲染
  // ============================================================

  // 加载中显示
  if (isLoading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: themes.light.background }]}>
        <StatusBar
          barStyle={themes.light.statusBarStyle}
          backgroundColor={themes.light.background}
        />
        <ActivityIndicator size="large" color={themes.light.primary} />
      </View>
    );
  }

  return (
    <ThemeContext.Provider value={contextValue}>
      {/* 动态 StatusBar */}
      <StatusBar
        barStyle={themes[realTheme].statusBarStyle}
        backgroundColor={themes[realTheme].background}
      />
      {children}
    </ThemeContext.Provider>
  );
}

// ============================================================
// useTheme Hook
// ============================================================

/**
 * 使用主题上下文的 Hook
 *
 * @example
 * ```tsx
 * function MyComponent() {
 *   const { theme, isDark, setMode } = useTheme();
 *   return <View style={{ backgroundColor: theme.colors.background }} />;
 * }
 * ```
 */
export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);

  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }

  return context;
}

// ============================================================
  // 辅助工具函数
// ============================================================

/**
 * 获取主题色的辅助函数（用于需要直接访问颜色的场景）
 */
export function getThemeColor<K extends keyof ThemeColors>(
  theme: Theme,
  colorKey: K
): ThemeColors[K] {
  return theme.colors[colorKey];
}

/**
 * 主题切换动画辅助（配合 Reanimated 使用）
 */
export function getThemeTransition(targetTheme: RealTheme): Record<string, string> {
  return {
    backgroundColor: themes[targetTheme].background,
    borderColor: themes[targetTheme].border,
  };
}

// ============================================================
// 样式
// ============================================================

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

// ============================================================
// 导出
// ============================================================

export default ThemeContext;
