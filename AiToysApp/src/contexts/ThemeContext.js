/**
 * ThemeContext.js - 完整的主题上下文系统（重构版）
 *
 * 设计要点：
 * 1. 单一配置对象 themeConfig：{ mode, autoTimeSwitch, darkStartHour, lightStartHour }
 * 2. 启动时同步读取 localStorage.getItem('themeConfig')：
 *    - 不为 null → JSON.parse 解析 → 作为 useState 初始值
 *    - 为 null   → 写入默认配置对象 → 再作为 useState 初始值
 * 3. 修改函数只负责更新 state（拷贝 → setState），副作用（持久化）由
 *    useEffect([themeConfig]) 统一处理，避免在 setState updater 内执行副作用。
 * 4. effectiveTheme 直接读取入参 themeConfig，不通过 ref，保证依赖与读取变量一致。
 * 5. system 模式使用 window.matchMedia 监听系统深浅色变更（带 typeof window 守卫）。
 * 6. autoTimeSwitch=true 时使用 setInterval 分钟级轮询。
 *
 * ⚠️ 平台说明：
 * - Web 环境：localStorage（当前实现）
 * - RN 真机：需要把 localStorage 替换为 AsyncStorage，本文件已标注替换点
 *
 * ============================================================
 * 【重要】ThemeProvider 必须包裹应用根布局全部内容
 * 正确示例（_layout.tsx）：
 * ============================================================
 *
 * import { ThemeProvider } from '@/contexts/ThemeContext';
 *
 * export default function RootLayout() {
 *   return (
 *     <GestureHandlerRootView>
 *       <SafeAreaProvider>
 *         <ThemeProvider>
 *           <AuthInitializer>
 *             <Stack />
 *           </AuthInitializer>
 *           <AlertModal />
 *         </ThemeProvider>
 *       </SafeAreaProvider>
 *     </GestureHandlerRootView>
 *   );
 * }
 *
 * ⚠️ 根布局不要写 StatusBar，交给 ThemeContext 内部管理
 *
 * ============================================================
 * 【重要】使用 useTheme 示例
 * ============================================================
 *
 * import { useTheme } from '@/contexts/ThemeContext';
 *
 * function MyComponent() {
 *   const { theme, effectiveTheme, themeConfig, updateThemeConfig } = useTheme();
 *
 *   // 业务组件只读 effectiveTheme（实际生效），样式全部从 theme.colors 取
 *   return (
 *     <View style={{ backgroundColor: theme.colors.background }}>
 *       <Text style={{ color: theme.colors.text }}>Hello</Text>
 *     </View>
 *   );
 * }
 *
 * 设置页面示例（直接使用 updateThemeConfig 修改）：
 *   updateThemeConfig({ mode: 'light' })
 *   updateThemeConfig({ mode: 'dark' })
 *   updateThemeConfig({ mode: 'system' })
 *   updateThemeConfig({ autoTimeSwitch: true })
 *   updateThemeConfig({ darkStartHour: 20, lightStartHour: 6 })
 *
 * ============================================================
 * 排错检查清单：
 * ============================================================
 * 1. 控制台查看日志，确认打印 [ThemeContext] themeConfig.mode 变化
 * 2. ThemeProvider 必须包裹整个应用，SettingThemePage 必须在 Provider 内部
 * 3. 业务页面颜色全部读取 theme.colors，禁止写死 #xxx 颜色
 * 4. 真机环境需要替换 localStorage → AsyncStorage（标记在 STORAGE 注释中）
 *
 * @author AiToys Team
 * @date 2026-08-13
 */

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from 'react';
import {
  Appearance,
  Platform,
  StatusBar,
  StyleSheet,
  View,
  ActivityIndicator,
} from 'react-native';

// ============================================================
// 存储配置
// ============================================================

