/**
 * ThemeContext 类型定义
 * 与 ThemeContext.js 重构后的新 API 对应
 *
 * @deprecated 自 2026-08-17 起不再使用，仅作为历史存档保留，请勿引用。
 * 实际类型定义请从 '@/contexts/ThemeContext'（.tsx 版本）导入。
 * 本文件未删除原因：保留本地备份以防回滚需求。
 *
 * 统一类型导入改为：
 *   import type { ThemeMode, RealTheme, Theme, ThemeColors, ThemeContextValue }
 *     from '@/hooks/use-theme';
 *
 * @deprecated 2026-08-17
 */

export interface ThemeConfig {
  mode: 'system' | 'light' | 'dark';
  autoTimeSwitch: boolean;
  darkStartHour: number;
  lightStartHour: number;
}

export interface ThemeContextValue {
  theme: any;
  effectiveTheme: 'light' | 'dark';
  themeConfig: ThemeConfig;
  updateThemeConfig: (patch: Partial<ThemeConfig>) => void;
  setThemeConfig: (updater: ThemeConfig | ((prev: ThemeConfig) => ThemeConfig)) => void;
  setMode: (mode: string) => void;
  setAutoTimeSwitch: (enabled: boolean) => void;
  setDarkStartHour: (hour: number) => void;
  setLightStartHour: (hour: number) => void;
  setAutoTimeHours: (darkStartHour: number, lightStartHour: number) => void;
  resetThemeConfig: () => void;
  getEffectiveTheme: () => 'light' | 'dark';
}