/**
 * localStorage 键名
 * ⚠️ RN 真机环境需要把下方所有 localStorage 调用替换为 AsyncStorage：
 *     import AsyncStorage from '@react-native-async-storage/async-storage';
 *     get  → const v = await AsyncStorage.getItem(STORAGE_KEY.themeConfig)
 *     set  → await AsyncStorage.setItem(STORAGE_KEY.themeConfig, JSON.stringify(cfg))
 */
const STORAGE_KEY = {
  themeConfig: 'themeConfig',
};

/**
 * 默认配置对象
 */
const DEFAULT_THEME_CONFIG = {
  mode: 'system',          // 'system' | 'light' | 'dark'
  autoTimeSwitch: false,   // 是否启用自定义时间自动切换
  darkStartHour: 20,       // 深色开始小时（24h制，0-23）
  lightStartHour: 6,       // 浅色开始小时（24h制，0-23）
};

/**
 * 同步读取初始配置（用于 useState 初始值，**必须同步**）
 * - localStorage 读到字符串 → JSON.parse
 * - 读不到 → 写入默认配置，返回默认配置
 *
 * ⚠️ RN 真机环境：此函数需改为 async，并通过 useEffect 写入 state
 */
function readInitialThemeConfig() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY.themeConfig);
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      // 合并默认值，保证缺失字段也有兜底
      return { ...DEFAULT_THEME_CONFIG, ...parsed };
    }
  } catch (error) {
    console.warn('[ThemeContext] localStorage.getItem 解析失败，使用默认配置:', error);
  }
  // 读不到 / 解析失败 → 写入默认配置
  try {
    localStorage.setItem(STORAGE_KEY.themeConfig, JSON.stringify(DEFAULT_THEME_CONFIG));
  } catch (error) {
    console.warn('[ThemeContext] localStorage.setItem 默认配置失败:', error);
  }
  return { ...DEFAULT_THEME_CONFIG };
}

/**
 * 持久化保存配置（必须 JSON.stringify）
 */
function persistThemeConfig(config) {
  try {
    localStorage.setItem(STORAGE_KEY.themeConfig, JSON.stringify(config));
  } catch (error) {
    console.warn('[ThemeContext] localStorage.setItem 失败:', error);
  }
}

// ============================================================
// 主题颜色定义
// ============================================================

export const lightTheme = {
  mode: 'light',
  isDark: false,
  colors: {
    background: '#ffffff',
    surface: '#f5f5f5',
    card: '#ffffff',
    primary: '#2563eb',
    primaryLight: '#dbeafe',
    text: '#1a1a1a',
    textSecondary: '#666666',
    textTertiary: '#999999',
    border: '#e5e5e5',
    error: '#dc2626',
    success: '#16a34a',
    warning: '#f59e0b',
    info: '#0ea5e9',
  },
  statusBarStyle: 'dark-content',
};

export const darkTheme = {
  mode: 'dark',
  isDark: true,
  colors: {
    background: '#121212',
    surface: '#1e1e1e',
    card: '#1e1e1e',
    primary: '#3b82f6',
    primaryLight: '#1e3a5f',
    text: '#f1f1f1',
    textSecondary: '#a1a1a1',
    textTertiary: '#666666',
    border: '#333333',
    error: '#f87171',
    success: '#4ade80',
    warning: '#fbbf24',
    info: '#38bdf8',
  },
  statusBarStyle: 'light-content',
};

// ============================================================
// Context 创建
// ============================================================

const ThemeContext = createContext(undefined);

// ============================================================
// 工具函数
// ============================================================

/**
 * 获取当前小时数（0-23）
 */
function getCurrentHour() {
  return new Date().getHours();
}

/**
 * 获取当前小时和分钟
 */
function getCurrentHourMinute() {
  const now = new Date();
  return { hour: now.getHours(), minute: now.getMinutes() };
}

// ============================================================
// ThemeProvider 组件
// ============================================================

/**
 * 主题上下文提供者
 * @param {Object} props
 * @param {React.ReactNode} props.children - 子组件
 *
 * 【重要】此组件必须包裹在应用根布局的最外层
 */
export function ThemeProvider({ children }) {
  // ============================================================
  // 核心状态：单一配置对象
  // useState 初始值必须使用同步读取 localStorage 的结果（默认配置兜底）
  // ============================================================
  const [themeConfig, setThemeConfigState] = useState(() => readInitialThemeConfig());

  // 系统深浅色偏好（用于 system 模式 + getEffectiveTheme）
  const [systemPrefersDark, setSystemPrefersDark] = useState(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return Appearance.getColorScheme() === 'dark';
  });

  // 当前小时（autoTimeSwitch 启用时由 setInterval 刷新）
  const [currentHour, setCurrentHour] = useState(() => getCurrentHour());

  // Refs
  const isMountedRef = useRef(true);

  // ============================================================
  // 自动持久化：themeConfig 任意变更触发 localStorage 写入
  // ============================================================
  useEffect(() => {
    console.log('[ThemeContext] themeConfig 变化，自动持久化:', themeConfig);
    persistThemeConfig(themeConfig);
  }, [themeConfig]);

  // ============================================================
  // 修改函数：固定顺序 ① 拷贝 → ② setState（持久化由 useEffect 统一处理）
  // ============================================================

  /**
   * 通用更新函数：合并部分字段到 themeConfig
   * 仅负责更新 state，持久化由 themeConfig 变化触发的 useEffect 统一处理
   * @param {Partial<typeof DEFAULT_THEME_CONFIG>} patch
   */
  const updateThemeConfig = useCallback((patch) => {
    setThemeConfigState((prev) => {
      // ① 展开拷贝，生成新对象，禁止直接修改 prev
      const newConfig = { ...prev, ...patch };
      console.log('[ThemeContext] updateThemeConfig:', { prev, patch, newConfig });
      // ② 仅返回 newConfig；持久化由 useEffect 统一处理
      return newConfig;
    });
  }, []);

  /**
   * 设置主题模式
   */
  const setMode = useCallback((mode) => {
    if (mode !== 'system' && mode !== 'light' && mode !== 'dark') {
      console.warn('[ThemeContext] setMode 非法值:', mode);
      return;
    }
    updateThemeConfig({ mode });
  }, [updateThemeConfig]);

  /**
   * 设置自动切换开关
   */
  const setAutoTimeSwitch = useCallback((enabled) => {
    updateThemeConfig({ autoTimeSwitch: !!enabled });
  }, [updateThemeConfig]);

  /**
   * 设置深色开始小时
   */
  const setDarkStartHour = useCallback((hour) => {
    const h = Number(hour);
    if (isNaN(h) || h < 0 || h > 23) {
      console.warn('[ThemeContext] setDarkStartHour 非法值:', hour);
      return;
    }
    updateThemeConfig({ darkStartHour: h });
  }, [updateThemeConfig]);

  /**
   * 设置浅色开始小时
   */
  const setLightStartHour = useCallback((hour) => {
    const h = Number(hour);
    if (isNaN(h) || h < 0 || h > 23) {
      console.warn('[ThemeContext] setLightStartHour 非法值:', hour);
      return;
    }
    updateThemeConfig({ lightStartHour: h });
  }, [updateThemeConfig]);

  /**
   * 批量设置小时配置（autoTime 保存按钮使用）
   */
  const setAutoTimeHours = useCallback((darkStartHour, lightStartHour) => {
    const dh = Number(darkStartHour);
    const lh = Number(lightStartHour);
    if (isNaN(dh) || dh < 0 || dh > 23 || isNaN(lh) || lh < 0 || lh > 23) {
      console.warn('[ThemeContext] setAutoTimeHours 非法值:', darkStartHour, lightStartHour);
      return;
    }
    updateThemeConfig({ darkStartHour: dh, lightStartHour: lh });
  }, [updateThemeConfig]);

  /**
   * 恢复默认配置
   * 仅负责更新 state，持久化由 useEffect 统一处理
   */
  const resetThemeConfig = useCallback(() => {
    const newConfig = { ...DEFAULT_THEME_CONFIG };
    setThemeConfigState(newConfig);
    console.log('[ThemeContext] resetThemeConfig:', newConfig);
  }, []);

  /**
   * 直接设置整个 themeConfig 对象（兼容老接口用法）
   * 仅负责更新 state，持久化由 useEffect 统一处理
   */
  const setThemeConfig = useCallback((updater) => {
    setThemeConfigState((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : { ...prev, ...updater };
      return { ...next };
    });
  }, []);

  // ============================================================
  // getEffectiveTheme() - 计算实际生效主题
  // ============================================================

  /**
   * 实际生效主题（直接读取入参 themeConfig，与依赖数组完全对应）
   * 规则：
   *  - autoTimeSwitch=true → 按时间计算（当前小时 >= darkStartHour 或 < lightStartHour → 深色）
   *  - mode='system' → 跟随系统
   *  - mode='light' / 'dark' → 强制手动
   */
  const effectiveTheme = useMemo(() => {
    if (themeConfig.autoTimeSwitch) {
      const isDarkByTime = currentHour >= themeConfig.darkStartHour || currentHour < themeConfig.lightStartHour;
      const result = isDarkByTime ? 'dark' : 'light';
      console.log('[ThemeContext] getEffectiveTheme(autoTime):', {
        currentHour,
        darkStartHour: themeConfig.darkStartHour,
        lightStartHour: themeConfig.lightStartHour,
        result,
      });
      return result;
    }
    if (themeConfig.mode === 'system') {
      const result = systemPrefersDark ? 'dark' : 'light';
      console.log('[ThemeContext] getEffectiveTheme(system):', { systemPrefersDark, result });
      return result;
    }
    const result = themeConfig.mode === 'dark' ? 'dark' : 'light';
    console.log('[ThemeContext] getEffectiveTheme(manual):', { mode: themeConfig.mode, result });
    return result;
  }, [themeConfig, currentHour, systemPrefersDark]);

  /**
   * 当前主题对象（基于 effectiveTheme）
   */
  const theme = effectiveTheme === 'dark' ? darkTheme : lightTheme;

  // ============================================================
  // 调试 useEffect：监听 themeConfig.mode 变化打印日志
  // ============================================================
  useEffect(() => {
    console.log('[ThemeContext] themeConfig.mode 变化:', themeConfig.mode);
  }, [themeConfig.mode]);

  useEffect(() => {
    console.log('[ThemeContext] themeConfig.autoTimeSwitch 变化:', themeConfig.autoTimeSwitch);
  }, [themeConfig.autoTimeSwitch]);

  useEffect(() => {
    console.log('[ThemeContext] themeConfig.darkStartHour 变化:', themeConfig.darkStartHour);
  }, [themeConfig.darkStartHour]);

  useEffect(() => {
    console.log('[ThemeContext] themeConfig.lightStartHour 变化:', themeConfig.lightStartHour);
  }, [themeConfig.lightStartHour]);

  // ============================================================
  // 系统主题监听（system 模式触发重渲染）
  // ============================================================
  useEffect(() => {
    isMountedRef.current = true;

    // Web 环境使用 matchMedia
    if (typeof window !== 'undefined' && window.matchMedia) {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      const handler = (e) => {
        if (!isMountedRef.current) return;
        console.log('[ThemeContext] 系统主题变化 (matchMedia):', e.matches ? 'dark' : 'light');
        setSystemPrefersDark(e.matches);
      };
      // 兼容新旧 API
      if (mediaQuery.addEventListener) {
        mediaQuery.addEventListener('change', handler);
        return () => {
          isMountedRef.current = false;
          mediaQuery.removeEventListener('change', handler);
        };
      } else if (mediaQuery.addListener) {
        mediaQuery.addListener(handler);
        return () => {
          isMountedRef.current = false;
          mediaQuery.removeListener(handler);
        };
      }
    }

    // RN 环境使用 Appearance.addChangeListener 作为兜底
    const subscription = Appearance.addChangeListener(({ colorScheme }) => {
      if (!isMountedRef.current) return;
      console.log('[ThemeContext] 系统主题变化 (Appearance):', colorScheme);
      setSystemPrefersDark(colorScheme === 'dark');
    });
    return () => {
      isMountedRef.current = false;
      subscription.remove();
    };
  }, []);

  // ============================================================
  // autoTime 定时器：分钟级轮询，组件卸载清除
  // ============================================================
  useEffect(() => {
    // 仅当 autoTimeSwitch=true 时才需要轮询
    if (!themeConfig.autoTimeSwitch) {
      return undefined;
    }

    console.log('[ThemeContext] autoTime 定时器启动');

    const intervalId = setInterval(() => {
      if (!isMountedRef.current) return;
      const h = getCurrentHour();
      setCurrentHour((prev) => (prev !== h ? h : prev));
    }, 60 * 1000); // 60 秒 = 1 分钟级轮询

    return () => {
      console.log('[ThemeContext] autoTime 定时器清除');
      clearInterval(intervalId);
    };
  }, [themeConfig.autoTimeSwitch]);

  // ============================================================
  // 卸载清理
  // ============================================================
  useEffect(() => {
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // ============================================================
  // Context 值
  // ============================================================
  /**
   * @typedef {Object} ThemeContextValue
   * @property {import('../theme/theme').Theme} theme - 主题对象
   * @property {'light'|'dark'} effectiveTheme - 实际生效主题
   * @property {{mode:string, autoTimeSwitch:boolean, darkStartHour:number, lightStartHour:number}} themeConfig - 完整配置
   * @property {(patch: Object) => void} updateThemeConfig - 通用更新方法
   * @property {(updater: Object|Function) => void} setThemeConfig - 直接替换配置
   * @property {(mode: string) => void} setMode - 设置模式
   * @property {(enabled: boolean) => void} setAutoTimeSwitch - 设置自动切换开关
   * @property {(hour: number) => void} setDarkStartHour - 设置深色开始小时
   * @property {(hour: number) => void} setLightStartHour - 设置浅色开始小时
   * @property {(darkStartHour: number, lightStartHour: number) => void} setAutoTimeHours - 批量设置小时
   * @property {() => void} resetThemeConfig - 恢复默认
   * @property {() => 'light'|'dark'} getEffectiveTheme - 计算函数
   */

  /** @type {ThemeContextValue} */
  const contextValue = useMemo(() => {
    console.log('[ThemeContext] contextValue 重新计算:', {
      mode: themeConfig.mode,
      effectiveTheme,
    });
    return {
      // 主题对象 + 颜色
      theme,
      // 实际生效主题 'light' | 'dark'
      effectiveTheme,
      // 完整配置对象
      themeConfig,
      // 通用更新方法（设置页面优先用此方法）
      updateThemeConfig,
      // 直接替换/合并配置（保持旧接口兼容）
      setThemeConfig,
      // 修改模式
      setMode,
      // 自动切换开关
      setAutoTimeSwitch,
      // 小时修改
      setDarkStartHour,
      setLightStartHour,
      setAutoTimeHours,
      // 恢复默认
      resetThemeConfig,
      // 计算函数（也可直接读取 effectiveTheme）
      getEffectiveTheme: () => effectiveTheme,
    };
  }, [
    theme,
    effectiveTheme,
    themeConfig,
    updateThemeConfig,
    setThemeConfig,
    setMode,
    setAutoTimeSwitch,
    setDarkStartHour,
    setLightStartHour,
    setAutoTimeHours,
    resetThemeConfig,
  ]);

  // ============================================================
  // 渲染
  // ============================================================
  return (
    <ThemeContext.Provider value={contextValue}>
      <StatusBar
        barStyle={theme.statusBarStyle}
        backgroundColor={theme.colors.background}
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
 */
export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}

export default ThemeContext;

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